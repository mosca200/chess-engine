#pragma once

#include <array>

namespace chess::position {

// Un'unica tabella per FEN, ordine di generazione, spostamento della torre
// e revoca del diritto quando una torre viene mossa o catturata.
struct Castle {
    char symbol;
    int flag;
    bool white;
    int king, rook, destination;
    constexpr int transit() const { return (king + destination) / 2; }
};

inline constexpr std::array<Castle, 4> castles{{
    {'K', 1, true,   4,  7,  6},
    {'Q', 2, true,   4,  0,  2},
    {'k', 4, false, 60, 63, 62},
    {'q', 8, false, 60, 56, 58}
}};

constexpr const Castle& castle(bool white, bool shortSide) {
    return castles[(white ? 0 : 2) + (shortSide ? 0 : 1)];
}

inline constexpr auto lostRights = [] {
    std::array<int, 64> mask{};
    for (const Castle& c : castles) {
        mask[c.king] |= c.flag;
        mask[c.rook] |= c.flag;
    }
    return mask;
}();

}  // namespace chess::position
