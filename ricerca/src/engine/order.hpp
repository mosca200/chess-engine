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
    if (moves.size() < 2) return;

    // Liste brevi senza allocazioni. Spostiamo solo punteggi inferiori,
    // lasciando davanti tutte le mosse precedenti a pari merito.
    constexpr std::size_t small = 64;
    if (moves.size() <= small) {
        int scores[small];
        scores[0] = priority(pos, moves.front(), hint);
        for (std::size_t i = 1; i < moves.size(); ++i) {
            const Move move = moves[i];
            const int score = priority(pos, move, hint);
            auto j = i;
            while (j > 0 && scores[j - 1] < score) {
                scores[j] = scores[j - 1];
                moves[j] = moves[j - 1];
                --j;
            }
            scores[j] = score;
            moves[j] = move;
        }
        return;
    }

    // Per liste grandi evitiamo il costo quadratico dell'inserimento.
    struct Ranked {
        Move move;
        int score;
    };
    std::vector<Ranked> ranked;
    ranked.reserve(moves.size());
    for (Move move : moves) ranked.push_back({move, priority(pos, move, hint)});
    std::stable_sort(ranked.begin(), ranked.end(), [](const Ranked& a, const Ranked& b) {
        return a.score > b.score;
    });
    for (std::size_t i = 0; i < ranked.size(); ++i) moves[i] = ranked[i].move;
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
