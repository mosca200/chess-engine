#include "board.hpp"
#include "sequenza/osserva.hpp"

#include <algorithm>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <random>
#include <stdexcept>
#include <string>
#include <vector>

namespace {
using chess::Board;
using chess::Move;
using chess::Result;

void check(bool ok, const std::string& message) {
    if (!ok) throw std::runtime_error(message);
}

std::vector<std::string> moves(Board& board) {
    std::vector<std::string> result;
    for (Move mv : board.legal()) result.push_back(mv.uci());
    std::sort(result.begin(), result.end());
    check(std::adjacent_find(result.begin(), result.end()) == result.end(),
          "Mosse duplicate in " + board.fen());
    return result;
}

bool has(Board& board, const std::string& name) {
    auto list = moves(board);
    return std::binary_search(list.begin(), list.end(), name);
}

Result status(Board& board) {
    return board.result(!board.legal().empty());
}

struct Snapshot {
    std::string fen;
    std::uint64_t key, history;
    int repetitions;
    std::vector<std::string> legal;

    explicit Snapshot(Board& board)
        : fen(board.fen()), key(board.key()), history(board.historyKey()),
          repetitions(board.repetitions()), legal(moves(board)) {}

    void verify(Board& board, const std::string& where) const {
        check(board.fen() == fen && board.key() == key && board.historyKey() == history
              && board.repetitions() == repetitions && moves(board) == legal,
              where + " atteso " + fen + ", trovato " + board.fen());
    }
};

void play(Board& board, const std::string& name) {
    const std::string before = board.fen();
    check(board.play(name), "Mossa rifiutata " + name + " in " + before);
    check(board.key() == Board(board.fen()).key(), "Chiave dopo " + name + " in " + before);
}

std::uint64_t perft(Board& board, int depth) {
    if (depth == 0) return 1;
    auto list = board.legal();
    if (depth == 1) return list.size();
    std::uint64_t nodes = 0;
    for (Move mv : list) {
        board.make(mv);
        nodes += perft(board, depth - 1);
        board.undo();
    }
    return nodes;
}

void checkPerft(const std::string& name, Board board, const std::vector<std::uint64_t>& expected) {
    Snapshot start(board);
    int depth = 0;
    for (auto target : expected) {
        auto t0 = std::chrono::steady_clock::now();
        const auto n = perft(board, ++depth);
        const auto dt = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - t0);
        std::cout << "Perft " << name << " d=" << depth << " atteso=" << target
                  << " osservato=" << n << " ms=" << dt.count() << '\n';
        check(n == target, "Perft errato in " + board.fen());
        start.verify(board, "Undo perft " + name);
    }
}

void fenValidation() {
    for (auto fen : {"8/8/8/8/8/8/8/8 w - - 0 1", "8/8/8/8/8/8/1k6/K7 w - - 0 1",
                     "7k/8/8/8/8/8/8/K7 b k - 0 1", "7k/8/8/8/8/8/8/K7 w - d6 0 2",
                     "7k/8/8/8/8/8/8/K7 x - - 0 1", "7k/8/8/8/8/8/8/K7 w - - -1 1",
                     "7k/8/8/8/8/8/8/K7 w - - 0 0", "7k/8/8/8/8/8/8/K7 w - - 0 1 altro"}) {
        try {
            Board invalid(fen);
        } catch (const std::invalid_argument&) {
            continue;
        }
        throw std::runtime_error(std::string("FEN invalido accettato ") + fen);
    }
}

void castling() {
    Board board("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    Snapshot start(board);
    check(has(board, "e1g1") && has(board, "e1c1"), "Arrocchi bianchi");
    play(board, "e1g1");
    check(board.fen() == "r3k2r/8/8/8/8/8/8/R4RK1 b kq - 1 1", "Arrocco corto");
    play(board, "e8c8");
    check(board.fen() == "2kr3r/8/8/8/8/8/8/R4RK1 w - - 2 2", "Arrocco lungo");
    board.undo();
    board.undo();
    start.verify(board, "Undo arrocchi");
    play(board, "a1a8");
    check(board.fen() == "R3k2r/8/8/8/8/8/8/4K2R b Kk - 0 1", "Cattura di torre su a8");
    board.undo();
    start.verify(board, "Undo cattura di torre");
    for (auto move : {"h1h2", "h8h7", "h2h1", "h7h8"}) play(board, move);
    check(board.key() != start.key && !has(board, "e1g1") && board.repetitions() == 1,
          "Diritti di arrocco persi e chiave");
    Board attacked("4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1");
    check(!has(attacked, "e1g1") && has(attacked, "e1c1"), "Transito sotto attacco");
    Board checked("4k3/8/8/8/4r3/8/8/R3K2R w KQ - 0 1");
    check(!has(checked, "e1g1") && !has(checked, "e1c1"), "Arrocco sotto scacco");
}

void enPassant() {
    Board pin("k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 2");
    check(!has(pin, "e5d6") && pin.key() == Board("k3r3/8/8/3pP3/8/8/8/4K3 w - - 0 2").key(),
          "En passant inchiodato e chiave");
    Board discovered("k7/8/8/r4pPK/8/8/8/8 w - f6 0 2");
    check(!has(discovered, "g5f6"), "En passant scopre la torre in orizzontale");
    Board board("k7/8/8/3pP3/4K3/8/8/8 w - d6 0 2");
    Snapshot start(board);
    check(board.inCheck() && board.key() != Board("k7/8/8/3pP3/4K3/8/8/8 w - - 0 2").key(),
          "Chiave con evasione en passant");
    for (Move mv : board.legal())
        if (mv.uci() == "e5d6") check(board.isCapture(mv), "En passant non classificato come cattura");
    play(board, "e5d6");
    check(board.fen() == "k7/8/3P4/8/4K3/8/8/8 b - - 0 2", "Evasione en passant");
    board.undo();
    start.verify(board, "Undo en passant");
    Board opening;
    play(opening, "e2e4");
    check(opening.key() == Board("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1").key(),
          "En passant senza cattura");
}

void enPassantClock() {
    int rejected = 0;
    for (const std::string prefix : {"k7/8/8/3pP3/4K3/8/8/8 w - d6 ",
                                     "8/8/8/4k3/3Pp3/8/8/K7 b - d3 "}) {
        const auto valid = prefix + "0 52";
        Board board(valid);
        check(board.fen() == valid && has(board, board.white() ? "e5d6" : "e4d3"),
              "En passant valido non disponibile " + valid);
        std::cout << valid << " accettata\n";
        for (int clock : {1, 100}) {
            const auto invalid = prefix + std::to_string(clock) + " 52";
            try {
                Board unexpected(invalid);
                std::cout << invalid << " accettata per errore\n";
            } catch (const std::invalid_argument&) {
                ++rejected;
                std::cout << invalid << " rifiutata\n";
            }
        }
    }
    check(rejected == 4, "Con casa en passant il contatore deve essere zero");
}

void forcedDead() {
    Board live("8/8/8/8/8/2k5/r7/K7 w - - 0 2");
    check(status(live) == Result::Ongoing && has(live, "a1a2") && has(live, "a1b1"),
          "Patta indebita con evasione alternativa");
    for (auto mv : {"a1b1", "a2a3", "b1c1", "a3a1"}) play(live, mv);
    check(status(live) == Result::Mate, "Matto cooperativo non riconosciuto");
    std::cout << "Controllo vivo a1b1 a2a3 b1c1 a3a1 matto\n";

    for (bool white : {true, false}) {
        Board board(white ? "8/8/8/8/8/8/r1k5/K7 w - - 0 2" : "k7/R1K5/8/8/8/8/8/8 b - - 0 2");
        const std::string only = white ? "a1a2" : "a8a7";
        Snapshot start(board);
        check(board.inCheck() && start.legal == std::vector<std::string>{only}, "Evasione unica " + only);
        const auto nodes = perft(board, 2);
        check(nodes == 5, "Perft alterato dalla patta");
        board.make(board.legal().front());
        check(status(board) == Result::Dead, "Soli re dopo la cattura");
        board.undo();
        const bool dead = status(board) == Result::Dead;
        const bool played = board.play(only);
        std::cout << start.fen << " perft=1/" << nodes << " dead=" << dead
                  << " play(" << only << ")=" << played << '\n';
        check(dead && !played, "La patta deve precedere la cattura obbligata " + only);
        start.verify(board, "Dopo cattura rifiutata");
    }
}

void promotions() {
    for (bool white : {true, false}) {
        Board board(white ? "1r5k/P7/8/8/8/8/8/7K w - - 0 1"
                          : "7k/8/8/8/8/8/p7/1R5K b - - 0 1");
        Snapshot start(board);
        for (int file : {0, 1}) {
            std::string mv = white ? "a7a8" : "a2a1";
            mv[2] = char('a' + file);
            check(!board.play(mv) && !board.play(mv + 'k'), "Promozione incompleta o a re");
            start.verify(board, "Dopo promozione rifiutata");
            for (char p : std::string("qrbn")) {
                play(board, mv + p);
                check(board.piece((white ? 56 : 0) + file) == (white ? char(p - 'a' + 'A') : p),
                      "Pezzo promosso errato " + mv + p);
                board.undo();
                start.verify(board, "Undo promozione " + mv + p);
            }
        }
    }
}

void draws() {
    Board board;
    Snapshot initial(board);
    check(!board.play("a2a5"), "Mossa illegale accettata");
    initial.verify(board, "Dopo mossa rifiutata");
    for (int count = 2; count <= 5; ++count) {
        for (auto move : {"g1f3", "g8f6", "f3g1", "f6g8"}) play(board, move);
        check(board.key() == initial.key && board.repetitions() == count,
              "Numero di ripetizioni " + std::to_string(count));
        Board loaded(board.fen());
        check(loaded.repetitions() == 1 && board.historyKey() != loaded.historyKey(),
              "Storia persa o inventata al caricamento FEN");
        if (count < 5)
            check(status(board) == Result::Ongoing && board.claimable() == (count >= 3), "Triplice");
        else
            check(status(board) == Result::Fivefold, "Quintupla");
    }
    check(!board.play("a2a3"), "Partita ripresa dopo quintupla");
    for (int i = 0; i < 16; ++i) board.undo();
    initial.verify(board, "Undo ripetizioni");
    check(board.key() != Board("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1").key(),
          "Turno assente dalla chiave");
    Board fifty("7k/8/8/8/8/8/P7/R3K3 w - - 99 51");
    check(!fifty.claimable(), "Reclamo prematuro");
    play(fifty, "a1b1");
    check(fifty.halfmove() == 100 && fifty.claimable() && status(fifty) == Result::Ongoing,
          "Regola delle 50 mosse");
    play(fifty, "h8h7");
    play(fifty, "a2a3");
    check(fifty.halfmove() == 0 && !fifty.claimable() && fifty.repetitions() == 1,
          "Azzeramento con mossa di pedone");
    Board late("7k/8/8/8/8/8/8/R3K3 w - - 149 76");
    Board fresh("7k/8/8/8/8/8/8/R3K3 w - - 0 1");
    check(fresh.key() == late.key() && fresh.historyKey() != late.historyKey(),
          "Separazione fra chiave e contatore");
    check(late.claimable() && status(late) == Result::Ongoing, "Patta automatica prematura");
    play(late, "a1b1");
    check(late.halfmove() == 150 && status(late) == Result::SeventyFive, "Regola delle 75 mosse");
    Board over("7k/8/8/8/8/8/P7/R3K3 w - - 150 76");
    check(!over.play("a2a3") && over.halfmove() == 150, "Partita ripresa dopo 75 mosse");
    Board mate("7k/8/5KQ1/8/8/8/8/8 w - - 149 76");
    play(mate, "g6g7");
    check(mate.halfmove() == 150 && status(mate) == Result::Mate, "Precedenza del matto");
    Board stale("7k/5K2/6Q1/8/8/8/8/8 b - - 0 1");
    check(status(stale) == Result::Stalemate, "Stallo");
    for (auto fen : {"7k/8/8/8/8/8/8/K7 w - - 0 1", "7k/8/8/8/8/8/8/KB6 w - - 0 1",
                     "7k/8/8/8/8/8/8/KN6 w - - 0 1", "5b1k/8/8/8/8/8/8/K1B5 w - - 0 1"}) {
        Board dead(fen);
        check(status(dead) == Result::Dead, "Posizione morta " + dead.fen());
        check(!dead.play(dead.legal().front().uci()), "Partita ripresa da posizione morta");
    }
    for (auto fen : {"7k/8/8/8/8/8/8/KNN5 w - - 0 1", "4b2k/8/8/8/8/8/8/K1B5 w - - 0 1"}) {
        Board live(fen);
        check(status(live) == Result::Ongoing, "Falsa posizione morta " + live.fen());
    }
}

void randomUndo() {
    constexpr unsigned seed = 20261223;
    std::mt19937 rng(seed);
    int checked = 0;
    for (int game = 0; game < 32; ++game) {
        Board board;
        std::vector<Snapshot> history;
        for (int ply = 0; ply < 96; ++ply) {
            auto list = board.legal();
            if (board.result(!list.empty()) != Result::Ongoing) break;
            history.emplace_back(board);
            board.make(list[rng() % list.size()]);
            const Board loaded(board.fen());
            check(board.key() == loaded.key() && board.fen() == loaded.fen(), "Round trip " + board.fen());
        }
        while (!history.empty()) {
            board.undo();
            history.back().verify(board, "Undo partita " + std::to_string(game) +
                                         " ply " + std::to_string(history.size()));
            history.pop_back();
            ++checked;
        }
    }
    std::cout << "Undo casuali seed=" << seed << " sequenze=32 verifiche=" << checked
              << " differenze=0\n";
}
}  // namespace

int main(int argc, char** argv) {
    try {
        if (argc == 2 && std::string(argv[1]) == "--forced-dead") {
            forcedDead();
            return 0;
        }
        if (argc == 2 && std::string(argv[1]) == "--ep-clock") {
            enPassantClock();
            return 0;
        }
        if (argc == 2 && std::string(argv[1]) == "--sequenza") return sequenza::run();
        if (argc == 2 && std::string(argv[1]) == "--legal") {
            std::string fen;
            while (std::getline(std::cin, fen)) {
                Board board(fen);
                const auto list = moves(board);
                for (std::size_t i = 0; i < list.size(); ++i)
                    std::cout << (i ? " " : "") << list[i];
                std::cout << '\n';
            }
            return 0;
        }
        check(argc == 1, "Uso: regole [--legal | --sequenza | --forced-dead | --ep-clock]");
        checkPerft("startpos", Board(), {20, 400, 8902, 197281});
        checkPerft("Kiwipete", Board("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1"),
                   {48, 2039, 97862});
        checkPerft("CPW3", Board("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1"),
                   {14, 191, 2812, 43238});
        checkPerft("CPW4", Board("r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1"),
                   {6, 264, 9467});
        checkPerft("CPW5", Board("rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8"),
                   {44, 1486, 62379});
        fenValidation();
        enPassantClock();
        forcedDead();
        castling();
        enPassant();
        promotions();
        draws();
        std::cout << "OK FEN, arrocchi, en passant, 16 promozioni, matto, stallo, posizioni morte, "
                     "ripetizioni 3/5, mosse 50/75, precedenza matto, chiavi\n";
        randomUndo();
        return 0;
    } catch (const std::exception& e) {
        std::cerr << "ERRORE regole: " << e.what() << '\n';
        return 1;
    }
}
