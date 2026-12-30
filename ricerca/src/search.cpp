#include "search.hpp"
#include "engine/decision.hpp"
#include "engine/order.hpp"
#include "engine/selector.hpp"
#include "engine/allocation.hpp"
#include <stdexcept>

namespace chess {

Search::Search(std::size_t bytes) : table_(bytes) {}

Report Search::run(Board pos, Limits limits, const std::atomic_bool& stop,
                   Listener listener, Observer observer, RootObserver rootObserver,
                   DefenseObserver defenseObserver, Inspection inspection, ProfileObserver profiler) {
    if (limits.priority && limits.mode != SearchMode::PVS)
        throw std::invalid_argument("AUTO-02 richiede PVS");
    if (limits.allocation && (limits.priority || limits.mode!=SearchMode::PVS ||
        limits.nodes!=Quota || limits.depth!=MaxDepth || limits.deadline!=Clock::time_point::max()))
        throw std::invalid_argument("Configurazione AUTO-03");
    table_.beginSearch();
    Report report;
    detail::Budget budget{limits, stop, report};
    detail::Previous previous;
    std::optional<detail::Meter> meter;
    if (limits.profile != ProfileMode::Off && profiler) meter.emplace(limits.profile);
    const auto legal = meter ? meter->generate(pos, 1) : pos.legal();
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
        detail::Local local(table_, budget, policy.pvs, policy.defenses, defenseObserver,
                            meter ? &*meter : nullptr);
        detail::Candidate decision;
        if (policy.threshold) {
            detail::Decision state(local, policy, d, previous, observer, rootObserver, inspection);
            decision = state.run(pos, legal);
            // Ogni risposta e' gia' convalidata prima degli osservatori.
            // Uno stop successivo non revoca la risposta che ha chiuso d.
            if (report.halt != Halt::None) break;
        } else {
            const int score = local.full(pos, d, decision.move);
            // Stop e scadenza possono arrivare dentro l'ultima foglia.
            // Il consumo esatto delle visite permette la pubblicazione.
            if (budget.cancelled()) break;
            decision.bounds = {score, score};
        }
        report.depth = d;
        report.interval = decision.bounds;
        report.best = decision.move;
        if (!report.interval.exact()) ++report.openDecisions;
        budget.timestamp();
        if (limits.priority) limits.priority->complete(pos, report, limits);
        if (limits.allocation) limits.allocation->complete(report, limits);
        if (listener) listener(report);
        if (meter) {
            profiler(meter->level);
            meter->level = {};
            meter->level.depth = d + 1;
        }
        if (d == limits.depth || d == MaxDepth || budget.expired()) break;
    }
    if (limits.priority) limits.priority->finish(report);
    budget.timestamp();
    return report;
}

}  // namespace chess
