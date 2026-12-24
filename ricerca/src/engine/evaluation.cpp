#include "evaluation.hpp"

#include <algorithm>

namespace chess {
using detail::value;
using detail::center;
using position::kind;

int evaluate(const Board& pos) {
    int score = 0, nonPawn = 0, kingCenter = 0;
    for (int sq = 0; sq < 64; ++sq) {
        const char p = pos.piece(sq);
        if (p == '.') continue;
        const int sign = p <= 'Z' ? 1 : -1;
        const int rank = sign > 0 ? sq / 8 : 7 - sq / 8;
        int points = value(p);
        if (kind(p) != 'p') nonPawn += points;
        switch (kind(p)) {
            case 'p': points += rank * 7 + center(sq); break;
            case 'n': points += center(sq) * 4; break;
            case 'b': points += center(sq) * 2; break;
            case 'r': points += rank == 6 ? 14 : 0; break;
            case 'k': kingCenter += sign * center(sq); break;
        }
        score += sign * points;
    }
    score += kingCenter * (nonPawn <= 1800 ? 4 : -2);
    return std::clamp(pos.white() ? score : -score, -28000, 28000);
}

}  // namespace chess
