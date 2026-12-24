#pragma once

#include "engine/types.hpp"

#include <algorithm>

namespace chess::detail {

struct Candidate {
    Move move;
    Interval bounds;
    int previousUpper = Infinity;
    bool operator==(const Candidate&) const = default;
};

struct Selection {
    Candidate& candidate;
    int threshold;
    bool decided;
    QuestionKind kind = QuestionKind::Witness;
};

struct Confirmation {
    bool pending;
    const Candidate* raised = nullptr;
};

// L'ordine nell'array fissa la precedenza per l'intero livello.
inline Selection selectQuestion(std::vector<Candidate>& moves, int estimate, bool useU3, Confirmation& confirm) {
    auto leader = moves.begin();
    int maxUpper = leader->bounds.upper;
    for (auto it = moves.begin(); it != moves.end(); ++it) {
        if (it->bounds.lower > leader->bounds.lower) leader = it;
        maxUpper = std::max(maxUpper, it->bounds.upper);
    }
    const int target = std::min(estimate, maxUpper);
    auto rival = moves.end();
    const auto needed = [leader](auto it) {
        return leader->bounds.lower + (it > leader ? 1 : 0);
    };
    for (auto it = moves.begin(); it != moves.end(); ++it) {
        if (it == leader || it->bounds.upper < needed(it)) continue;
        if (leader->bounds.lower >= target) {
            if (confirm.pending) {
                // Qui Soglia sceglierebbe la prima rivale. Anche rinunciando
                // alla conferma si consuma l'unica occasione del livello.
                confirm.pending = false;
                int eligible = 1;
                for (auto other = it + 1; other != moves.end(); ++other)
                    if (other != leader && other->bounds.upper >= needed(other)) ++eligible;
                if (eligible >= 2 && confirm.raised == &*leader && leader->bounds.lower < leader->bounds.upper)
                    return {*leader, leader->bounds.lower + 1, false, QuestionKind::Confirmation};
            }
            if (!useU3) return {*it, needed(it), false, QuestionKind::Rival};
            // A parita' di U3 resta la prima ammissibile. La precedenza
            // per lo spareggio non cambia mai, neppure dopo una risposta.
            if (rival == moves.end() || it->previousUpper > rival->previousUpper) rival = it;
            continue;
        }

        // Decisione ancora aperta e stima senza testimone. Almeno una
        // candidata ha U >= target, anche dopo aver abbassato la stima.
        auto witness = std::find_if(moves.begin(), moves.end(), [&](const Candidate& c) {
            return c.bounds.upper >= target;
        });
        return {*witness, target, false};
    }
    if (rival != moves.end()) return {*rival, needed(rival), false, QuestionKind::Rival};
    return {*leader, 0, true};
}

}  // namespace chess::detail
