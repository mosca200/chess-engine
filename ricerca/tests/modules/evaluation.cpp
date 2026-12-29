#include "engine/evaluation.hpp"

#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>

namespace {
using chess::Board;

// Formula di 2ec9b4b, con centralita' e pesi indipendenti dal codice di produzione.
// Restituisce il totale del Bianco prima della saturazione.
int previous(const Board& b, int& material) {
    constexpr int axis[] = {0, 2, 4, 6, 6, 4, 2, 0};
    int balance = 0, kings = 0;
    material = 0;
    for (int sq = 0; sq < 64; ++sq) {
        const int center = axis[sq / 8] + axis[sq % 8];
        const char p = b.piece(sq);
        const int sign = p <= 'Z' ? 1 : -1;
        const int rank = sign == 1 ? sq / 8 : 7 - sq / 8;
        switch (p) {
            case 'P': case 'p': balance += sign * (100 + 7 * rank + center); break;
            case 'N': case 'n': material += 320; balance += sign * (320 + 4 * center); break;
            case 'B': case 'b': material += 330; balance += sign * (330 + 2 * center); break;
            case 'R': case 'r': material += 500; balance += sign * (rank == 6 ? 514 : 500); break;
            case 'Q': case 'q': material += 900; balance += sign * 900; break;
            case 'K': case 'k': kings += sign * center; break;
        }
    }
    return balance + kings * (material <= 1800 ? 4 : -2);
}

// Oracolo indipendente dalle maschere del motore. Cammina davanti a ogni re
// e si ferma al primo pedone amico valido di ciascuna colonna.
int directShield(const Board& b, int material) {
    if (material <= 1800) return 0;
    int difference = 0;
    for (int sq = 0; sq < 64; ++sq) {
        const char king = b.piece(sq);
        if (king != 'K' && king != 'k') continue;
        const bool white = king == 'K';
        const int rank = white ? sq / 8 + 1 : 8 - sq / 8;
        if (rank > 2) continue;
        const int first = std::clamp(sq % 8 - 1, 0, 5);
        for (int file = first; file < first + 3; ++file) {
            for (int r = rank + 1; r <= 3; ++r) {
                const int target = 8 * (white ? r - 1 : 8 - r) + file;
                if (b.piece(target) != (white ? 'P' : 'p')) continue;
                difference += (white ? 1 : -1) * (r == 2 ? 12 : 6);
                break;
            }
        }
    }
    return material >= 5000 ? difference : difference * (material - 1800) / 3200;
}

int checks = 0;
void verify(const Board& b, int bonusWhite, std::optional<int> expectedShield = std::nullopt) {
    const int sign = b.white() ? 1 : -1;
    int material;
    const int before = previous(b, material) * sign;
    const int shield = directShield(b, material);
    if (expectedShield && shield != *expectedShield)
        throw std::runtime_error(b.fen() + " scudo atteso=" + std::to_string(*expectedShield) +
            " oracolo=" + std::to_string(shield));
    const int expected = std::clamp(before + sign * (bonusWhite + shield), -28000, 28000);
    const int actual = chess::evaluate(b);
    if (actual != expected)
        throw std::runtime_error(b.fen() + " precedente=" + std::to_string(before) +
            " atteso=" + std::to_string(expected) + " ottenuto=" + std::to_string(actual));
    ++checks;
}

// Riflessione verticale con scambio dei colori. Prova entrambe le parti al tratto.
void both(const std::string& placement, int delta, int shield = 0) {
    std::string mirror, row;
    for (char c : placement + "/") {
        if (c == '/') {
            mirror = row + (mirror.empty() ? "" : "/" + mirror);
            row.clear();
        } else if (c >= 'a' && c <= 'z') row += char(c - 'a' + 'A');
        else if (c >= 'A' && c <= 'Z') row += char(c - 'A' + 'a');
        else row += c;
    }
    for (const char* turn : {" w - - 0 1", " b - - 0 1"}) {
        verify(Board(placement + turn), delta, shield);
        verify(Board(mirror + turn), -delta, -shield);
    }
}

void examples() {
    both("7k/8/8/8/8/8/P7/7K", 0);
    both("7k/8/8/8/8/P7/8/7K", 0);
    both("7k/8/8/8/P7/8/8/7K", 5);
    both("7k/8/8/P7/8/8/8/7K", 15);
    both("7k/8/P7/8/8/8/8/7K", 30);
    both("7k/P7/8/8/8/8/8/7K", 60);
    both("7k/8/3P4/8/3P4/8/8/7K", 30);  // solo d6
    both("7k/8/3P4/3P4/3P4/8/8/7K", 30);
    both("7k/3p4/3P4/8/3P4/8/8/7K", 0);
    both("7k/8/2p5/3P4/8/8/8/7K", 0);
    both("7k/8/3p4/3P4/8/8/8/7K", 0);
    both("7k/8/4p3/3P4/8/8/8/7K", 0);
    both("7k/8/8/3Pp3/8/8/8/7K", 15 - 5);   // pari
    both("7k/8/8/3P4/8/4p3/8/7K", 15 - 30);  // dietro
    both("7k/8/8/3P4/8/3p4/8/7K", 15 - 30);
    both("7k/8/3n4/3P4/8/8/8/7K", 15);       // cavallo davanti
    both("7k/8/4P3/3P4/8/8/8/7K", 45);
    both("7k/8/1p6/P7/8/8/8/7K", 0);
    both("k7/8/6p1/7P/8/8/8/K7", 0);
    both("7k/8/7p/P7/8/8/8/7K", 15);        // a e h non sono adiacenti
    both("k7/8/p7/7P/8/8/8/K7", 15);
}

void transition(const char* fen, const char* move, int before, int after,
                int shieldBefore = 0, int shieldAfter = 0) {
    Board b(fen);
    const auto key = b.key(), history = b.historyKey();
    verify(b, before, shieldBefore);
    if (!b.play(move)) throw std::runtime_error("Mossa illegale " + std::string(move));
    verify(b, after, shieldAfter);
    b.undo();
    if (b.fen() != fen || b.key() != key || b.historyKey() != history)
        throw std::runtime_error("Ripristino " + std::string(move));
    verify(b, before, shieldBefore);
}

void shieldExamples() {
    // Materiale 5100. Gli attesi espliciti separano passati e scudo.
    both("rnbq1rk1/8/8/8/8/6P1/5P1P/RNBQ1RK1", 0, 30);
    both("rnbq1rk1/8/8/8/8/5PPP/5PPP/RNBQ1RK1", 0, 36);  // doppiati
    both("rnbq1rk1/8/8/8/8/5PPP/5PKP/RNBQ1R2", 0, 18);  // solo davanti
    both("rnbq1rk1/8/8/8/8/6K1/5PPP/RNBQ1R2", 0, 0);   // re avanzato
    both("rnbq1rk1/8/8/8/8/5p2/8/RNBQ1RK1", -30, 0);   // pedone nemico
    both("k1rqbnr1/8/8/8/8/2P5/PP1P4/K1RQBNR1", 0, 30); // a, b, c
    both("1rnbqr1k/8/8/8/8/5P2/4P1PP/1RNBQR1K", 0, 30); // f, g, h

    // (12 - 6) * 900 / 3200 = 1. Scalando le parti separatamente si otterrebbe 2.
    both("6k1/8/5p2/8/8/8/5P2/QQQ3K1", 0, 1);
    both("6k1/8/8/8/8/8/5PPP/QQQQQRK1", 0, 36); // materiale 5000
    both("6k1/8/8/8/8/8/5PPP/QQ4K1", 0, 0);     // materiale 1800
    both("6k1/8/8/8/8/8/5PPP/6K1", 0, 0);       // finale di pedoni

    transition("rnbqk2r/8/8/8/8/8/5PPP/RNBQK2R w Kk - 0 1", "e1g1", 0, 0, 12, 36);
    transition("rnbqk2r/5ppp/8/8/8/8/8/RNBQK2R b Kk - 0 1", "e8g8", 0, 0, -12, -36);
}

// Oracolo lento: per ciascun pedone esamina le altre 63 case.
int direct(const Board& b) {
    constexpr int bonus[] = {0, 0, 0, 5, 15, 30, 60};
    int total = 0;
    for (int i = 8; i < 56; ++i) {
        const char p = b.piece(i);
        if (p != 'P' && p != 'p') continue;
        const int sign = p == 'P' ? 1 : -1;
        bool passed = true;
        for (int j = 0; j < 64; ++j) {
            if (sign * (j / 8 - i / 8) <= 0) continue;
            const char q = b.piece(j);
            if ((q == 'p' || q == 'P') && std::abs(j % 8 - i % 8) <= (p != q)) {
                passed = false;
                break;
            }
        }
        if (passed) total += sign * bonus[sign > 0 ? i / 8 : 7 - i / 8];
    }
    return total;
}

void tree(Board& b, int depth) {
    const int delta = direct(b);
    verify(b, delta);
    if (!depth) return;
    auto legal = b.legal();
    if (b.result(legal) != chess::Result::Ongoing) return;
    for (const auto m : legal) {
        b.make(m);
        tree(b, depth - 1);
        b.undo();
        verify(b, delta);
    }
}
}  // namespace

int main() {
    try {
        examples();
        transition("7k/P7/8/P7/8/8/8/7K w - - 0 1", "a7a8q", 60, 15);
        transition("7k/8/8/8/8/8/p7/7K b - - 0 1", "a2a1n", -60, 0);
        transition("k7/8/8/3pP3/4K3/8/8/8 w - d6 0 2", "e5d6", 15 - 5, 30);
        const int targeted = checks;
        shieldExamples();
        const int targetedShield = checks - targeted;
        for (Board b : {Board(), Board("7k/P7/8/P1p1p2p/2P1P2P/8/8/7K w - - 0 1"),
                        Board("8/p4p2/1pp5/6Pp/1PP1KPkP/P7/8/8 b - - 2 43")})
            tree(b, 3);
        std::cout << "OK pedoni passati, confronti mirati=" << targeted
                  << " scudo=" << targetedShield
                  << " differenziali con ripristini=" << checks - targeted - targetedShield << '\n';
    } catch (const std::exception& e) {
        std::cerr << "ERRORE valutazione " << e.what() << '\n';
        return 1;
    }
}
