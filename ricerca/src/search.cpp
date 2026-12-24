#include "search.hpp"
#include "engine/order.hpp"
#include "defense.hpp"
#include "selection.hpp"

#include <algorithm>
#include <cstdlib>
#include <stdexcept>
#include <utility>

namespace chess {
using detail::Candidate;
using detail::Confirmation;
using detail::Refutation;

using detail::order;

Search::Search(std::size_t bytes) : table_(bytes) {}

struct Search::Traversal {
    Search& engine;
    Limits limits;
    const std::atomic_bool& stop;
    const Observer& observer;
    const RootObserver& rootObserver;
    const DefenseObserver& defenseObserver;
    // Dura un solo go. Move distingue anche le quattro promozioni.
    std::vector<std::pair<Move, int>> upperAtThree{};
    Report info{};
    bool aborted = false;
    bool trackReplies = false;

    bool cancelled() const {
        return stop.load(std::memory_order_relaxed) ||
               (limits.deadline != Clock::time_point::max() && Clock::now() >= limits.deadline);
    }

    bool expired() const { return info.nodes >= limits.nodes || cancelled(); }

    int staticValue(const Board& pos) {
        ++info.evaluations;
        return evaluate(pos);
    }

    void timestamp() {
        info.ms = std::chrono::duration_cast<std::chrono::milliseconds>(Clock::now() - limits.start).count();
    }

    // Il figlio riceve solo la mossa. Il campo cutoff resta vuoto anche
    // quando una lettura TT o un reclamo immediato supera beta.
    struct Exchange {
        Move suggestion, cutoff;
        DefenseTrace* trace = nullptr;
    };

    int descend(Board& pos, int depth, int ply, int alpha, int beta, Move candidate,
                Refutation& last, std::uint64_t parent) {
        Move ignored;
        if (!trackReplies || !depth)
            return visit(pos, depth, ply, alpha, beta, ignored);

        Exchange exchange{last.forSibling(candidate), {}};
        int score;
        if (defenseObserver) {
            DefenseTrace event{};
            event.parent = parent;
            event.start = info.nodes + 1;
            event.ply = ply;
            event.alpha = alpha;
            event.beta = beta;
            event.candidate = candidate;
            event.source = last.candidate;
            event.reply = last.reply;
            exchange.trace = &event;
            score = visit(pos, depth, ply, alpha, beta, ignored, &exchange);
            if (!aborted) {
                event.nodes = info.nodes - event.start + 1;
                event.value = score;
                event.cutoff = exchange.cutoff;
                event.cutCapture = event.cutoff.from >= 0 && pos.isCapture(event.cutoff);
                defenseObserver(event);
            }
        } else {
            score = visit(pos, depth, ply, alpha, beta, ignored, &exchange);
        }
        if (!aborted && limits.reuseDefense && exchange.cutoff.from >= 0)
            last = {candidate, exchange.cutoff};
        return score;
    }

    // Il livello 0 conta una sola visita di quiescenza anche quando la TT risponde.
    int visit(Board& pos, int depth, int ply, int alpha, int beta, Move& choice,
              Exchange* exchange = nullptr) {
        if (expired() || ply >= MaxPly) {
            info.plyLimit = ply >= MaxPly;
            aborted = true;
            return 0;
        }
        const auto node = ++info.nodes;
        auto* trace = exchange ? exchange->trace : nullptr;
        if (depth == 0) ++info.qnodes;
        const Window original{alpha, beta};
        const auto place = engine.table_.probe(pos, depth, ply, original);
        if (place.score) {
            ++info.hits;
            if (trace) trace->exit = ReplyExit::Table;
            return *place.score;
        }
        Move hint = place.hint;

        auto moves = pos.legal();
        const Result result = pos.result(moves);
        if (result != Result::Ongoing) {
            if (trace) trace->exit = ReplyExit::Terminal;
            return result == Result::Mate ? -Mate + ply : 0;
        }

        const bool quietLeaf = depth == 0 && !pos.inCheck();
        const bool claim = pos.claimable();
        // Alla radice cerca anche la miglior mossa giocabile se l'arbitro
        // non reclama una patta immediatamente disponibile.
        int best = ply && claim ? 0 : -Infinity;
        if (quietLeaf) best = std::max(best, staticValue(pos));
        alpha = std::max(alpha, best);
        if (alpha >= beta) {
            if (trace) trace->exit = ReplyExit::Claim;
            return best;
        }

        if (quietLeaf) {
            // Una mossa tranquilla dichiarata puo' consentire il reclamo anche
            // all'orizzonte. La prima triplice e' possibile dopo almeno 8 ply.
            std::erase_if(moves, [&](Move m) {
                if (m.promotion || pos.isCapture(m)) return false;
                if (best < 0 && pos.halfmove() >= 7) {
                    pos.make(m);
                    if (pos.claimable()) best = 0;
                    pos.undo();
                }
                return true;
            });
            alpha = std::max(alpha, best);
            if (alpha >= beta) return best;
        }

        if (ply == 0) hint = info.best;
        order(pos, moves, hint);
        if (trace && moves.front() == hint) trace->tt = hint;
        if (exchange && exchange->suggestion.from >= 0) {
            const auto ranks = detail::promoteDefense(moves, hint, exchange->suggestion);
            if (trace) {
                trace->before = ranks.before;
                trace->after = ranks.after;
                trace->capture = ranks.before && pos.isCapture(exchange->suggestion);
            }
        }
        Refutation last;
        bool first = true;
        for (Move m : moves) {
            const auto start = info.nodes;
            pos.make(m);
            auto child = [&](PvsStep step) {
                const auto before = info.nodes;
                const int lower = step == PvsStep::Probe ? -alpha - 1 : -beta;
                int score = -descend(pos, depth ? depth - 1 : 0, ply + 1, lower, -alpha, m, last, node);
                // Una chiamata respinta all'ingresso non ha consumato visite.
                // In caso di stop conserva la fase interrotta piu' interna.
                if (step != PvsStep::None && info.nodes > before) {
                    if (step == PvsStep::Probe) ++info.probes;
                    else ++info.researches;
                    if (aborted && info.interrupted == PvsStep::None) info.interrupted = step;
                }
                if (!aborted && score < 0 && pos.claimable()) score = 0;
                return score;
            };
            // La quiescenza resta identica per i tre metodi. Un sondaggio
            // interno alla finestra richiede conferma prima di cambiare alpha.
            const bool probe = limits.mode == SearchMode::PVS && depth > 0 &&
                               !first && beta - alpha > 1;
            int score = child(probe ? PvsStep::Probe : PvsStep::None);
            if (probe && !aborted && alpha < score && score < beta)
                score = child(PvsStep::Research);
            pos.undo();
            if (aborted) return 0;
            if (trace && trace->before > trace->after && m == exchange->suggestion) {
                trace->attemptStart = start + 1;
                trace->attemptNodes = info.nodes - start;
                trace->attemptScore = score;
            }
            first = false;
            if (score > best) {
                best = score;
                choice = m;
            }
            alpha = std::max(alpha, score);
            if (alpha >= beta) {
                if (exchange) exchange->cutoff = m;
                break;
            }
        }
        if (claim) best = std::max(best, 0);
        engine.table_.store(place, pos, depth, ply, original, choice, best);
        return best;
    }

    Candidate decide(Board& pos, std::vector<Move> legal, int depth) {
        if (expired()) {
            aborted = true;
            return {};
        }
        const auto node = ++info.nodes;  // Una visita alla radice, come negli altri metodi.
        Refutation last;
        order(pos, legal, info.best);
        const bool useU3 = limits.mode == SearchMode::SogliaU3 && depth == 4;
        std::vector<Candidate> moves;
        moves.reserve(legal.size());
        for (Move m : legal) {
            Candidate c{m, {}};
            if (useU3) {
                const auto saved = std::find_if(upperAtThree.begin(), upperAtThree.end(),
                    [m](const auto& entry) { return entry.first == m; });
                if (saved == upperAtThree.end()) throw std::logic_error("U3 mancante per " + m.uci());
                c.previousUpper = saved->second;
            }
            // Questo diritto appartiene alla sola mossa dichiarata.
            if (pos.halfmove() >= 7) {
                pos.make(m);
                if (pos.claimable()) c.bounds.lower = 0;
                pos.undo();
            }
            moves.push_back(c);
            if (rootObserver) rootObserver(depth, m, c.bounds, c.previousUpper);
        }
        const int estimate = depth == 1 && moves.size() > 1 ? staticValue(pos) : info.interval.lower;
        Confirmation confirm{limits.mode == SearchMode::SogliaConferma && depth == 4};
        for (;;) {
            const auto start = Clock::now();
            auto [candidate, t, decided, kind] = detail::selectQuestion(moves, estimate, useU3, confirm);
            info.selectionNs += std::chrono::duration_cast<std::chrono::nanoseconds>(
                Clock::now() - start).count();
            auto& bounds = candidate.bounds;
            if (decided) {
                if (limits.mode == SearchMode::SogliaU3 && depth == 3) {
                    upperAtThree.reserve(moves.size());
                    for (const auto& c : moves) upperAtThree.emplace_back(c.move, c.bounds.upper);
                }
                // Un reclamo gia' disponibile non deve appiattire le
                // differenze tra le mosse giocabili in caso di rinuncia.
                if (pos.claimable()) {
                    bounds.lower = std::max(0, bounds.lower);
                    bounds.upper = std::max(0, bounds.upper);
                }
                return candidate;
            }
            if (expired()) {
                aborted = true;
                return {};
            }
            if (!(bounds.lower < t && t <= bounds.upper))
                throw std::logic_error("Domanda fuori intervallo FEN=" + pos.fen() +
                    " mossa=" + candidate.move.uci() + " d=" + std::to_string(depth) +
                    " t=" + std::to_string(t) + " prima=dopo=[" + std::to_string(bounds.lower) +
                    "," + std::to_string(bounds.upper) + "]");

            const auto nodes = info.nodes;
            pos.make(candidate.move);
            // [t-1,t] alla radice diventa [-t,1-t] nel figlio negamax.
            int score = -descend(pos, depth - 1, 1, -t, 1 - t, candidate.move, last, node);
            if (!aborted && score < 0 && pos.claimable()) score = 0;
            pos.undo();
            // L'ultima visita consentita puo' completare la domanda.
            if (aborted || cancelled()) {
                if (info.nodes > nodes) ++info.interruptedQuestions;
                aborted = true;
                return {};
            }
            const Interval before = bounds;
            if (score >= t) {
                bounds.lower = score;
                // La prima risposta positiva raggiunge la stima corrente.
                // Un minimo iniziale dovuto al reclamo non basta.
                if (confirm.pending) confirm.raised = &candidate;
            } else {
                bounds.upper = score;
            }
            if (bounds.lower > bounds.upper)
                throw std::logic_error("Limiti incompatibili FEN=" + pos.fen() +
                    " mossa=" + candidate.move.uci() + " d=" + std::to_string(depth) +
                    " t=" + std::to_string(t) + " risposta=" + std::to_string(score));
            ++info.questions;
            if (observer) observer({depth, candidate.move, t, score, before, bounds,
                                    kind, candidate.previousUpper, info.nodes - nodes});
        }
    }
};

Report Search::run(Board pos, Limits limits, const std::atomic_bool& stop,
                   Listener listener, Observer observer, RootObserver rootObserver,
                   DefenseObserver defenseObserver) {
    table_.beginSearch();
    Traversal tree{*this, limits, stop, observer, rootObserver, defenseObserver};
    Report& report = tree.info;
    const auto legal = pos.legal();
    report.best = detail::fallback(pos, legal);
    report.terminal = pos.result(legal);
    if (report.terminal == Result::Ongoing) {
        for (int d = 1; d <= std::min(limits.depth, MaxDepth); ++d) {
            tree.trackReplies = d == 4 && (limits.reuseDefense || defenseObserver) &&
                (limits.mode == SearchMode::PVS || limits.mode == SearchMode::SogliaConferma);
            Candidate decision;
            if (usesThreshold(limits.mode)) {
                decision = tree.decide(pos, legal, d);
            } else {
                const int score = tree.visit(pos, d, 0, -Infinity, Infinity, decision.move);
                decision.bounds = {score, score};
            }
            if (tree.aborted) break;
            report.depth = d;
            report.interval = decision.bounds;
            report.best = decision.move;
            if (!report.interval.exact()) ++report.openDecisions;
            tree.timestamp();
            if (listener) listener(report);
            if (tree.expired()) break;
        }
    } else {
        const int score = report.terminal == Result::Mate ? -Mate : 0;
        report.interval = {score, score};
        report.nodes = limits.nodes ? 1 : 0;
    }
    tree.timestamp();
    return report;
}

}  // namespace chess
