#include "engine/order.hpp"

#include <algorithm>
#include <cstdint>
#include <iostream>
#include <random>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

namespace {
using chess::Board;
using chess::Move;
using chess::detail::priority;
using Moves = std::vector<Move>;

constexpr std::uint32_t Seed = 51001;
constexpr std::size_t Positions = 1536;

void check(bool condition, const char* message) {
    if (!condition) throw std::runtime_error(message);
}

// Comparatore di a2f1619. Il riferimento conserva la precedenza nella
// specifica lista in ingresso, anche se filtrata o permutata.
Moves oracle(const Board& board, Moves moves, Move hint) {
    std::stable_sort(moves.begin(), moves.end(), [&](Move a, Move b) {
        return priority(board, a, hint) > priority(board, b, hint);
    });
    return moves;
}

void same(const Moves& actual, const Moves& expected) {
    if (actual != expected) throw std::runtime_error("Sequenza di mosse diversa");
}

struct Trial {
    std::mt19937 rng{Seed};
    std::size_t lists = 0, elements = 0;

    void compare(const Board& board, Moves moves, Move hint = {}) {
        const auto fen = board.fen();
        const auto key = board.key(), history = board.historyKey();
        const auto repetitions = board.repetitions();
        const auto expected = oracle(board, moves, hint);
        chess::detail::order(board, moves, hint);
        check(board.fen() == fen && board.key() == key && board.historyKey() == history &&
              board.repetitions() == repetitions, "Posizione o storia cambiata");
        same(moves, expected);
        ++lists;
        elements += moves.size();
    }

    void variants(Board& board, const Moves& legal) {
        compare(board, legal);
        if (legal.empty()) return;
        const Move hint = legal[rng() % legal.size()];
        compare(board, legal, hint);
        auto shuffled = legal;
        for (auto i = shuffled.size(); i > 1; --i) std::swap(shuffled[i - 1], shuffled[rng() % i]);
        compare(board, shuffled);
        compare(board, shuffled, hint);
        std::erase(shuffled, hint);
        compare(board, shuffled, hint);  // Suggerimento legale fuori lista.
        std::erase_if(shuffled, [&](Move m) { return !m.promotion && !board.isCapture(m); });
        compare(board, shuffled);
        check(board.legal() == legal, "Generazione cambiata dopo l'ordinamento");
    }

    void special(const char* fen, const std::vector<std::string>& required) {
        Board board(fen);
        const auto legal = board.legal();
        variants(board, legal);
        for (const auto& uci : required) {
            const auto it = std::find_if(legal.begin(), legal.end(), [&](Move m) { return m.uci() == uci; });
            check(it != legal.end(), "Mossa speciale assente nella prova");
            compare(board, legal, *it);
        }
    }

    void sizesAndTies() {
        Board board;
        const auto legal = board.legal();
        compare(board, {});
        compare(board, {legal.front()}, legal.front());
        compare(board, {legal.front()}, legal.back());
        const auto sorted = oracle(board, legal, {});
        auto altered = sorted;
        const auto tie = std::adjacent_find(altered.begin(), altered.end(), [&](Move a, Move b) {
            return a != b && priority(board, a, {}) == priority(board, b, {});
        });
        check(tie != altered.end(), "Nessun pareggio da scambiare");
        std::iter_swap(tie, tie + 1);
        bool detected = false;
        try {
            same(altered, sorted);
        } catch (const std::runtime_error&) {
            detected = true;
        }
        check(detected, "Scambio fra mosse a pari merito non rilevato");
        compare(board, altered);

        // Liste artificiali con ripetizioni, compresi suggerimenti multipli.
        for (std::size_t n : {2, 3, 47, 48, 63, 64, 65, 127, 128, 255, 256, 257, 1025, 65537}) {
            Moves many;
            many.reserve(n);
            for (std::size_t i = 0; i < n; ++i) many.push_back(legal[i % legal.size()]);
            compare(board, many);
            compare(board, many, many.back());
        }
    }

    void generated() {
        std::unordered_set<std::uint64_t> seen;
        Board board;
        unsigned ply = 0;
        std::size_t white = 0;
        while (seen.size() < Positions) {
            const auto legal = board.legal();
            if (ply == 96 || board.result(legal) != chess::Result::Ongoing) {
                board = Board{};
                ply = 0;
                continue;
            }
            if (ply && seen.insert(board.key()).second) {
                variants(board, legal);
                white += board.white();
            }
            board.make(legal[rng() % legal.size()]);
            ++ply;
        }
        check(white && white < Positions, "Manca un colore al tratto");
        std::cout << "Seme " << Seed << ", posizioni generate distinte " << seen.size()
                  << ", bianco " << white << ", nero " << seen.size() - white << '\n';
    }
};
}  // namespace

int main() {
    try {
        Trial trial;
        trial.sizesAndTies();
        trial.special("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1", {});
        trial.special("7k/7R/6K1/8/8/8/8/8 b - - 0 1", {"h8g8"});
        trial.special("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", {"e1g1", "e1c1"});
        trial.special("r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1", {"e8g8", "e8c8"});
        trial.special("k3r3/8/8/2PpP3/8/8/8/4K3 w - d6 0 2", {"c5d6"});
        trial.special("1r5k/P7/8/8/8/8/8/7K w - - 0 1",
                      {"a7a8q", "a7a8r", "a7a8b", "a7a8n", "a7b8q", "a7b8r", "a7b8b", "a7b8n"});
        trial.generated();
        std::cout << "OK ordine stabile, liste " << trial.lists << ", mosse " << trial.elements
                  << ", posizioni invariate, scambio a pari merito rilevato\n";
    } catch (const std::exception& e) {
        std::cerr << "ERRORE ordine " << e.what() << '\n';
        return 1;
    }
}
