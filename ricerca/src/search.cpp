#include "search.hpp"
#include "engine/decision.hpp"
#include "engine/order.hpp"

namespace chess {

Search::Search(std::size_t bytes) : table_(bytes) {}

Report Search::run(Board pos, Limits limits, const std::atomic_bool& stop,
                   Listener listener, Observer observer, RootObserver rootObserver,
                   DefenseObserver defenseObserver, Inspection inspection) {
    table_.beginSearch();
    Report report;
    detail::Budget budget{limits, stop, report};
    detail::Previous previous;
    const auto legal = pos.legal();
    report.best = detail::fallback(pos, legal);
    report.terminal = pos.result(legal);
    if (report.terminal != Result::Ongoing) {
        const int score = report.terminal == Result::Mate ? -Mate : 0;
        report.interval = {score, score};
        report.nodes = limits.nodes ? 1 : 0;
        budget.timestamp();
        return report;
    }

    for (int d = 1; d <= std::min(limits.depth, MaxDepth); ++d) {
        const auto policy = detail::policy(limits.mode, d);
        detail::Local local(table_, budget, policy.pvs, policy.defenses, defenseObserver);
        detail::Candidate decision;
        if (policy.threshold) {
            detail::Decision state(local, policy, d, previous, observer, rootObserver, inspection);
            decision = state.run(pos, legal);
        } else {
            const int score = local.full(pos, d, decision.move);
            decision.bounds = {score, score};
        }
        // La scadenza e lo stop possono arrivare dentro l'ultima foglia.
        // Il consumo esatto delle visite invece permette la pubblicazione.
        if (budget.cancelled()) break;
        report.depth = d;
        report.interval = decision.bounds;
        report.best = decision.move;
        if (!report.interval.exact()) ++report.openDecisions;
        budget.timestamp();
        if (listener) listener(report);
        if (d == limits.depth || d == MaxDepth || budget.expired()) break;
    }
    budget.timestamp();
    return report;
}

}  // namespace chess
