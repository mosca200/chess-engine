#include "search.hpp"

#include <algorithm>
#include <array>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {
using namespace chess;

struct Counters {
    std::uint64_t nodes = 0, qChecks = 0, wrongStandPat = 0, quietClaims = 0;
    int pairs = 0, ties = 0, retainedOverFirst = 0, positions = 0;
};

struct Variant {
    SearchMode mode;
    Search& engine;
    int comparisons = 0, ties = 0;
    std::uint64_t nodes = 0, qnodes = 0, hits = 0, probes = 0, researches = 0;

    std::string label() const {
        return std::string(mode == SearchMode::AlphaBeta ? "metodo=AlphaBeta" : "metodo=PVS")
             + (engine.bytes() ? " tt=1" : " tt=0");
    }

    // Un solo rapporto finale per radice. I rapporti intermedi sono cumulativi.
    void add(const Report& r) {
        nodes += r.nodes;
        qnodes += r.qnodes;
        hits += r.hits;
        probes += r.probes;
        researches += r.researches;
    }
};

struct Answer {
    int score = 0;
    std::vector<Move> optimal;
    Move best;
};

// Regola iniziale della radice, indipendente dall'ordinamento del motore.
// La centralita' e' il doppio della distanza dai bordi piu' vicini sui due assi.
int initialPriority(const Board& b, Move m) {
    auto material = [](char p) {
        switch (p) {
            case 'P': case 'p': return 100;
            case 'N': case 'n': return 320;
            case 'B': case 'b': return 330;
            case 'R': case 'r': return 500;
            case 'Q': case 'q': return 900;
            default: return 0;
        }
    };
    auto center = [](int sq) {
        constexpr int axis[] = {0, 2, 4, 6, 6, 4, 2, 0};
        return axis[sq / 8] + axis[sq % 8];
    };
    int priority = center(m.to) - center(m.from);
    if (m.promotion) priority += 20000 + material(m.promotion);
    if (b.isCapture(m)) {
        const char victim = b.piece(m.to) == '.' ? 'p' : b.piece(m.to);
        priority += 1000 + 16 * material(victim) - material(b.piece(m.from));
    }
    return priority;
}

Move firstOptimal(const Board& b, const std::vector<Move>& optimal) {
    // Gli ottimi sono ancora in ordine di generazione. max_element prende il
    // primo a pari priorita', come un ordinamento stabile della radice.
    return *std::max_element(optimal.begin(), optimal.end(), [&](Move a, Move c) {
        return initialPriority(b, a) < initialPriority(b, c);
    });
}

// Valori sempre dal punto di vista del Bianco. Il Nero minimizza.
// Il controllo visita tutti i figli ammessi dalle regole di foglia. Nessuna
// finestra, tabella o euristica di ordinamento della ricerca sotto esame.
int minimax(Board& b, int depth, int ply, Counters& count, Answer* root = nullptr) {
    if (ply >= MaxPly) throw std::runtime_error("Oracolo oltre MaxPly");
    if (++count.nodes > 2'000'000) throw std::runtime_error("Oracolo oltre il budget di collaudo");
    const int sign = b.white() ? 1 : -1;
    const auto legal = b.legal();
    const Result end = b.result(legal);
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

void compare(const std::string& name, Board b, std::array<Variant, 4>& variants, Counters& count) {
    check(b.result(b.legal()) == Result::Ongoing, "Radice terminale " + name);
    ++count.positions;
    // L'albero esaustivo di apertura con tutti gli scambi e le evasioni
    // cresce rapidamente. Limitiamo la profondita' nominale, mai le foglie.
    const int depth = name == "iniziale" ? 2 : name == "dopo-e4" ? 1 : 3;
    std::vector<Answer> expected(depth + 1);
    for (int d = 1; d <= depth; ++d) {
        const auto start = count.nodes;
        std::cout << "Oracolo caso=" << name << " d=" << d << std::flush;
        minimax(b, d, 0, count, &expected[d]);
        auto& ref = expected[d];
        check(!ref.optimal.empty(), name + " senza ottimi");
        const Move first = firstOptimal(b, ref.optimal);
        const Move previous = expected[d - 1].best;
        const auto end = ref.optimal.end();
        ref.best = std::find(ref.optimal.begin(), end, previous) != end ? previous : first;
        ++count.pairs;
        if (ref.optimal.size() > 1) ++count.ties;
        if (ref.best != first) ++count.retainedOverFirst;
        std::cout << " nodi=" << count.nodes - start << " mossa=" << ref.best.uci()
                  << " punteggio=" << ref.score << " ottimi=" << ref.optimal.size()
                  << " primaOttima=" << first.uci() << " precedenza=" << (ref.best != first) << std::endl;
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
    if (name == "spareggio") {
        check(expected[1].best.uci() == "b3c4" && expected[1].optimal.size() == 1 &&
              expected[2].optimal.size() == 2 && firstOptimal(b, expected[2].optimal).uci() == "a1f6" &&
              expected[2].best == expected[1].best && expected[3].best.uci() == "a1f6" &&
              expected[3].optimal.size() == 1, "Spareggio non discriminante");
    }

    const std::atomic_bool stop{false};
    for (auto& variant : variants) {
        const std::string mode = "caso=" + name + " " + variant.label();
        Limits limits;
        limits.depth = depth;
        limits.mode = variant.mode;
        int completed = 0;
        auto validate = [&](const Report& r) {
            const int d = ++completed;
            check(d <= depth && r.depth == d && !r.plyLimit, mode + " iterazione incompleta");
            const auto& ref = expected[d];
            if (ref.score != r.score || ref.best != r.best) {
                throw std::runtime_error(mode + " d=" + std::to_string(d) + " FEN=" + b.fen() +
                    " atteso=" + std::to_string(ref.score) + " " + ref.best.uci() + " ottenuto=" +
                    std::to_string(r.score) + " " + r.best.uci());
            }
            check(variant.engine.bytes() || !r.hits, mode + " accesso inatteso alla TT");
            check(variant.mode == SearchMode::PVS || !r.probes, mode + " sondaggio inatteso");
            check(r.researches <= r.probes && r.qnodes <= r.nodes && r.hits <= r.nodes,
                  mode + " contatori incoerenti");
            ++variant.comparisons;
            if (ref.optimal.size() > 1) ++variant.ties;
            std::cout << "Cumulativo " << mode << " d=" << d << " mossa=" << r.best.uci()
                      << " punteggio=" << r.score << " nodi=" << r.nodes << " qnodes=" << r.qnodes
                      << " hits=" << r.hits << " probes=" << r.probes << " researches=" << r.researches << '\n';
        };
        const auto result = variant.engine.run(b, limits, stop, validate);
        check(completed == depth && result.depth == depth && result.score == expected[depth].score &&
              result.best == expected[depth].best, mode + " esito finale incoerente");
        variant.add(result);
    }
}

void runTests() {
    Search tt, plain(0);
    Counters count;
    std::array<Variant, 4> variants{{
        {SearchMode::AlphaBeta, plain}, {SearchMode::AlphaBeta, tt},
        {SearchMode::PVS, plain}, {SearchMode::PVS, tt}
    }};
    auto test = [&](const std::string& name, Board b) { compare(name, b, variants, count); };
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
    check(count.qChecks && count.wrongStandPat && count.quietClaims,
          "Copertura insufficiente di evasioni e reclami");
    check(count.positions == 18 && count.pairs == 51 && count.ties == 14, "Campione minimax cambiato");
    std::cout << "Campione originale coppie=" << count.pairs << " parita=" << count.ties
              << " confronti=" << variants.size() * count.pairs << " differenze=0\n";
    test("spareggio", Board("8/7k/8/8/8/1K6/8/Q7 w - - 0 1"));
    int comparisons = 0;
    for (const auto& v : variants) {
        check(v.comparisons == count.pairs && v.ties == count.ties, v.label() + " copertura incompleta");
        if (v.mode == SearchMode::PVS)
            check(v.probes && v.researches, v.label() + " mancano sondaggi o seconde ricerche");
        comparisons += v.comparisons;
        std::cout << "Totale " << v.label() << " confronti=" << v.comparisons << " parita=" << v.ties
                  << " nodi=" << v.nodes << " qnodes=" << v.qnodes << " hits=" << v.hits
                  << " probes=" << v.probes << " researches=" << v.researches << '\n';
    }
    std::cout << "Minimax radici=" << count.positions << " profondita=1,2,3 coppie=" << count.pairs
              << " confronti=" << comparisons << " differenze=0 parita=" << count.ties
              << " precedenze=" << count.retainedOverFirst << " nodiMinimax=" << count.nodes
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
