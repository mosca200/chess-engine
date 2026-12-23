#pragma once

#include "board.hpp"

#include <algorithm>

namespace chess::detail {

// Una sola coppia, locale all'invocazione del padre. Nessun valore della ricerca.
struct Refutation {
    Move candidate, reply;

    Move forSibling(Move next) const {
        return next == candidate ? Move{} : reply;
    }
};

struct Ranks {
    int before = 0, after = 0;
    bool operator==(const Ranks&) const = default;
};

// L'ordine ordinario ha gia' portato in testa l'eventuale mossa legale TT.
// Il confronto Move comprende la promozione. rotate preserva tutte le altre precedenze.
inline Ranks promoteDefense(std::vector<Move>& moves, Move tt, Move reply) {
    auto it = std::find(moves.begin(), moves.end(), reply);
    if (it == moves.end()) return {};
    const int rank = static_cast<int>(it - moves.begin()) + 1;
    const int target = moves.front() == tt && reply != tt ? 2 : 1;
    if (rank > target) std::rotate(moves.begin() + target - 1, it, it + 1);
    return {rank, target};
}

}  // namespace chess::detail
