#pragma once

#include "evaluation.hpp"

#include <algorithm>

namespace chess::detail {

inline int priority(const Board& pos, Move m, Move hint) {
    if (m == hint) return 100000;
    int score = m.promotion ? 20000 + value(m.promotion) : 0;
    if (pos.isCapture(m)) {
        const int victim = pos.piece(m.to) == '.' ? 100 : value(pos.piece(m.to));
        score += 1000 + 16 * victim - value(pos.piece(m.from));
    }
    return score + center(m.to) - center(m.from);
}

inline void order(const Board& pos, std::vector<Move>& moves, Move hint) {
    std::stable_sort(moves.begin(), moves.end(), [&](Move a, Move b) {
        return priority(pos, a, hint) > priority(pos, b, hint);
    });
}

// La precedenza iniziale per i pareggi resta fissa per il livello. Il primo
// massimo e' anche la riserva disponibile prima di completare d1.
inline Move fallback(const Board& pos, const std::vector<Move>& legal) {
    if (legal.empty()) return {};
    return *std::max_element(legal.begin(), legal.end(), [&](Move a, Move b) {
        return priority(pos, a, {}) < priority(pos, b, {});
    });
}

}  // namespace chess::detail
