#include "board.hpp"

#include <algorithm>

namespace chess {
using namespace position;

int Board::repetitions() const {
    int count = 1;
    for (std::size_t i = past_.size(); i >= state_.history.reversibleStart + 2; i -= 2)
        if (past_[i - 2].history.key == key()) ++count;
    return count;
}

bool Board::deadMaterial(int excluded) const {
    // Criterio sufficiente. Due cavalli contro re non escludono un matto
    // cooperativo, anche se non possono forzarlo. Non analizziamo le fortezze.
    int knights = 0, bishops = 0;
    for (int sq = 0; sq < 64; ++sq) {
        if (sq == excluded) continue;
        switch (kind(piece(sq))) {
            case 'k': case '.': break;
            case 'n': ++knights; break;
            case 'b': bishops |= 1 << ((rank(sq) + file(sq)) % 2); break;
            default: return false;
        }
    }
    return knights == 0 ? bishops != 3 : knights == 1 && !bishops;
}

Result Board::result(bool hasLegalMoves) const {
    // Compatibilita' con chi non conserva la lista delle mosse.
    if (!hasLegalMoves) return result(std::vector<Move>{});
    Board copy = *this;
    return result(copy.legal());
}

Result Board::result(const std::vector<Move>& moves) const {
    if (moves.empty()) return inCheck() ? Result::Mate : Result::Stalemate;
    if (deadMaterial()) return Result::Dead;
    // Ogni mossa legale deve lasciare materiale morto in una semimossa.
    // Basta omettere la vittima. L'alfiere mantiene il colore
    // delle case, l'en passant lascia un pedone e si puo' promuovere a donna.
    if (std::all_of(moves.begin(), moves.end(), [&](Move move) {
            return isCapture(move) && !move.promotion && deadMaterial(move.to);
        })) return Result::Dead;
    if (repetitions() >= 5) return Result::Fivefold;
    if (halfmove() >= 150) return Result::SeventyFive;
    return Result::Ongoing;
}

}  // namespace chess
