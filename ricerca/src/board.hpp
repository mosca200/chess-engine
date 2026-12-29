#pragma once

#include "position/history.hpp"
#include "position/piece.hpp"

#include <array>
#include <cstdint>
#include <string>
#include <vector>

namespace chess {

// a1 = 0, h8 = 63. Promozione in minuscolo come nella notazione UCI.
struct Move {
    int from = -1;
    int to = -1;
    char promotion = 0;
    bool operator==(const Move&) const = default;
    std::string uci() const;
};

enum class Result { Ongoing, Mate, Stalemate, Dead, Fivefold, SeventyFive };

class Board {
public:
    Board();
    explicit Board(const std::string& fen);
    std::string fen() const;
    bool white() const { return state_.white; }
    char piece(int sq) const { return state_.cells[sq]; }
    bool inCheck() const;
    bool isCapture(Move move) const {
        return piece(move.to) != '.' || enPassant(move.from, move.to);
    }

    // Prefiltro per mosse legali senza cattura ne' promozione. Le partenze
    // che liberano un raggio e gli arrocchi richiedono la prova sul figlio.
    struct QuietChecks {
        std::uint64_t discovered = 0;
        std::array<std::uint64_t, 'r' - 'a' + 1> targets{};

        bool possible(char moving, Move m) const {
            return ((discovered >> m.from) | (targets[position::kind(moving) - 'a'] >> m.to)) & 1;
        }
    };
    QuietChecks quietChecks() const;
    bool hasKingEscape();

    std::vector<Move> legal();
    bool play(const std::string& uci);  // Convalida prima di modificare la posizione.
    void make(Move move);              // Richiede una mossa restituita da legal().
    void undo();

    std::uint64_t key() const { return state_.history.key; }
    std::uint64_t historyKey() const { return state_.history.searchKey(halfmove()); }
    int halfmove() const { return state_.halfmove; }
    int repetitions() const;
    bool claimable() const { return halfmove() >= 100 || repetitions() >= 3; }
    // Chiamare prima di claimable(). Le patte reclamabili non chiudono la partita.
    // Passare la lista completa, prima di filtrare le mosse di quiescenza.
    Result result(const std::vector<Move>& moves) const;
    Result result(bool hasLegalMoves) const;

private:
    struct State {
        std::array<char, 64> cells{};
        std::array<int, 2> king{-1, -1};  // nero, bianco
        bool white = true;
        int rights = 0;
        int ep = -1;
        int halfmove = 0;
        std::uint64_t fullmove = 1;
        position::History history;
    };

    State state_;
    std::vector<State> past_;
    void put(int sq, char p);
    void updateKeys(bool resetHistory);
    bool attacked(int sq, bool byWhite) const;
    bool safe(int from, int to);
    bool enPassant(int from, int to) const {
        return to == state_.ep && position::kind(piece(from)) == 'p';
    }
    bool hasLegalEp(int target);
    bool deadMaterial(int excluded = -1) const;
};

}  // namespace chess
