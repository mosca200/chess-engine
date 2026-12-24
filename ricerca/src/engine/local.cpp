#include "local.hpp"
#include "order.hpp"

namespace chess::detail {

Answer Local::verify(Board& pos, const Inquiry& q, Refutation& last, std::uint64_t root) {
    // Finestra [t-1,t] alla radice, [-t,1-t] al figlio.
    pos.make(q.move);
    int score = -descend(pos, q.depth - 1, 1, -q.window.beta, -q.window.alpha, q.move, last, root);
    if (!aborted() && score < 0 && pos.claimable()) score = 0;
    pos.undo();

    const auto cost = info.nodes - q.spent;
    if (budget.cancelled()) return {{}, {}, cost, info.halt};
    return {score, q.window.type(score), cost, Halt::None};
}

// Il figlio riceve solo la mossa. Il campo cutoff resta vuoto anche
// quando una lettura TT o un reclamo immediato supera beta.
int Local::descend(Board& pos, int depth, int ply, int alpha, int beta, Move candidate,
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
        if (!aborted()) {
            event.nodes = info.nodes - event.start + 1;
            event.value = score;
            event.cutoff = exchange.cutoff;
            event.cutCapture = event.cutoff.from >= 0 && pos.isCapture(event.cutoff);
            defenseObserver(event);
        }
    } else {
        score = visit(pos, depth, ply, alpha, beta, ignored, &exchange);
    }
    if (!aborted() && budget.limits.reuseDefense && exchange.cutoff.from >= 0)
        last = {candidate, exchange.cutoff};
    return score;
}

// Chiamata solo fuori scacco e dopo il controllo dei terminali sulla
// lista completa. In scacco si visitano tutte le evasioni come di consueto.
void Local::quiescence(Board& pos, std::vector<Move>& moves, int& best, int beta) {
    best = std::max(best, staticValue(pos));
    if (best >= beta) return;
    // Anche una tranquilla dichiarata puo' consentire il reclamo.
    // La prima triplice e' possibile dopo almeno otto semimosse.
    std::erase_if(moves, [&](Move m) {
        if (m.promotion || pos.isCapture(m)) return false;
        if (best < 0 && pos.halfmove() >= 7) {
            pos.make(m);
            if (pos.claimable()) best = 0;
            pos.undo();
        }
        return true;
    });
}

int Local::searchMove(Board& child, int depth, int ply, int alpha, int beta, Move move,
                      Refutation& last, std::uint64_t parent, bool first) {
    auto solve = [&](PvsStep step) {
        const auto before = info.nodes;
        const int lower = step == PvsStep::Probe ? -alpha - 1 : -beta;
        int score = -descend(child, depth ? depth - 1 : 0, ply + 1, lower, -alpha,
                             move, last, parent);
        // Un ingresso respinto non consuma visite. Registra la fase
        // interrotta piu' interna nella risalita.
        if (step != PvsStep::None && info.nodes > before) {
            if (step == PvsStep::Probe) ++info.probes;
            else ++info.researches;
            if (aborted() && info.interrupted == PvsStep::None) info.interrupted = step;
        }
        if (!aborted() && score < 0 && child.claimable()) score = 0;
        return score;
    };
    if (!usePvs || !depth || first || beta - alpha <= 1) return solve(PvsStep::None);
    const int score = solve(PvsStep::Probe);
    if (!aborted() && alpha < score && score < beta) return solve(PvsStep::Research);
    return score;
}

// Il livello 0 conta una sola visita di quiescenza anche quando la TT risponde.
int Local::visit(Board& pos, int depth, int ply, int alpha, int beta, Move& choice,
                 Exchange* exchange) {
    if (!budget.enter(ply)) return 0;
    const auto node = info.nodes;
    auto* trace = exchange ? exchange->trace : nullptr;
    if (depth == 0) ++info.qnodes;
    const Window original{alpha, beta};
    const auto place = table.probe(pos, depth, ply, original);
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

    const bool claim = pos.claimable();
    // Se l'arbitro rinuncia al reclamo, serve comunque la migliore mossa giocabile.
    int best = ply && claim ? 0 : -Infinity;
    if (depth == 0 && !pos.inCheck()) quiescence(pos, moves, best, beta);
    alpha = std::max(alpha, best);
    if (alpha >= beta) {
        if (trace) trace->exit = ReplyExit::Claim;
        return best;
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
        const int score = searchMove(pos, depth, ply, alpha, beta, m, last, node, first);
        pos.undo();
        if (aborted()) return 0;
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
    table.store(place, pos, depth, ply, original, choice, best);
    return best;
}

}  // namespace chess::detail
