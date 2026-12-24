#include "board.hpp"

#include <cstdint>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

namespace {
using chess::Board;
using chess::Move;
using chess::Result;

void check(bool condition, const char* message) {
    if (!condition) throw std::runtime_error(message);
}

// Firme di d5894d7, incluso l'ordine PRIMA di qualunque ordinamento della ricerca.
std::string sequence(Board& b) {
    std::string s;
    for (Move m : b.legal()) {
        if (!s.empty()) s += ' ';
        s += m.uci();
        if (b.isCapture(m)) s += '*';
    }
    return s;
}

void specialMoves() {
    Board ep("k3r3/8/8/2PpP3/8/8/8/4K3 w - d6 0 2");
    const auto fen = ep.fen();
    check(sequence(ep) == "e1f1 e1d1 e1e2 e1d2 e1f2 c5c6 c5d6* e5e6", "EP con un pedone inchiodato su due");
    check(!ep.play("e5d6") && ep.play("c5d6"), "EP dalla casa sbagliata");
    check(ep.fen() == "k3r3/8/3P4/4P3/8/8/8/4K3 b - - 0 2", "FEN dopo EP");
    ep.undo();
    check(ep.fen() == fen && ep.key() == 16449602804441135548ULL &&
          ep.historyKey() == 16674352264294889988ULL, "Ripristino EP");

    Board rooks("r3k2r/8/8/8/8/8/8/R3K2R w qkQK - 0 1");
    check(rooks.fen() == "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "Ordine dei diritti in FEN");
    check(sequence(rooks) == "a1b1 a1c1 a1d1 a1a2 a1a3 a1a4 a1a5 a1a6 a1a7 a1a8* "
          "e1f1 e1d1 e1e2 e1d2 e1f2 e1g1 e1c1 h1g1 h1f1 h1h2 h1h3 h1h4 h1h5 h1h6 h1h7 h1h8*",
          "Ordine degli arrocchi");
    check(rooks.play("e1c1") && rooks.play("e8g8") &&
          rooks.fen() == "r4rk1/8/8/8/8/8/8/2KR3R w - - 2 2", "Arrocco bianco lungo e nero corto");
    rooks.undo();
    rooks.undo();
    check(rooks.key() == 17151374096153275076ULL && rooks.historyKey() == 17406825193534349173ULL,
          "Ripristino arrocchi");

    Board promotion("1r5k/P7/8/8/8/8/8/7K w - - 0 1");
    check(sequence(promotion) == "h1g1 h1h2 h1g2 a7a8q a7a8r a7a8b a7a8n a7b8q* a7b8r* a7b8b* a7b8n*",
          "Ordine delle promozioni con e senza cattura");
}

void history() {
    Board board;
    check(sequence(board) == "b1c3 b1a3 g1h3 g1f3 a2a3 a2a4 b2b3 b2b4 c2c3 c2c4 d2d3 d2d4 "
          "e2e3 e2e4 f2f3 f2f4 g2g3 g2g4 h2h3 h2h4", "Ordine iniziale");
    check(board.key() == 17032789268608208528ULL && board.historyKey() == 10889597410602936095ULL,
          "Chiavi iniziali");
    for (const char* m : {"g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1"})
        check(board.play(m), "Prefisso della triplice");
    check(!board.claimable() && board.historyKey() == 16495583633214221797ULL, "Reclamo anticipato");
    Board other = board;
    check(board.play("f6g8") && board.claimable() && board.repetitions() == 3 &&
          board.historyKey() == 13848490390966368566ULL, "Reclamo con mossa dichiarata");
    check(!other.claimable() && other.historyKey() == 16495583633214221797ULL, "Storia condivisa fra copie");
    check(board.play("e2e4") && !board.claimable() && board.repetitions() == 1 &&
          board.historyKey() == 16734220836201526800ULL, "Inizio del tratto reversibile");
    board.undo();
    board.undo();
    check(board.fen() == other.fen() && board.historyKey() == other.historyKey(), "Undo oltre mossa irreversibile");
}

void deadPositionLimit() {
    // Muro di pedoni bloccati. Le colonne pari sono occupate e quelle
    // dispari controllate. Esploriamo la chiusura delle mosse legali,
    // trascurando i contatori come in perft. Nessuna via allo scacco.
    Board wall("7k/8/8/p1p1p1p1/P1P1P1P1/8/8/K7 w - - 0 1");
    check(wall.result(wall.legal()) == Result::Ongoing, "Limite storico sulle posizioni morte cambiato");
    std::unordered_set<std::uint64_t> seen{wall.key()};
    std::vector<std::string> pending{wall.fen()};
    for (std::size_t i = 0; i < pending.size(); ++i) {
        Board board(pending[i]);
        check(!board.inCheck(), "Scacco oltre il muro");
        for (Move m : board.legal()) {
            check(board.piece(m.from) == (board.white() ? 'K' : 'k') && !board.isCapture(m) &&
                  (board.white() ? m.to < 24 : m.to >= 40), "Muro attraversabile");
            board.make(m);
            if (seen.insert(board.key()).second) pending.push_back(board.fen());
            board.undo();
        }
    }
    check(seen.size() == 24 * 24 * 2, "Configurazioni dei due re e del turno");
    std::cout << "Limite storico " << wall.fen() << " esito=Ongoing configurazioni=" << seen.size()
              << " scacchi=0\n";
}
}  // namespace

int main() {
    try {
        specialMoves();
        history();
        deadPositionLimit();
        std::cout << "OK posizione, ordine legale, chiavi, indipendenza della storia e undo\n";
    } catch (const std::exception& e) {
        std::cerr << "ERRORE posizione " << e.what() << '\n';
        return 1;
    }
}
