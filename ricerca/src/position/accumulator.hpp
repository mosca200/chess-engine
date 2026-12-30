#pragma once

#include <array>
#include <cstdint>
#include <string_view>

namespace chess::position {

// AUTO-01. Un aggiornamento locale per ogni casa che cambia. Le somme
// rimangono nel ripristino ordinario dello stato, escluse dalle chiavi.
using Hidden = std::array<std::int16_t, 8>;
struct Contribution {
    Hidden hidden{};
    int balance = 0, nonPawn = 0, kings = 0;
};

inline constexpr std::string_view pieces = "PNBRQKpnbrqk";
inline constexpr auto pieceOffset = [] {
    std::array<int, 128> table{};
    for (int i = 0; i < 12; ++i) table[static_cast<int>(pieces[i])] = 64 * i;
    return table;
}();

// Pubblicata una sola volta prima della prima posizione del processo.
// Il caricamento dei parametri e la valutazione restano fuori dalle regole.
using Placements = std::array<Contribution, 768>;
inline const Placements* placements = nullptr;

struct Accumulator {
    Contribution sum;
    std::uint64_t pawns[2]{};
    int epFile = -1;

    template<int Sign>
    void change(int sq, char piece) {
        const auto& row = (*placements)[pieceOffset[static_cast<unsigned char>(piece)] + sq];
        for (int i = 0; i < 8; ++i) sum.hidden[i] += Sign * row.hidden[i];
        sum.balance += Sign * row.balance;
        sum.nonPawn += Sign * row.nonPawn;
        sum.kings += Sign * row.kings;
        if (piece == 'P' || piece == 'p') pawns[piece == 'P'] ^= std::uint64_t{1} << sq;
    }
};

}  // namespace chess::position
