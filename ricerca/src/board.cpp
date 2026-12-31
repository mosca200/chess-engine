#include "board.hpp"
#include "position/castling.hpp"

#include <limits>
#include <stdexcept>

namespace chess {
using namespace position;

void Board::put(int sq, char p) {
    const char old = piece(sq);
    state_.history.replace(sq, old, p);
    if (placements) {
        if (old != '.') state_.accumulator.change<-1>(sq, old);
        if (p != '.') state_.accumulator.change<1>(sq, p);
    }
    state_.cells[sq] = p;
}

void Board::updateKeys(bool resetHistory) {
    // La FEN conserva ogni doppia spinta. La chiave tiene conto solo di
    // quelle che consentono una cattura legale anche dopo aver verificato il re.
    const int epFile = state_.ep >= 0 && hasLegalEp(state_.ep) ? file(state_.ep) : -1;
    state_.accumulator.epFile = epFile;
    state_.history.record(white(), state_.rights, epFile, resetHistory, past_.size());
}

void Board::make(Move move) {
    past_.push_back(state_);
    const auto [from, to, promotion] = move;
    const bool w = white();
    const char moving = piece(from);
    const bool pawn = kind(moving) == 'p';
    const bool resetClock = pawn || piece(to) != '.';
    if (enPassant(from, to)) put(to - pawnStep(w), '.');
    if (kind(moving) == 'k') {
        state_.king[w] = to;
        const Castle& c = castle(w, to > from);
        if (from == c.king && to == c.destination) {
            put(c.transit(), piece(c.rook));
            put(c.rook, '.');
        }
    }
    put(from, '.');
    put(to, promotion ? colored(promotion, w) : moving);
    state_.ep = pawn && (to == from + 16 || to == from - 16) ? (from + to) / 2 : -1;
    state_.rights &= ~(lostRights[from] | lostRights[to]);
    if (resetClock) state_.halfmove = 0;
    else if (state_.halfmove < std::numeric_limits<int>::max()) ++state_.halfmove;
    if (!w && state_.fullmove < std::numeric_limits<std::uint64_t>::max()) ++state_.fullmove;
    state_.white = !w;
    updateKeys(resetClock || past_.back().rights != state_.rights);
}

void Board::undo() {
    if (past_.empty()) throw std::logic_error("undo senza mosse");
    state_ = past_.back();
    past_.pop_back();
}

}  // namespace chess
