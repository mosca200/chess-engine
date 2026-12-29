#pragma once

#include "board.hpp"

#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

// Adattatore di sola osservazione per regole --sequenza. Le stringhe JSON
// provengono dalla scacchiera (FEN canonica e UCI), mai dall'input grezzo.
namespace sequenza {
using chess::Board;
using chess::Move;
using chess::Result;

inline const char* name(Result r) {
    switch (r) {
        case Result::Ongoing: return "Ongoing";
        case Result::Mate: return "Mate";
        case Result::Stalemate: return "Stalemate";
        case Result::Dead: return "Dead";
        case Result::Fivefold: return "Fivefold";
        case Result::SeventyFive: return "SeventyFive";
    }
    throw std::logic_error("Esito sconosciuto");
}

inline void state(const Board& board, const std::vector<Move>& all) {
    const auto result = board.result(all);
    // Le chiavi a 64 bit viaggiano come stringhe decimali fino al confronto.
    std::cout << "{\"fen\":\"" << board.fen() << "\",\"key\":\"" << board.key()
              << "\",\"history\":\"" << board.historyKey() << "\",\"repetitions\":" << board.repetitions()
              << ",\"check\":" << board.inCheck() << ",\"result\":\"" << name(result)
              << "\",\"claim\":" << (result == Result::Ongoing && board.claimable()) << '}';
}

inline std::vector<Move> observe(Board& board) {
    // Serve la lista completa anche per conoscere l'esito prima di legal().
    Board copy = board;
    std::cout << "{\"before\":";
    state(board, copy.legal());
    const auto moves = board.legal();
    std::cout << ",\"state\":";
    state(board, moves);
    std::cout << ",\"moves\":[";
    bool first = true;
    for (Move m : moves) {
        if (!first) std::cout << ',';
        std::cout << '"' << m.uci() << (board.isCapture(m) ? "*\"" : "\"");
        first = false;
    }
    std::cout << "]}";
    return moves;
}

inline int run() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);
    std::cout << std::boolalpha;
    std::string line;
    while (std::getline(std::cin, line)) {
        const auto sep = line.find('\t');
        if (sep == std::string::npos) throw std::invalid_argument("Richieste FEN e sequenza");
        Board board(line.substr(0, sep));
        std::istringstream prefix(line.substr(sep + 1));
        for (std::string move; prefix >> move; )
            if (!board.play(move)) throw std::runtime_error("Mossa rifiutata " + move + " in " + line);

        std::cout << "{\"first\":";
        const auto moves = observe(board);
        std::cout << ",\"again\":";
        observe(board);
        std::cout << ",\"branches\":[";
        for (std::size_t i = 0; i < moves.size(); ++i) {
            if (i) std::cout << ',';
            board.make(moves[i]);
            std::cout << "{\"made\":";
            observe(board);
            board.undo();
            std::cout << ",\"undo\":";
            observe(board);
            std::cout << '}';
        }
        std::cout << "]}\n";
    }
    return std::cin.eof() && std::cout ? 0 : 1;
}
}  // namespace sequenza
