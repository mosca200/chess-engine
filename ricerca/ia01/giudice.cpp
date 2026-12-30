// IA-01. Giudice esaustivo offline, senza dati o codice del verificatore rapido.
#include "board.hpp"

#include <algorithm>
#include <chrono>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {
using chess::Board;
using chess::Move;
using chess::Result;
using namespace chess::position;
using Clock = std::chrono::steady_clock;

constexpr int perRoot = 2'000'000;
constexpr int inAll = 100'000'000;

void require(bool ok, const char* message) {
    if (!ok) throw std::runtime_error(message);
}

// Una posizione per la radice e una per ciascun make, anche se subito scartato.
struct Budget {
    int limit, nodes = 0;
    bool stopped = false;

    bool enter() {
        if (nodes == limit) {
            stopped = true;
            return false;
        }
        ++nodes;
        return true;
    }
};

enum class Mate { Yes, No, Unknown };

// Sovrainsieme degli scacchi, senza simulazioni. Su ogni raggio dal re
// avversario contano le destinazioni fino al primo ostacolo (incluso) e
// l'eventuale partenza che scopre il secondo pezzo. Un pezzo lineare non
// puo' partire dal primo ostacolo per dare scacco piu' lontano sullo
// stesso raggio, perche' darebbe gia' scacco prima della mossa.
struct Checks {
    int king = 0;
    std::uint64_t straight = 0, diagonal = 0, reveals = 0;

    static std::uint64_t bit(int sq) { return std::uint64_t{1} << sq; }

    explicit Checks(const Board& b) {
        while (b.piece(king) != colored('k', !b.white())) ++king;
        for (int dx = -1; dx <= 1; ++dx) {
            for (int dy = -1; dy <= 1; ++dy) {
                if (!dx && !dy) continue;
                const bool diag = dx && dy;
                int first = -1;
                for (int x = file(king) + dx, y = rank(king) + dy;
                     0 <= x && x < 8 && 0 <= y && y < 8; x += dx, y += dy) {
                    const int sq = x + 8 * y;
                    const char p = b.piece(sq);
                    if (first < 0) {
                        (diag ? diagonal : straight) |= bit(sq);
                        if (p != '.') first = sq;
                    } else if (p != '.') {
                        if (mine(p, b.white()) && (kind(p) == 'q' || kind(p) == (diag ? 'b' : 'r')))
                            reveals |= bit(first);
                        break;
                    }
                }
            }
        }
    }

    bool possible(const Board& b, Move m) const {
        if (m.promotion || (reveals & bit(m.from))) return true;
        const int dx = std::abs(file(m.to) - file(king));
        const int dy = rank(king) - rank(m.to);
        switch (kind(b.piece(m.from))) {
            case 'p': return (dx == 1 && dy == (b.white() ? 1 : -1))
                             || (b.isCapture(m) && b.piece(m.to) == '.'); // en passant
            case 'k': return std::abs(m.to - m.from) == 2; // arrocco
            case 'n': return dx * std::abs(dy) == 2;
            case 'b': return diagonal & bit(m.to);
            case 'r': return straight & bit(m.to);
            case 'q': return (straight | diagonal) & bit(m.to);
            default: throw std::logic_error("Pezzo sconosciuto");
        }
    }
};

struct Candidate {
    Move move;
    int score;
    bool mustCheck;
};

std::vector<Candidate> ordered(const Board& b, const std::vector<Move>& moves,
                               bool onlyForcing, Move hint) {
    Checks checks(b);
    std::vector<Candidate> result;
    result.reserve(moves.size());
    for (Move m : moves) {
        const bool capture = b.isCapture(m);
        const bool possible = checks.possible(b, m);
        const bool mustCheck = onlyForcing && !capture && !m.promotion;
        if (mustCheck && !possible) continue;
        const int value = 16 * (m == hint) + 8 * possible + 4 * bool(m.promotion)
                        + 2 * capture + (kind(b.piece(m.from)) == 'k');
        result.push_back({m, value, mustCheck});
    }
    std::stable_sort(result.begin(), result.end(),
                     [](Candidate a, Candidate b) { return a.score > b.score; });
    return result;
}

// La posizione corrente e' gia' addebitata. La mossa decisiva del fratello
// precedente e' solo un suggerimento se di nuovo legale. Nessuna cache di esiti.
Mate visit(Board& b, Budget& budget, bool attack, int left, bool forcing, Move& witness) {
    const Move hint = witness;
    witness = {};
    auto moves = b.legal();
    const Result end = b.result(moves);
    if (end == Result::Mate) return attack ? Mate::No : Mate::Yes;
    // Come al banco si reclama appena possibile, anche dopo la mossa con
    // cui il difensore puo' annunciare la terza occorrenza o le 50 mosse.
    if (end != Result::Ongoing || b.claimable()) return Mate::No;

    // All'ultima mossa solo uno scacco puo' essere matto. Nessuna
    // esclusione delle tranquille ai due turni precedenti in ricerca piena.
    if (attack && left == 1) {
        Checks checks(b);
        const auto it = std::find(moves.begin(), moves.end(), hint);
        if (it != moves.end()) std::rotate(moves.begin(), it, it + 1);
        for (Move m : moves) {
            if (!checks.possible(b, m)) continue;
            if (!budget.enter()) return Mate::Unknown;
            b.make(m);
            const bool mate = b.inCheck() && b.legal().empty();
            b.undo();
            if (mate) {
                witness = m;
                return Mate::Yes;
            }
        }
        return Mate::No;
    }

    Move next;
    for (const auto& c : ordered(b, moves, attack && forcing, hint)) {
        if (!budget.enter()) return Mate::Unknown;
        b.make(c.move);
        if (c.mustCheck && !b.inCheck()) {
            b.undo();
            continue;
        }
        const Mate child = visit(b, budget, !attack, left - int(attack), forcing, next);
        b.undo();
        if (child == Mate::Unknown) return child;
        if (child == (attack ? Mate::Yes : Mate::No)) {
            witness = c.move;
            return child;
        }
    }
    return attack ? Mate::No : Mate::Yes;
}

struct Verdict {
    Mate allLose = Mate::Unknown;
    Mate forcing = Mate::Unknown;
    Move defense;
    int forcingNodes = 0;
};

Verdict judge(Board& b, Move a, bool provenForcing, Budget& budget) {
    Verdict v;
    if (provenForcing) v.forcing = Mate::Yes;
    if (!budget.enter()) return v;
    Move hint;
    auto after = [&](Move m, bool forcing) {
        if (!budget.enter()) return Mate::Unknown;
        b.make(m);
        const Mate value = visit(b, budget, true, 3, forcing, hint);
        b.undo();
        return value;
    };
    v.allLose = Mate::Yes;
    for (const auto& c : ordered(b, b.legal(), false, {})) {
        if (c.move == a) continue;
        const Mate value = after(c.move, false);
        if (value != Mate::Yes) {
            v.allLose = value;
            if (value == Mate::No) v.defense = c.move;
            break;
        }
    }
    if (!provenForcing) {
        const int before = budget.nodes;
        hint = {};
        v.forcing = after(a, true);
        v.forcingNodes = budget.nodes - before;
    }
    return v;
}

Move select(const std::vector<Move>& moves, const std::string& uci) {
    for (Move m : moves)
        if (m.uci() == uci) return m;
    throw std::runtime_error("Mossa illegale");
}

std::vector<Move> active(Board& b) {
    auto moves = b.legal();
    require(b.result(moves) == Result::Ongoing && !b.claimable(), "Storia gia' conclusa");
    return moves;
}

void run() {
    int total = 0;
    std::pair<int, int> previous{};
    for (std::string line; std::getline(std::cin, line);) {
        std::istringstream input(line);
        int id, ply;
        std::string uci, mode;
        require(bool(input >> id >> ply >> uci >> mode) && id > 0 && ply > 0
                && (mode == "F" || mode == "P"), "Richiesta non valida");
        require(previous < std::pair{id, ply}, "Ordine ID e semimossa non crescente");
        previous = {id, ply};
        Board b;
        int n = 1;
        for (std::string move; input >> move; ++n) b.make(select(active(b), move));
        require(n == ply, "Lunghezza storia incoerente");
        const auto legal = active(b);
        require(legal.size() >= 2, "Nessuna alternativa");
        const Move a = select(legal, uci);

        Budget budget{std::min(perRoot, inAll - total)};
        const auto start = Clock::now();
        const auto v = judge(b, a, mode == "F", budget);
        const auto elapsed = std::chrono::duration_cast<std::chrono::nanoseconds>(Clock::now() - start);
        total += budget.nodes;
        std::cout << "{\"id\":" << id << ",\"ply\":" << ply << ",\"a\":\"" << uci
                  << "\",\"esito\":\"" << (v.allLose == Mate::Yes ? "tutte perdono entro tre"
                                              : v.allLose == Mate::No ? "difesa" : "ignoto")
                  << "\",\"difesa\":" << (v.allLose == Mate::No ? "\"" + v.defense.uci() + "\"" : "null")
                  << ",\"forzanti\":\"" << (v.forcing == Mate::Yes ? "matto"
                                               : v.forcing == Mate::No ? "escluso" : "ignoto")
                  << "\",\"nodi\":" << budget.nodes << ",\"nodiForzanti\":" << v.forcingNodes
                  << ",\"totale\":" << total << ",\"ns\":" << elapsed.count()
                  << ",\"esaurito\":" << (budget.stopped ? "true" : "false") << "}\n";
    }
    require(std::cin.eof() && bool(std::cout.flush()), "Errore I/O del giudice");
}

// Oracolo sintetico ridotto, senza filtri geometrici o ordinamento.
bool reference(Board& b, bool attack, int left, bool forcing) {
    auto moves = b.legal();
    const auto end = b.result(moves);
    if (end == Result::Mate) return !attack;
    if (end != Result::Ongoing || b.claimable() || left == 0) return false;
    for (Move m : moves) {
        const bool quiet = attack && forcing && !b.isCapture(m) && !m.promotion;
        b.make(m);
        const bool win = (!quiet || b.inCheck()) && reference(b, !attack, left - int(attack), forcing);
        b.undo();
        if (win == attack) return win;
    }
    return !attack;
}

void testChecks(Board& b, int depth) {
    const Checks checks(b);
    for (Move m : b.legal()) {
        const bool possible = checks.possible(b, m);
        b.make(m);
        require(possible || !b.inCheck(), "Scacco omesso");
        if (depth > 1) testChecks(b, depth - 1);
        b.undo();
    }
}

Mate evaluate(Board& b, bool attack, int left, bool forcing) {
    Budget budget{perRoot};
    require(budget.enter(), "Budget inatteso");
    Move hint;
    auto value = visit(b, budget, attack, left, forcing, hint);
    require(!budget.stopped && value != Mate::Unknown, "Prova sintetica incompleta");
    return value;
}

void test() {
    Board initial;
    testChecks(initial, 3);
    for (auto fen : {"8/8/8/R3Pp1k/8/8/8/K7 w - f6 0 2",    // scoperta en passant
                     "5k2/8/8/8/8/8/8/4K2R w K - 0 1",       // scacco con arrocco
                     "8/8/8/3k4/1P6/8/2K5/8 w - - 0 1",
                     "4k3/8/8/8/8/8/2p5/K7 b - - 0 1",       // promozioni
                     "4k3/8/8/8/8/4N3/8/K3R3 w - - 0 1"}) { // scacco di scoperta
        Board b(fen);
        testChecks(b, 3);
        for (bool forcing : {false, true}) {
            const auto v = evaluate(b, true, 2, forcing);
            require((v == Mate::Yes) == reference(b, true, 2, forcing), "Confronto esaustivo");
        }
    }

    Board immediate("7k/8/5KQ1/8/8/8/8/8 w - - 99 1");
    require(evaluate(immediate, true, 1, true) == Mate::Yes, "Matto alla centesima");
    require(immediate.play("g6g7") && immediate.claimable()
            && evaluate(immediate, false, 1, true) == Mate::Yes, "Precedenza del matto");
    Board stalemate("7k/8/5KQ1/8/8/8/8/8 b - - 0 1");
    require(evaluate(stalemate, false, 1, true) == Mate::No, "Stallo");
    Board claim("7k/8/5KQ1/8/8/8/8/8 w - - 100 1");
    require(evaluate(claim, true, 1, false) == Mate::No, "Reclamo prima del matto");
    Board repeated;
    for (auto uci : {"g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1"})
        require(repeated.play(uci), "Preparazione triplice");
    require(!repeated.claimable() && repeated.play("f6g8") && repeated.claimable()
            && evaluate(repeated, true, 3, false) == Mate::No, "Reclamo con mossa annunciata");

    Board quiet("7k/8/5K2/8/8/8/8/3Q4 w - - 0 1");
    require(evaluate(quiet, true, 2, false) == Mate::Yes
            && evaluate(quiet, true, 2, true) == Mate::No, "Matto con preparazione");

    Board root("7k/8/5K2/8/8/8/8/3Q4 b - - 0 1");
    const auto a = select(root.legal(), "h8g8");
    const auto key = root.historyKey();
    Budget empty{0}, shortRun{1}, shared{2};
    require(judge(root, a, false, empty).allLose == Mate::Unknown && !empty.nodes && empty.stopped,
            "Budget globale");
    require(judge(root, a, true, shortRun).forcing == Mate::Yes && shortRun.nodes == 1,
            "Prova forzanti gia' disponibile");
    const auto incomplete = judge(root, a, false, shared);
    require(incomplete.forcing == Mate::Unknown && shared.nodes == 2 && shared.stopped
            && root.historyKey() == key, "Interruzione sicura");
    Budget ample{perRoot};
    require(judge(root, a, true, ample).allLose == Mate::Yes && !ample.stopped,
            "Tutte le alternative perdono");

    // Il solo h8h7 consente matto prima del reclamo, ma non per sole forzanti.
    Board choice("7k/8/4K3/8/8/8/8/2Q5 b - - 95 1");
    const auto loss = select(choice.legal(), "h8h7");
    choice.make(loss);
    require(evaluate(choice, true, 3, false) == Mate::Yes, "Minaccia sintetica");
    choice.undo();
    Budget full{perRoot};
    const auto v = judge(choice, loss, false, full);
    require(v.allLose == Mate::No && v.defense.uci() == "h8g8" && v.forcing == Mate::No
            && v.forcingNodes > 0 && !full.stopped, "Difesa e necessita' della tranquilla");
    Budget last{full.nodes}, missing{full.nodes - 1};
    require(judge(choice, loss, false, last).forcing == Mate::No && !last.stopped,
            "Prova sull'ultimo nodo disponibile");
    const auto partial = judge(choice, loss, false, missing);
    require(partial.allLose == Mate::No && partial.forcing == Mate::Unknown && missing.stopped
            && missing.nodes == full.nodes - 1 && partial.forcingNodes == v.forcingNodes - 1,
            "Budget condiviso esaurito dopo la difesa");
    std::cout << "OK giudice IA-01\n";
}
} // namespace

int main(int argc, char** argv) {
    try {
        if (argc == 2 && std::string(argv[1]) == "--test") test();
        else {
            require(argc == 1, "Uso: giudice [--test]");
            run();
        }
    } catch (const std::exception& e) {
        std::cerr << "Giudice IA-01: " << e.what() << '\n';
        return 1;
    }
}
