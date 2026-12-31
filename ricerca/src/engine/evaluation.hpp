#pragma once

#include "position/piece.hpp"
#include "board.hpp"

#include <array>
#include <cstdlib>

namespace chess {
int evaluate(const Board& board);  // Centipedoni dal lato al tratto.

// P03-01. Solo all'avvio, prima di creare la sessione e il thread di ricerca.
void loadWeights(const char* path);
void loadNetwork(const char* path);  // AUTO-01, dopo i pesi di C.

struct WhiteFeatures {
    int fixed = 0;
    // Ordine del file Andrea-P03-01-v1. Ultimo termine in centipedoni al 100%.
    enum Index { PawnRank, KnightCenter, BishopCenter, RookSeventh, KingHigh, KingLow, Passed, Count };
    std::array<int, Count> terms{};
};
WhiteFeatures whiteFeatures(const Board& board);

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
