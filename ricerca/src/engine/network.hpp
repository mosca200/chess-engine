#pragma once

#include "board.hpp"

namespace chess::detail {

// AUTO-01. Solo dati interi in ricerca. Le 288 somme di stato legale
// sono indipendenti dalla collocazione dei pezzi.
struct Network {
    position::Placements cells;
    std::array<position::Hidden, 2 * 16 * 9> states;
    position::Hidden output;
    int bias;

    explicit Network(const char* path);
    int correction(const Board& board) const;
};

}  // namespace chess::detail
