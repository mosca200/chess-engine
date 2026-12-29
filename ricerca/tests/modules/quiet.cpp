#include "board.hpp"

#include <algorithm>
#include <cstdint>
#include <iostream>
#include <stdexcept>

using namespace chess;

namespace {

struct Counts {
    int positions = 0, quiet = 0, checks = 0, castles = 0, mates = 0, flights = 0;
};

// Per ogni tranquilla la verita' viene dal figlio, inclusi i casi
// scartati dal prefiltro. Verifica anche l'uscita rapida sulle fughe.
void compare(Board& b, const std::vector<Move>& legal, Counts& count) {
    if (b.inCheck()) return;
    ++count.positions;
    const auto checks = b.quietChecks();
    const auto key = b.key(), history = b.historyKey();
    const auto fen = b.fen();
    for (Move m : legal) {
        if (m.promotion || b.isCapture(m)) continue;
        ++count.quiet;
        const auto moving = b.piece(m.from);
        const bool candidate = checks.possible(moving, m);
        b.make(m);
        if (b.inCheck()) {
            if (!candidate) throw std::runtime_error("Scacco scartato " + fen + " " + m.uci());
            ++count.checks;
            if (position::kind(moving) == 'k' && (m.to == m.from + 2 || m.to == m.from - 2))
                ++count.castles;
            const auto replies = b.legal();
            const auto before = b.fen();
            const bool flight = std::any_of(replies.begin(), replies.end(), [&](Move reply) {
                return position::kind(b.piece(reply.from)) == 'k';
            });
            if (b.hasKingEscape() != flight || b.fen() != before)
                throw std::runtime_error("Fuga discordante " + before);
            count.flights += flight;
            count.mates += replies.empty();
        }
        b.undo();
        if (b.key() != key || b.historyKey() != history)
            throw std::runtime_error("Chiavi dopo undo " + fen);
    }
    if (b.fen() != fen) throw std::runtime_error("Stato dopo undo " + fen);
}

}  // namespace

int main() {
    Counts count;
    for (const char* fen : {"5k2/8/8/8/8/8/8/4K2R w K - 0 1", "3k4/8/8/8/8/8/8/R3K3 w Q - 0 1",
                            "4k2r/8/8/8/8/8/8/5K2 b k - 0 1", "r3k3/8/8/8/8/8/8/3K4 b q - 0 1",
                            "4k3/8/8/8/8/4N3/8/4R2K w - - 0 1", "7k/8/8/8/3R4/8/8/B6K w - - 0 1",
                            "7k/8/5KQ1/8/8/8/8/8 w - - 149 1"}) {
        Board b(fen);
        compare(b, b.legal(), count);
    }
    if (count.castles != 4 || !count.mates) throw std::runtime_error("Copertura arrocco o matto");
    std::uint32_t seed = 52008;
    for (int i = 0; i < 128; ++i) {
        Board b;
        for (int ply = 0; ply < 80; ++ply) {
            const auto legal = b.legal();
            if (b.result(legal) != Result::Ongoing) break;
            compare(b, legal, count);
            seed = 1664525u * seed + 1013904223u;
            b.make(legal[seed % legal.size()]);
        }
    }
    if (count.quiet < 100000 || !count.flights || count.checks <= count.flights)
        throw std::runtime_error("Copertura insufficiente");
    std::cout << "OK posizioni " << count.positions << " tranquille " << count.quiet
              << " scacchi " << count.checks << " arrocchi con scacco " << count.castles
              << " con fuga " << count.flights << " matti " << count.mates << '\n';
}
