#include "search.hpp"

#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {
using namespace chess;

struct Counters {
    std::uint64_t nodes = 0, qChecks = 0, wrongStandPat = 0, quietClaims = 0;
    std::uint64_t searched = 0, plain = 0, hits = 0;
    int comparisons = 0, ties = 0, positions = 0;
};

struct Answer {
    int score = 0;
    std::vector<Move> optimal;
};

// Valori sempre dal punto di vista del Bianco. Il Nero minimizza.
// Il controllo visita tutti i figli ammessi dalle regole di foglia. Nessuna
// finestra, tabella o euristica di ordinamento della ricerca sotto esame.
int minimax(Board& b, int depth, int ply, Counters& count, Answer* root = nullptr) {
    if (ply >= MaxPly) throw std::runtime_error("Oracolo oltre MaxPly");
    if (++count.nodes > 2'000'000) throw std::runtime_error("Oracolo oltre il budget di collaudo");
    const int sign = b.white() ? 1 : -1;
    const auto legal = b.legal();
    const Result end = b.result(!legal.empty());
    if (end != Result::Ongoing) return end == Result::Mate ? sign * (ply - Mate) : 0;

    const auto better = [white = b.white()](int a, int c) {
        return white ? std::max(a, c) : std::min(a, c);
    };
    const bool claim = b.claimable();
    const bool inCheck = b.inCheck();
    // Alla radice controlla anche la scelta effettiva in caso di rinuncia.
    int best = claim && !root ? 0 : -sign * Infinity;
    if (depth == 0 && !inCheck) best = better(best, sign * evaluate(b));
    for (Move mv : legal) {
        const bool expand = depth > 0 || inCheck || b.isCapture(mv) || mv.promotion;
        b.make(mv);
        // Il giocatore puo' reclamare dichiarando questa mossa, anche se
        // tranquilla alla frontiera. Resta libero di giocare per vincere.
        const bool declared = b.claimable();
        int value = expand ? minimax(b, std::max(0, depth - 1), ply + 1, count) : -sign * Infinity;
        if (declared) value = better(value, 0);
        if (!expand && declared && !claim) ++count.quietClaims;
        b.undo();
        const int next = better(best, value);
        if (root) {
            if (next != best) root->optimal.clear();
            if (next == value) root->optimal.push_back(mv);
        }
        best = next;
    }
    if (depth == 0 && inCheck) {
        ++count.qChecks;
        // Solo diagnostica a posteriori, mai un'opzione di gioco.
        if (evaluate(b) > sign * best) ++count.wrongStandPat;
    }
    if (root) {
        if (claim) best = better(best, 0);
        root->score = sign * best;
    }
    return best;
}

void check(bool valid, const std::string& msg) {
    if (!valid) throw std::runtime_error(msg);
}

void compare(const std::string& name, Board b, Search& tt, Search& plain, Counters& count) {
    check(b.result(!b.legal().empty()) == Result::Ongoing, "Radice terminale " + name);
    ++count.positions;
    // L'albero esaustivo di apertura con tutti gli scambi e le evasioni
    // cresce rapidamente. Limitiamo la profondita' nominale, mai le foglie.
    const int depth = name == "iniziale" ? 2 : name == "dopo-e4" ? 1 : 3;
    std::vector<Answer> expected(depth + 1);
    for (int d = 1; d <= depth; ++d) {
        const auto start = count.nodes;
        std::cout << name << " d=" << d << std::flush;
        minimax(b, d, 0, count, &expected[d]);
        std::cout << " nodi=" << count.nodes - start << std::endl;
        check(!expected[d].optimal.empty(), name + " senza ottimi");
        if (expected[d].optimal.size() > 1) ++count.ties;
    }
    if (name == "infilata-bianco" || name == "infilata-nero") {
        const auto first = expected[1].optimal.front().uci();
        check(expected[1].optimal.size() == 1 && first == (b.white() ? "a1e1" : "a8e8")
              && expected[1].score > 0, "Infilata non dimostrata a d=1");
    }
    if (name == "triplice-annunciata")
        check(expected[1].score == 0 && expected[1].optimal.size() == 1
              && expected[1].optimal.front().uci() == "h7h8", "Reclamo annunciato non isolato");
    if (name == "matto-a-150")
        check(expected[1].score == Mate - 1, "Matto prevale su reclamo e 75 mosse");

    const std::atomic_bool stop{false};
    for (Search* engine : {&plain, &tt}) {
        const std::string mode = name + (engine == &tt ? " TT" : " senza-TT");
        Limits limits;
        limits.depth = depth;
        int completed = 0;
        auto validate = [&](const Report& r) {
            const int d = ++completed;
            check(d <= depth && r.depth == d && !r.plyLimit, mode + " iterazione incompleta");
            const auto& ref = expected[d];
            const bool optimal = std::find(ref.optimal.begin(), ref.optimal.end(), r.best) != ref.optimal.end();
            if (ref.score != r.score || !optimal) {
                std::string names;
                for (auto mv : ref.optimal) names += " " + mv.uci();
                throw std::runtime_error(mode + " d=" + std::to_string(d) + " FEN=" + b.fen() +
                    " atteso=" + std::to_string(ref.score) + names + " ottenuto=" +
                    std::to_string(r.score) + " " + r.best.uci());
            }
            ++count.comparisons;
        };
        const auto result = engine->run(b, limits, stop, validate);
        check(completed == depth && result.depth == depth && result.score == expected[depth].score &&
              std::find(expected[depth].optimal.begin(), expected[depth].optimal.end(), result.best)
                  != expected[depth].optimal.end(), mode + " esito finale incoerente");
        if (engine == &tt) {
            count.searched += result.nodes;
            count.hits += result.hits;
        } else {
            count.plain += result.nodes;
            check(result.hits == 0, mode + " accesso inatteso alla TT");
        }
    }
    std::cout << name << " " << (b.white() ? "w" : "b") << " d1-d" << depth;
    for (int d = 1; d <= depth; ++d)
        std::cout << " " << expected[d].score << "/" << expected[d].optimal.size();
    std::cout << " (punteggio/ottimi) OK con e senza TT\n";
}

void runTests() {
    Search tt, plain(0);
    Counters count;
    auto test = [&](const std::string& name, Board b) { compare(name, b, tt, plain, count); };
    test("iniziale", Board());
    Board opening;
    check(opening.play("e2e4"), "e2e4");
    test("dopo-e4", opening);
    test("infilata-bianco", Board("4q3/8/8/4k3/8/8/8/R6K w - - 0 1"));
    test("infilata-nero", Board("r6k/8/8/8/4K3/8/8/4Q3 b - - 0 1"));
    test("unica-evasione", Board("7k/7R/6K1/8/8/8/8/8 b - - 0 1"));
    test("sottopromozione", Board("8/k1P5/2K5/8/8/8/8/8 w - - 0 1"));
    test("en-passant", Board("k7/8/8/3pP3/4K3/8/8/8 w - d6 0 2"));
    test("inchiodatura", Board("k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 2"));
    test("arrocco-corto", Board("4k2r/6p1/8/8/8/8/1P6/R3K3 b Qk - 0 1"));
    test("ricattura", Board("7k/8/3p1b2/4p3/3P4/8/8/K3R3 w - - 0 1"));
    test("50-annunciata", Board("7k/8/8/8/8/8/8/R3K3 b - - 99 51"));
    test("50-attuale", Board("7k/8/8/8/8/8/8/R3K3 b - - 100 51"));
    test("reclamo-q", Board("7k/8/8/8/8/8/8/R3K3 w - - 98 50"));
    test("matto-a-150", Board("7k/8/5KQ1/8/8/8/8/8 w - - 149 76"));
    Board cycle("7k/8/8/8/8/8/8/R3K3 w - - 0 1");
    for (auto mv : {"a1b1", "h8h7", "b1a1", "h7h8", "a1b1", "h8h7", "b1a1"})
        check(cycle.play(mv), "Ciclo di ripetizione");
    test("triplice-annunciata", cycle);
    test("stesso-fen-senza-storia", Board(cycle.fen()));
    check(cycle.play("h7h8") && cycle.claimable(), "Terza ripetizione");
    test("triplice-rinunciabile", cycle);
    for (auto mv : {"a1b1", "h8h7", "b1a1", "h7h8", "a1b1", "h8h7", "b1a1"})
        check(cycle.play(mv), "Ciclo fino alla quinta ripetizione");
    test("verso-quintupla", cycle);
    check(count.qChecks && count.wrongStandPat && count.quietClaims && count.ties,
          "Copertura insufficiente di evasioni, reclami e parita'");
    std::cout << "Minimax radici=" << count.positions << " profondita=1,2,3 confronti=" << count.comparisons
              << " differenze=0 parita=" << count.ties << " nodiMinimax=" << count.nodes
              << " nodiAB=" << count.plain << " nodiABTT=" << count.searched << " hitsTT=" << count.hits
              << " scacchiQ=" << count.qChecks << " standPatErratiEvitati=" << count.wrongStandPat
              << " reclamiTranquilliQ=" << count.quietClaims << '\n';
}
}  // namespace

int main() {
    try {
        runTests();
        return 0;
    } catch (const std::exception& e) {
        std::cerr << "ERRORE minimax: " << e.what() << '\n';
        return 1;
    }
}
