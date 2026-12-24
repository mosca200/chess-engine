#pragma once

#include "position/piece.hpp"
#include "board.hpp"

#include <cstdlib>

namespace chess {
int evaluate(const Board& board);  // Centipedoni dal lato al tratto.

namespace detail {
using position::kind;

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

inline int center(int sq) {
    return 14 - std::abs(2 * position::file(sq) - 7) - std::abs(2 * position::rank(sq) - 7);
}
}  // namespace detail
}  // namespace chess
