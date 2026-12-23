#include "search.hpp"

#include <algorithm>
#include <cstdlib>

namespace chess {
namespace {

constexpr char kind(char c) { return c >= 'A' && c <= 'Z' ? char(c + 32) : c; }

constexpr int value(char c) {
    switch (kind(c)) {
        case 'p': return 100;
        case 'n': return 320;
        case 'b': return 330;
        case 'r': return 500;
        case 'q': return 900;
        default: return 0;
    }
}

int center(int sq) {
    return 14 - std::abs(2 * (sq % 8) - 7) - std::abs(2 * (sq / 8) - 7);
}

int priority(const Board& pos, Move m, Move hint) {
    if (m == hint) return 100000;
    int score = m.promotion ? 20000 + value(m.promotion) : 0;
    if (pos.isCapture(m)) {
        const int victim = pos.piece(m.to) == '.' ? 100 : value(pos.piece(m.to));
        score += 1000 + 16 * victim - value(pos.piece(m.from));
    }
    return score + center(m.to) - center(m.from);
}

// La distanza in TT e' relativa al nodo. In ricerca e' relativa alla radice.
int adjustMate(int score, int shift) {
    if (score >= Mate - MaxPly) return score + shift;
    if (score <= -Mate + MaxPly) return score - shift;
    return score;
}

}  // namespace

int evaluate(const Board& pos) {
    int score = 0, nonPawn = 0, kingCenter = 0;
    for (int sq = 0; sq < 64; ++sq) {
        const char p = pos.piece(sq);
        if (p == '.') continue;
        const int sign = p <= 'Z' ? 1 : -1;
        const int rank = sign > 0 ? sq / 8 : 7 - sq / 8;
        int points = value(p);
        if (kind(p) != 'p') nonPawn += points;
        switch (kind(p)) {
            case 'p': points += rank * 7 + center(sq); break;
            case 'n': points += center(sq) * 4; break;
            case 'b': points += center(sq) * 2; break;
            case 'r': points += rank == 6 ? 14 : 0; break;
            case 'k': kingCenter += sign * center(sq); break;
        }
        score += sign * points;
    }
    score += kingCenter * (nonPawn <= 1800 ? 4 : -2);
    return std::clamp(pos.white() ? score : -score, -28000, 28000);
}

Search::Search(std::size_t bytes) : table_(bytes / sizeof(Entry)) {}

struct Search::Traversal {
    Search& engine;
    Limits limits;
    const std::atomic_bool& stop;
    Report info{};
    bool aborted = false;

    bool expired() const {
        return stop.load(std::memory_order_relaxed) || info.nodes >= limits.nodes ||
               (limits.deadline != Clock::time_point::max() && Clock::now() >= limits.deadline);
    }

    void timestamp() {
        info.ms = std::chrono::duration_cast<std::chrono::milliseconds>(Clock::now() - limits.start).count();
    }

    // Il livello 0 conta una sola visita di quiescenza anche quando la TT risponde.
    int visit(Board& pos, int depth, int ply, int alpha, int beta, Move& choice) {
        if (expired() || ply >= MaxPly) {
            info.plyLimit = ply >= MaxPly;
            aborted = true;
            return 0;
        }
        ++info.nodes;
        if (depth == 0) ++info.qnodes;
        const int originalAlpha = alpha;
        Move hint;
        Entry* slot = nullptr;
        if (!engine.table_.empty()) {
            slot = &engine.table_[pos.key() % engine.table_.size()];
            if (slot->generation == engine.generation_ && slot->key == pos.key()) {
                // Il suggerimento modifica soltanto l'ordine della lista legale.
                hint = slot->move;
                if (ply && slot->depth == depth && slot->history == pos.historyKey()) {
                    const int score = adjustMate(slot->score, -ply);
                    if (slot->bound == Exact || (slot->bound == Lower && score >= beta) ||
                        (slot->bound == Upper && score <= alpha)) {
                        ++info.hits;
                        return score;
                    }
                }
            }
        }

        auto moves = pos.legal();
        const Result result = pos.result(moves);
        if (result != Result::Ongoing) return result == Result::Mate ? -Mate + ply : 0;

        const bool quietLeaf = depth == 0 && !pos.inCheck();
        const bool claim = pos.claimable();
        // Alla radice cerca anche la miglior mossa giocabile se l'arbitro
        // non reclama una patta immediatamente disponibile.
        int best = ply && claim ? 0 : -Infinity;
        if (quietLeaf) best = std::max(best, evaluate(pos));
        alpha = std::max(alpha, best);
        if (alpha >= beta) return best;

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
        std::stable_sort(moves.begin(), moves.end(), [&](Move a, Move b) {
            return priority(pos, a, hint) > priority(pos, b, hint);
        });
        bool first = true;
        for (Move m : moves) {
            pos.make(m);
            auto child = [&](PvsStep step) {
                const auto before = info.nodes;
                const int lower = step == PvsStep::Probe ? -alpha - 1 : -beta;
                Move ignored;
                int score = -visit(pos, depth ? depth - 1 : 0, ply + 1, lower, -alpha, ignored);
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
            // La quiescenza resta identica per i due metodi. Un sondaggio
            // interno alla finestra richiede conferma prima di cambiare alpha.
            const bool probe = limits.mode == SearchMode::PVS && depth > 0 &&
                               !first && beta - alpha > 1;
            int score = child(probe ? PvsStep::Probe : PvsStep::None);
            if (probe && !aborted && alpha < score && score < beta)
                score = child(PvsStep::Research);
            pos.undo();
            if (aborted) return 0;
            first = false;
            if (score > best) {
                best = score;
                choice = m;
            }
            alpha = std::max(alpha, score);
            if (alpha >= beta) break;
        }
        if (claim) best = std::max(best, 0);
        if (slot) {
            const Bound bound = best >= beta ? Lower : best <= originalAlpha ? Upper : Exact;
            *slot = {pos.key(), pos.historyKey(), choice, engine.generation_,
                     adjustMate(best, ply), static_cast<std::uint16_t>(depth), bound};
        }
        return best;
    }
};

Report Search::run(Board pos, Limits limits, const std::atomic_bool& stop, Listener listener) {
    // Generazioni distinte rendono riproducibili anche due go consecutivi.
    if (++generation_ == 0) {
        std::fill(table_.begin(), table_.end(), Entry{});
        ++generation_;
    }
    Traversal tree{*this, limits, stop};
    Report& report = tree.info;
    const auto legal = pos.legal();
    if (!legal.empty()) {
        report.best = *std::max_element(legal.begin(), legal.end(), [&](Move a, Move b) {
            return priority(pos, a, {}) < priority(pos, b, {});
        });
    }
    report.terminal = pos.result(legal);
    if (report.terminal == Result::Ongoing) {
        for (int d = 1; d <= std::min(limits.depth, MaxDepth); ++d) {
            Move best;
            const int score = tree.visit(pos, d, 0, -Infinity, Infinity, best);
            if (tree.aborted) break;
            report.depth = d;
            report.score = score;
            report.best = best;
            tree.timestamp();
            if (listener) listener(report);
            if (tree.expired()) break;
        }
    } else {
        report.score = report.terminal == Result::Mate ? -Mate : 0;
        report.nodes = limits.nodes ? 1 : 0;
    }
    tree.timestamp();
    return report;
}

}  // namespace chess
