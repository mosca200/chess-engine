#include "evaluation.hpp"

#include <algorithm>
#include <bit>
#include <cstdint>

namespace chess {
using detail::value;
using detail::center;
using position::kind;

namespace {
// Una casella per bit, da a1 a h8. Le colonne esterne non si toccano.
constexpr std::uint64_t adjacent(std::uint64_t pawns) {
    constexpr std::uint64_t a = 0x0101010101010101ULL;
    constexpr std::uint64_t h = a << 7;
    return ((pawns & ~a) >> 1) | ((pawns & ~h) << 1);
}

template<bool White>
int passedBonus(std::uint64_t own, std::uint64_t enemy) {
    // Sulla stessa colonna basta un pedone di qualunque colore davanti.
    // Sulle adiacenti contano soltanto i pedoni avversari.
    auto blockers = own | enemy | adjacent(enemy);
    const auto behind = [](std::uint64_t bits, int n) {
        return White ? bits >> n : bits << n;
    };
    blockers |= behind(blockers, 8);
    blockers |= behind(blockers, 16);
    blockers |= behind(blockers, 32);
    // L'ultimo spostamento esclude la traversa del bloccante stesso.
    auto passed = own & ~behind(blockers, 8);
    constexpr int bonus[] = {0, 0, 0, 5, 15, 30, 60, 0};
    int total = 0;
    while (passed) {
        const int rank = std::countr_zero(passed) / 8;
        total += bonus[White ? rank : 7 - rank];
        passed &= passed - 1;
    }
    return total;
}

template<bool White>
int shield(int king, std::uint64_t own) {
    // Solo i re sulle prime due traverse. Ai bordi la finestra resta larga tre colonne.
    const int rank = White ? king / 8 : 7 - king / 8;
    if (rank > 1) return 0;
    const int left = std::clamp(king % 8, 1, 6) - 1;
    const unsigned files = 7u << left;
    const unsigned second = rank == 0 ? files & (own >> (White ? 8 : 48)) : 0;
    const unsigned third = files & ~second & (own >> (White ? 16 : 40));
    return 12 * std::popcount(second) + 6 * std::popcount(third);
}
}  // namespace

int evaluate(const Board& pos) {
    std::uint64_t pawns[2]{};
    int kings[2]{};
    int score = 0, nonPawn = 0, kingCenter = 0;
    for (int sq = 0; sq < 64; ++sq) {
        const char p = pos.piece(sq);
        if (p == '.') continue;
        const int sign = p <= 'Z' ? 1 : -1;
        const int rank = sign > 0 ? sq / 8 : 7 - sq / 8;
        int points = value(p);
        if (kind(p) != 'p') nonPawn += points;
        switch (kind(p)) {
            case 'p':
                pawns[p == 'P'] |= std::uint64_t{1} << sq;
                points += rank * 7 + center(sq);
                break;
            case 'n': points += center(sq) * 4; break;
            case 'b': points += center(sq) * 2; break;
            case 'r': points += rank == 6 ? 14 : 0; break;
            case 'k':
                kings[p == 'K'] = sq;
                kingCenter += sign * center(sq);
                break;
        }
        score += sign * points;
    }
    score += passedBonus<true>(pawns[1], pawns[0]) - passedBonus<false>(pawns[0], pawns[1]);
    score += kingCenter * (nonPawn <= 1800 ? 4 : -2);
    const int phase = std::clamp(nonPawn - 1800, 0, 3200);
    if (phase) {
        const int net = shield<true>(kings[1], pawns[1]) - shield<false>(kings[0], pawns[0]);
        score += net * phase / 3200;
    }
    return std::clamp(pos.white() ? score : -score, -28000, 28000);
}

}  // namespace chess
