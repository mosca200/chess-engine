#include "decision.hpp"
#include "order.hpp"

#include <stdexcept>

namespace chess::detail {

std::vector<Candidate> Decision::prepare(Board& pos, std::vector<Move> legal) {
    if (local.meter) local.meter->sort(pos, legal, local.info.best, depth);
    else order(pos, legal, local.info.best);
    std::vector<Candidate> moves;
    moves.reserve(legal.size());
    for (Move m : legal) {
        Candidate c{m, {}};
        if (policy.useUpper) {
            const auto saved = std::find_if(previous.begin(), previous.end(),
                [m](const auto& entry) { return entry.first == m; });
            if (saved == previous.end()) throw std::logic_error("U3 mancante per " + m.uci());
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
    return moves;
}

Inquiry Decision::question(const Board& pos, const Selection& selection, const Candidate* first) const {
    const auto& c = selection.candidate;
    const int t = selection.threshold;
    if (!(c.bounds.lower < t && t <= c.bounds.upper))
        throw std::logic_error("Domanda fuori intervallo FEN=" + pos.fen() +
            " mossa=" + c.move.uci() + " d=" + std::to_string(depth) +
            " t=" + std::to_string(t) + " prima=dopo=[" + std::to_string(c.bounds.lower) +
            "," + std::to_string(c.bounds.upper) + "]");
    const auto& limits = local.budget.limits;
    return {depth, static_cast<std::size_t>(&c - first), c.move, {t - 1, t}, c.bounds, selection.kind,
            c.previousUpper, local.info.nodes, limits.nodes, limits.deadline};
}

void Decision::apply(const Board& pos, Candidate& candidate, const Inquiry& q, const Answer& answer,
                     Confirmation& confirm) {
    if (answer.interrupted != Halt::None) {
        if (answer.cost) ++local.info.interruptedQuestions;
        return;
    }
    auto& bounds = candidate.bounds;
    const int score = answer.value.value();
    switch (answer.bound.value()) {
        case Bound::Lower:
            bounds.lower = score;
            // Solo una risposta positiva puo' abilitare la conferma.
            if (confirm.pending) confirm.raised = &candidate;
            break;
        case Bound::Upper: bounds.upper = score; break;
        case Bound::Exact: bounds = {score, score}; break;
    }
    if (bounds.lower > bounds.upper)
        throw std::logic_error("Limiti incompatibili FEN=" + pos.fen() +
            " mossa=" + q.move.uci() + " d=" + std::to_string(depth) +
            " t=" + std::to_string(q.window.beta) + " risposta=" + std::to_string(score));
    ++local.info.questions;
    if (observer) observer({depth, q.move, q.window.beta, score, q.before, bounds,
                            q.kind, q.previousUpper, answer.cost});
}

Candidate Decision::finish(const Board& pos, Candidate best, const std::vector<Candidate>& moves) {
    if (policy.saveUpper) {
        previous.reserve(moves.size());
        for (const auto& c : moves) previous.emplace_back(c.move, c.bounds.upper);
    }
    // Considerare il reclamo corrente solo dopo lo spareggio fra le mosse giocabili.
    if (pos.claimable()) {
        best.bounds.lower = std::max(0, best.bounds.lower);
        best.bounds.upper = std::max(0, best.bounds.upper);
    }
    return best;
}

Candidate Decision::run(Board& pos, std::vector<Move> legal) {
    if (!local.budget.enter(0)) return {};
    if (local.meter) local.meter->enter(depth, 0);
    const auto root = local.info.nodes;
    auto moves = prepare(pos, std::move(legal));
    int estimate = local.info.interval.lower;
    if (depth == 1 && moves.size() > 1)
        estimate = local.meter ? local.staticValue<true>(pos, depth) : local.staticValue<false>(pos, depth);
    Confirmation confirm{policy.confirm};
    Refutation last;
    for (;;) {
        const auto start = Clock::now();
        auto selection = selectQuestion(moves, estimate, policy.useUpper, confirm);
        local.info.selectionNs += std::chrono::duration_cast<std::chrono::nanoseconds>(
            Clock::now() - start).count();
        if (selection.decided) {
            // Una sola scelta legale non richiede verifiche. Solo in questo
            // caso non e' ancora stato controllato lo stop sull'ultima visita.
            if (local.info.nodes == root && local.budget.cancelled()) return {};
            return finish(pos, selection.candidate, moves);
        }
        if (local.budget.expired()) return {};

        const auto q = question(pos, selection, moves.data());
        if (inspection.before) inspection.before(q, moves, pos, local.table);
        const auto answer = local.verify(pos, q, last, root);
        apply(pos, selection.candidate, q, answer, confirm);
        if (inspection.after) inspection.after(q, answer, selection.candidate.bounds);
        if (answer.interrupted != Halt::None) return {};
    }
}

}  // namespace chess::detail
