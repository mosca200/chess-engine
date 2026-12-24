#include "engine/order.hpp"
#include "engine/table.hpp"

#include <iostream>
#include <stdexcept>

using namespace chess;
using namespace chess::detail;
static void check(bool valid, const char* message) {
    if (!valid) throw std::runtime_error(message);
}

int main() {
    Board pos;
    check(evaluate(pos) == 0 && value('P') == 100 && value('n') == 320 && value('B') == 330 &&
          value('r') == 500 && value('Q') == 900 && center(27) == 12 && center(0) == 0, "Pesi");
    auto moves = pos.legal();
    const auto first = fallback(pos, moves);
    check(first.uci() == "b1c3", "Riserva");
    order(pos, moves, {});
    const auto precedence = moves;
    check(first == moves.front() && moves[1].uci() == "g1f3", "Spareggio");
    const auto last = moves.back();
    order(pos, moves, last);
    check(last == moves.front() && std::equal(moves.begin() + 1, moves.end(), precedence.begin()),
          "Ordine stabile del suggerimento");
    moves = pos.legal();
    order(pos, moves, {0, 63});
    check(moves == precedence, "Suggerimento illegale");

    Table empty(0), table(40);
    table.beginSearch();
    const Window full{-Infinity, Infinity};
    check(empty.bytes() == 0 && !empty.probe(pos, 2, 1, full).slot && table.bytes() == 40, "Dimensioni");
    auto put = [&](const Board& board, Window w, int v) {
        table.store(table.probe(board, 2, 3, w), board, 2, 3, w, first, v);
    };
    put(pos, full, 0);
    check(table.probe(pos, 2, 3, full).score == 0, "Zero esatto");
    check(!table.probe(pos, 2, 0, full).score && !table.probe(pos, 3, 3, full).score &&
          table.probe(pos, 3, 3, full).hint == first, "Radice o profondita");
    Board repeated;
    for (auto m : {"g1f3", "g8f6", "f3g1", "f6g8"}) check(repeated.play(m), "Storia");
    const auto history = table.probe(repeated, 2, 3, full);
    check(repeated.key() == pos.key() && repeated.historyKey() != pos.historyKey() &&
          history.hint == first && !history.score, "Storia diversa");
    put(pos, {8, 9}, 9);
    check(table.probe(pos, 2, 3, {7, 9}).score == 9 && !table.probe(pos, 2, 3, {8, 10}).score,
          "Limite inferiore");
    put(pos, {-9, -8}, -9);
    check(table.probe(pos, 2, 3, {-9, -6}).score == -9 && !table.probe(pos, 2, 3, {-10, -8}).score,
          "Limite superiore");
    for (int sign : {-1, 1}) {
        put(pos, full, sign * (Mate - 5));
        check(table.probe(pos, 2, 7, full).score == sign * (Mate - 9), "Matto relativo");
    }
    check(repeated.play("a2a3"), "Collisione");
    put(repeated, full, 17);
    check(table.probe(pos, 2, 3, full).hint == Move{} && !table.probe(pos, 2, 3, full).score, "Sostituzione");
    table.beginSearch();
    check(!table.probe(repeated, 2, 3, full).score && table.probe(repeated, 2, 3, full).hint == Move{},
          "Generazione diversa");
    std::cout << "OK valutazione, ordine stabile e riserva, TT 40 byte, suggerimenti, storia, "
                 "profondita, limiti, distanze di matto, collisione, generazione\n";
}
