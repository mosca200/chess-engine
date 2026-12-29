#include "search.hpp"
#include "defense.hpp"
#include "selection.hpp"

#include <algorithm>
#include <iostream>
#include <map>
#include <stdexcept>
#include <string>
#include <vector>

namespace {
using namespace chess;

void check(bool ok, const std::string& msg) {
    if (!ok) throw std::runtime_error(msg);
}

bool sameDecision(const Report& a, const Report& b) {
    return a.interval == b.interval && a.depth == b.depth && a.best == b.best &&
           a.openDecisions == b.openDecisions && a.terminal == b.terminal;
}

bool identical(const Report& a, const Report& b) {
    return sameDecision(a, b) && a.evaluations == b.evaluations &&
           a.nodes == b.nodes && a.qnodes == b.qnodes && a.hits == b.hits &&
           a.questions == b.questions && a.interruptedQuestions == b.interruptedQuestions &&
           a.probes == b.probes && a.researches == b.researches && a.interrupted == b.interrupted;
}

// Confronto indipendente dalla priorita', verificata separatamente per mossa.
bool sameQuestion(const Question& a, const Question& b) {
    return a.depth == b.depth && a.move == b.move && a.threshold == b.threshold &&
           a.kind == b.kind && a.nodes == b.nodes && a.value == b.value &&
           a.before == b.before && a.after == b.after;
}

void interruption(Search& search) {
    std::atomic_bool stop{false};
    Board pos;
    std::vector<Report> completed;
    auto reference = search.run(pos, Limits{.depth = 4}, stop,
                                [&](Report r) { completed.push_back(r); });
    check(reference.depth == 4 && completed.size() == 4 && reference.qnodes && reference.hits,
          "Profondita', quiescenza o uso della tabella");
    const auto legal = pos.legal();
    int checks = 0;
    for (std::size_t i = 0; i < completed.size(); ++i) {
        const auto& target = completed[i];
        for (auto budget : {target.nodes - 1, target.nodes, target.nodes + 1}) {
            auto r = search.run(pos, Limits{.nodes = budget}, stop);
            check(r.nodes == budget && !r.plyLimit, "Limite nodi");
            check(std::find(legal.begin(), legal.end(), r.best) != legal.end(), "Mossa illegale");
            if (i == 0 && budget < target.nodes)
                check(r.depth == 0 && r.interval == Interval{}, "Prima iterazione incompleta");
            else {
                const auto& expected = budget < target.nodes ? completed[i - 1] : target;
                check(sameDecision(r, expected) && r.interval.exact(),
                      "Iterazione interrotta ha alterato la decisione");
            }
            ++checks;
        }
    }
    stop = true;
    auto early = search.run(pos, Limits{}, stop);
    check(!early.nodes && !early.depth && std::find(legal.begin(), legal.end(), early.best) != legal.end(),
          "Riserva con stop preventivo");
    stop = false;
    auto again = search.run(pos, Limits{.depth = 4}, stop);
    check(identical(again, reference), "Riproducibilita' dopo interruzioni");
    auto noTT = Search(0).run(pos, Limits{.depth = 4}, stop);
    check(sameDecision(reference, noTT) && !noTT.hits,
          "Disaccordo con ricerca senza TT");
    std::cout << "Interruzioni=" << checks + 1 << " differenze=0, replica d4 identica\n";
    for (auto& r : completed)
        std::cout << "startpos d=" << r.depth << " best=" << r.best.uci() << " cp=" << r.interval.lower
                  << " nodes=" << r.nodes << " qnodes=" << r.qnodes << " tthits=" << r.hits
                  << " ms=" << r.ms << '\n';
    std::cout << "Senza TT d=4 best=" << noTT.best.uci() << " cp=" << noTT.interval.lower
              << " nodes=" << noTT.nodes << " ms=" << noTT.ms << '\n';
}

// Trova il primo budget che interrompe davvero ciascuna fase, dopo almeno
// una visita. Il test non si lega a un conteggio fisso del generatore.
void pvsCuts(Search& search, const Board& pos, int depth) {
    const std::atomic_bool stop{false};
    auto run = [&](std::uint64_t nodes) {
        return search.run(pos, Limits{.depth = depth, .nodes = nodes, .mode = SearchMode::PVS}, stop);
    };
    const auto previous = depth == 1 ? run(0) :
        search.run(pos, Limits{.depth = depth - 1, .mode = SearchMode::PVS}, stop);
    const auto full = run(Limits{}.nodes);
    check(full.depth == depth && previous.depth == depth - 1 && full.best != previous.best,
          "Serve un cambio di decisione per provare le interruzioni PVS");
    Board legal = pos;
    check(legal.play(previous.best.uci()), "Riserva o decisione precedente illegale");
    bool probe = false, research = false;
    for (auto budget = previous.nodes + 1; budget < full.nodes && !(probe && research); ++budget) {
        auto r = run(budget);
        check(r.nodes == budget && !r.plyLimit && sameDecision(r, previous),
              "Decisione PVS parziale pubblicata");
        if (r.interrupted == PvsStep::None) continue;
        const bool inProbe = r.interrupted == PvsStep::Probe;
        bool& found = inProbe ? probe : research;
        if (found) continue;
        found = true;
        check(r.probes > previous.probes && (inProbe || r.researches > previous.researches),
              "Fase PVS senza visita");
        check(identical(run(budget), r), "Interruzione PVS non riproducibile");
        std::cout << "Stop PVS tt=" << (search.bytes() != 0) << " d=" << depth
                  << " fase=" << (inProbe ? "sondaggio" : "seconda-ricerca")
                  << " budget=" << budget << " nodes=" << r.nodes << " probes=" << r.probes
                  << " researches=" << r.researches << " completata=" << r.depth
                  << " mantenuta=" << r.best.uci() << " a-fine-livello=" << full.best.uci() << '\n';
    }
    check(probe && research, "Interruzioni PVS mancanti a d=" + std::to_string(depth));
    check(identical(run(full.nodes), full), "Ricerca PVS non riproducibile dopo lo stop");
}

void thresholdCuts(Search& search, const Board& pos, int depth) {
    const std::string where = pos.fen() + " d=" + std::to_string(depth) +
                              (search.bytes() ? " TT " : " senza-TT ");
    std::atomic_bool stop{false};
    Limits limits{.depth = depth, .mode = SearchMode::Soglia};
    std::vector<Question> trace;
    const auto full = search.run(pos, limits, stop, {}, [&](const Question& q) { trace.push_back(q); });
    const auto previous = search.run(pos, Limits{.depth = depth - 1, .mode = SearchMode::Soglia}, stop);
    check(full.depth == depth && previous.depth == depth - 1 && full.best != previous.best &&
          full.questions == trace.size() && full.questions > previous.questions &&
          !full.interruptedQuestions && full.qnodes && full.evaluations &&
          full.openDecisions == previous.openDecisions + !full.interval.exact(), where + "riferimento");
    Board legal = pos;
    check(legal.play(previous.best.uci()) && (previous.depth || previous.interval == Interval{}),
          where + "riserva o decisione precedente");

    // La traccia osservabile deve essere un prefisso esatto della prova completa.
    // Lo stop nel callback delimita una domanda senza fissarne a priori il costo.
    auto run = [&](std::uint64_t nodes, std::size_t stopAfter = 0) {
        stop = false;
        std::size_t seen = 0;
        limits.nodes = nodes;
        const auto r = search.run(pos, limits, stop, {}, [&](const Question& q) {
            check(seen < trace.size(), where + "domanda in eccesso");
            const auto& ref = trace[seen++];
            check(sameQuestion(q, ref) && q.previousUpper == ref.previousUpper,
                  where + "traccia diversa alla domanda " + std::to_string(seen));
            if (seen == stopAfter) stop = true;
        });
        check(r.questions == seen && !r.plyLimit && !r.probes && !r.researches &&
              r.qnodes <= r.nodes && r.evaluations <= r.nodes && (search.bytes() || !r.hits) &&
              (stopAfter ? seen == stopAfter : r.nodes == nodes), where + "contatori");
        check(sameDecision(r, r.depth == depth ? full : previous), where + "decisione parziale");
        return r;
    };

    auto before = run(previous.nodes + 1);  // Sola radice del nuovo livello.
    check(!before.interruptedQuestions && before.questions == previous.questions &&
          sameDecision(before, previous), where + "prima della prima domanda");
    bool covered = false;
    for (std::size_t i = previous.questions; i + 1 < trace.size(); ++i) {
        const auto after = run(full.nodes, i + 1);
        check(after.nodes > before.nodes && !after.interruptedQuestions && sameDecision(after, previous),
              where + "stop tra due domande");
        if (after.nodes > before.nodes + 1) {
            const auto during = run(after.nodes - 1);
            check(during.interruptedQuestions == 1 && during.questions == i &&
                  sameDecision(during, previous), where + "stop durante la domanda");
            check(identical(run(before.nodes), before) && identical(run(during.nodes), during) &&
                  identical(run(after.nodes), after), where + "arresti non riproducibili");
            const auto& q = trace[i];
            std::cout << "Stop Soglia " << where << "mossa=" << q.move.uci() << " t=" << q.threshold
                      << " nodi-prima/durante/dopo=" << before.nodes << '/' << during.nodes << '/' << after.nodes
                      << " completate=" << before.questions << '/' << during.questions << '/' << after.questions
                      << " interrotte=0/1/0 mantenuta=" << during.best.uci() << " d=" << during.depth
                      << " [" << during.interval.lower << ',' << during.interval.upper << "]"
                      << " a-fine-livello=" << full.best.uci() << '\n';
            covered = true;
            break;
        }
        before = after;
    }
    check(covered, where + "nessuna domanda interrompibile");
    check(sameDecision(run(full.nodes - 1), previous) && identical(run(full.nodes), full) &&
          identical(run(full.nodes, trace.size()), full),
          where + "confine dell'ultima decisione");
}

// Il limite da usare per la priorita' proviene dall'ultima risposta della
// mossa a d3, anche quando la sua posizione nell'ordine e' poi cambiata.
int upperAtThree(const std::vector<Question>& trace, Move move) {
    for (auto it = trace.rbegin(); it != trace.rend(); ++it)
        if (it->depth == 3 && it->move == move) return it->after.upper;
    return Interval{}.upper;
}

void reorderedCut(Search& search, const Board& pos, const Board& drawSoon) {
    const std::string where = pos.fen() + (search.bytes() ? " TT " : " senza-TT ");
    const std::atomic_bool stop{false};
    struct Run {
        std::vector<Question> trace;
        std::vector<Report> levels;
        Report result;
    };
    auto run = [&](SearchMode mode, int depth, std::uint64_t budget = Limits{}.nodes) {
        Run out;
        std::uint64_t visits = 0;
        auto decision = [&](const Report& r) {
            check(r.questions == out.trace.size() && r.nodes == visits + r.depth,
                  where + "conteggio visite per domanda e radice");
            out.levels.push_back(r);
        };
        auto priority = [&](int d, Move m) {
            return mode == SearchMode::SogliaU3 && d == 4 ? upperAtThree(out.trace, m) : Infinity;
        };
        auto initial = [&](int d, Move m, Interval bounds, int upper) {
            // Controlla anche la rivale interrotta, che non emette una risposta.
            check(bounds == Interval{} && upper == priority(d, m),
                  where + "limiti iniziali o priorita' errati per " + m.uci() + " d=" + std::to_string(d));
        };
        auto question = [&](const Question& q) {
            check(q.previousUpper == priority(q.depth, q.move) && q.nodes > 0,
                  where + "priorita' o costo errato per " + q.move.uci() + " d=" + std::to_string(q.depth));
            visits += q.nodes;
            out.trace.push_back(q);
        };
        out.result = search.run(pos, Limits{.depth = depth, .nodes = budget, .mode = mode},
                                stop, decision, question, initial);
        return out;
    };

    const auto control = run(SearchMode::Soglia, 4);
    const auto variant = run(SearchMode::SogliaU3, 5);
    check(control.levels.size() == 4 && variant.levels.size() == 5 &&
          control.result.best == variant.levels[3].best &&
          variant.result.questions > variant.levels[3].questions, where + "livelli d4/d5");
    for (int i = 0; i < 3; ++i)
        check(identical(control.levels[i], variant.levels[i]), where + "divergenza prima di d4");

    // Prima della prima rivale diversa le due ricerche hanno risolto le
    // stesse domande. Al loro costo aggiungiamo le quattro visite di radice.
    std::uint64_t before = 4;
    std::size_t n = 0;
    while (n < control.trace.size() && n < variant.levels[3].questions) {
        const auto& a = control.trace[n];
        const auto& b = variant.trace[n];
        if (a.move != b.move) break;
        check(sameQuestion(a, b), where + "prefisso diverso prima del riordino");
        before += b.nodes;
        ++n;
    }
    check(n < control.trace.size() && n < variant.levels[3].questions, where + "riordino assente");
    const auto& old = control.trace[n];
    const auto& next = variant.trace[n];
    const int oldUpper = upperAtThree(control.trace, old.move);
    check(old.depth == 4 && next.depth == 4 && old.kind == QuestionKind::Rival && next.kind == old.kind &&
          next.previousUpper > oldUpper && next.nodes > 1, where + "rivale non interrompibile");

    // Stessi pezzi, ma a 99 semimosse la mossa del re offre il reclamo
    // a entrambi. Il suo U3 nullo non deve sopravvivere al nuovo go.
    int otherUpper = Infinity;
    const auto other = search.run(drawSoon, Limits{.depth = 3, .mode = SearchMode::SogliaU3},
                                  stop, {}, [&](const Question& q) {
        if (q.depth == 3 && q.move == next.move) otherUpper = q.after.upper;
    });
    check(other.depth == 3 && otherUpper == 0 && next.previousUpper > otherUpper,
          where + "manca una priorita' diversa nel go precedente");
    const auto cut = run(SearchMode::SogliaU3, 4, before + 1);
    check(cut.levels.size() == 3 && cut.trace.size() == n && cut.result.nodes == before + 1 &&
          cut.result.questions == n && cut.result.interruptedQuestions == 1 &&
          std::equal(cut.trace.begin(), cut.trace.end(), variant.trace.begin(), sameQuestion) &&
          sameDecision(cut.result, control.levels[2]), where + "decisione d3 persa allo stop");
    for (int i = 0; i < 3; ++i)
        check(identical(cut.levels[i], control.levels[i]), where + "replica d1-d3 diversa");

    // Dopo lo stop ripetiamo la ricerca completa con lo stesso osservatore,
    // poi controlliamo la riproducibilita' senza, anche cambiando modalita'.
    const auto fresh = run(SearchMode::SogliaU3, 4);
    check(identical(fresh.result, variant.levels[3]) &&
          std::equal(fresh.trace.begin(), fresh.trace.end(), variant.trace.begin(), sameQuestion),
          where + "traccia diversa dopo lo stop");
    auto replay = [&](SearchMode mode, std::uint64_t budget = Limits{}.nodes) {
        return search.run(pos, Limits{.depth = 4, .nodes = budget, .mode = mode}, stop);
    };
    check(identical(replay(SearchMode::Soglia), control.result) &&
          identical(replay(SearchMode::SogliaU3, before + 1), cut.result) &&
          identical(replay(SearchMode::SogliaU3), variant.levels[3]), where + "stato residuo fra go");
    std::cout << "Stop SogliaU3 " << where << "d4 " << old.move.uci() << " U3=" << oldUpper
              << " -> " << next.move.uci() << " U3=" << next.previousUpper
              << " visita=1/" << next.nodes << " budget=" << cut.result.nodes
              << " mantenuta d3 " << cut.result.best.uci() << " [" << cut.result.interval.lower
              << ',' << cut.result.interval.upper << "] d5 senza priorita'\n";
}

void confirmationSelector() {
    // B precede A e puo' pareggiare. A parita' di U la terza mossa
    // invece e' gia' esclusa. Le precedenze sono quelle del vettore.
    using namespace chess::detail;
    std::vector<Candidate> moves{{{0, 1}, {0, 20}}, {{0, 2}, {20, 40}},
                                 {{0, 3}, {0, 20}}, {{0, 4}, {0, 20}}};
    auto& a = moves[1];
    auto pick = [&](Confirmation& state, QuestionKind kind, int index, int threshold) {
        const auto q = selectQuestion(moves, 20, false, state);
        check(!q.decided && q.kind == kind && &q.candidate == &moves[index] && q.threshold == threshold &&
              !state.pending, "Selettore di conferma errato per " + std::to_string(index));
    };
    Confirmation one{true, &a};
    pick(one, QuestionKind::Rival, 0, 20);
    moves[2].bounds.upper = 35;
    moves[3].bounds.upper = 36;
    a.bounds.upper = 20;
    Confirmation closed{true, &a};
    pick(closed, QuestionKind::Rival, 0, 20);
    a.bounds.upper = 40;
    Confirmation raised{true, &a};
    pick(raised, QuestionKind::Confirmation, 1, 21);
    a.bounds.lower = 24;
    // B non e' piu' ammissibile dopo la conferma.
    pick(raised, QuestionKind::Rival, 2, 25);
    moves[2].bounds.lower = 28;
    raised.raised = &moves[2];
    pick(raised, QuestionKind::Rival, 1, 28);
    // Anche dopo una rinuncia non si puo' confermare una nuova favorita.
    Confirmation initial{true};
    pick(initial, QuestionKind::Rival, 1, 28);
    a.bounds.lower = 29;
    initial.raised = &a;
    pick(initial, QuestionKind::Rival, 2, 30);
    std::cout << "Selettore conferma: parita', rivale unica, intervallo chiuso, esclusione di B,"
                 " cambio favorita, rinuncia definitiva\n";
}

void confirmationCut(Search& search, const Board& pos, bool success) {
    const auto where = pos.fen() + (search.bytes() ? " TT " : " senza-TT ");
    const std::atomic_bool stop{false};
    std::vector<Question> trace;
    std::vector<Report> levels;
    const auto mode = SearchMode::SogliaConferma;
    const auto full = search.run(pos, Limits{.depth = 5, .mode = mode}, stop,
        [&](const Report& r) { levels.push_back(r); },
        [&](const Question& q) {
            check(q.previousUpper == Infinity, where + "combinazione con U3");
            trace.push_back(q);
        });
    const auto isConfirmation = [](const Question& q) { return q.kind == QuestionKind::Confirmation; };
    check(full.depth == 5 && levels.size() == 5 && full.questions > levels[3].questions &&
          std::count_if(trace.begin(), trace.end(), isConfirmation) == 1, where + "numero conferme");
    const auto it = std::find_if(trace.begin(), trace.end(), isConfirmation);
    const auto index = static_cast<std::uint64_t>(it - trace.begin());
    check(it->depth == 4 && it->threshold == it->before.lower + 1 && it->nodes > 1 &&
          index + 1 < levels[3].questions, where + "conferma non interrompibile");
    check((it->value >= it->threshold) == success, where + "esito della conferma");
    if (!success) check(levels[2].best != levels[3].best, where + "mancato cambio della favorita");
    std::uint64_t before = 4;
    for (auto q = trace.begin(); q != it; ++q) before += q->nodes;
    auto cut = [&](std::uint64_t used) {
        const auto budget = before + used;
        std::size_t seen = 0;
        const auto r = search.run(pos, Limits{.depth = 4, .nodes = budget, .mode = mode}, stop,
            {}, [&](const Question& q) {
                check(seen < trace.size() && sameQuestion(q, trace[seen++]), where + "prefisso prima dello stop");
            });
        check(r.nodes == budget && r.questions == seen && seen == index + (used == it->nodes) &&
              r.interruptedQuestions == (used > 0 && used < it->nodes) && sameDecision(r, levels[2]),
              where + "stop, contatori o decisione d3");
        return r;
    };
    cut(0);
    const auto during = cut(1);
    cut(it->nodes - 1);
    cut(it->nodes);
    const auto control = search.run(pos, Limits{.depth = 4, .mode = SearchMode::Soglia}, stop);
    check(control.best == levels[3].best && identical(cut(1), during) &&
          identical(search.run(pos, Limits{.depth = 4, .mode = mode}, stop), levels[3]),
          where + "stato residuo dopo interruzione o cambio modalita'");
    std::cout << "Stop SogliaConferma " << where << "d4 " << it->move.uci() << " t=" << it->threshold
              << " risposta=" << it->value << " costo=" << it->nodes << " budget=" << during.nodes
              << " mantenuta d3 " << during.best.uci() << " [" << during.interval.lower << ','
              << during.interval.upper << "] conferme d1-d5=0/0/0/1/0\n";
}

void thresholdEdges(Search& search) {
    const std::atomic_bool stop{false};
    auto noQuestions = [&](const std::string& fen) {
        const auto r = search.run(Board(fen), Limits{.depth = 3, .mode = SearchMode::Soglia},
                                  stop, {}, [](const Question&) {
                                      throw std::runtime_error("Domanda superflua");
                                  });
        check(!r.questions && !r.interruptedQuestions && !r.qnodes && !r.evaluations && !r.hits,
              "Lavoro superfluo in " + fen);
        return r;
    };
    auto terminal = [&](const std::string& fen, Result result, int score) {
        const auto r = noQuestions(fen);
        check(r.terminal == result && r.interval == Interval{score, score} &&
              !r.depth && !r.openDecisions && r.nodes == 1, "Terminale errato " + fen);
    };
    terminal("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1", Result::Mate, -Mate);
    terminal("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1", Result::Stalemate, 0);
    terminal("8/8/8/8/8/8/r1k5/K7 w - - 0 2", Result::Dead, 0);
    terminal("7k/8/5KQ1/8/8/8/8/8 w - - 150 76", Result::SeventyFive, 0);
    for (bool claim : {false, true}) {
        const auto r = noQuestions(claim ? "7k/7R/6K1/8/8/8/8/8 b - - 99 51"
                                         : "7k/7R/6K1/8/8/8/8/8 b - - 0 1");
        const Interval expected = claim ? Interval{0, Mate - 1} : Interval{};
        check(r.depth == 3 && r.nodes == 3 && r.openDecisions == 3 &&
              r.best.uci() == "h8g8" && r.interval == expected,
              "Evasione unica con o senza reclamo dichiarato");
    }
    std::cout << "Soglia tt=" << (search.bytes() != 0)
              << " terminali=4 evasioni-uniche=2 domande=0\n";
}

// Il re bianco e' bloccato. Entrambe le spinte azzerano il contatore.
// Dopo a4 Cxa4 il Bianco vale -712, dopo a3 Cxa3 vale -696. Il reclamo
// alla radice non deve far scegliere a4, prima nell'ordine iniziale.
void currentClaim(Search& search) {
    const std::atomic_bool stop{false};
    const Board fresh("8/8/1n6/1n6/8/8/P7/K1k5 w - - 0 51");
    const Board claim("8/8/1n6/1n6/8/8/P7/K1k5 w - - 100 51");
    for (auto mode : {SearchMode::AlphaBeta, SearchMode::PVS, SearchMode::Soglia}) {
        const Limits limits{.depth = 1, .mode = mode};
        const auto plain = search.run(fresh, limits, stop);
        const auto raised = search.run(claim, limits, stop);
        check(plain.best.uci() == "a2a3" && plain.best == raised.best &&
              plain.interval == Interval{-696, -696} && raised.interval == Interval{0, 0},
              "Reclamo corrente applicato prima della scelta giocabile");
    }
    std::cout << "Reclamo corrente tt=" << (search.bytes() != 0)
              << " metodi=3 scelta=a2a3 senza=-696 con=0\n";
}

void defenseOrder() {
    using detail::Ranks;
    using detail::promoteDefense;
    const Move tt{12, 20}, quiet{8, 24}, base{3, 10}, queen{48, 56, 'q'}, rook{48, 56, 'r'};
    const std::vector<Move> original{tt, base, queen, quiet, rook};
    auto moves = original;
    check(promoteDefense(moves, tt, tt) == Ranks{1, 1} && moves == original, "Difesa uguale alla TT");
    check(promoteDefense(moves, tt, base) == Ranks{2, 2} && moves == original, "Gia' prima dopo TT");
    check(promoteDefense(moves, {}, tt) == Ranks{1, 1} && moves == original, "Gia' prima");
    check(promoteDefense(moves, tt, {48, 56, 'b'}) == Ranks{} && moves == original, "Promozione illegale");
    check(promoteDefense(moves, tt, rook) == Ranks{5, 2} &&
          moves == std::vector<Move>{tt, rook, base, queen, quiet}, "TT e sottopromozione");
    check(promoteDefense(moves, {0, 1}, quiet) == Ranks{5, 1} &&
          moves == std::vector<Move>{quiet, tt, rook, base, queen}, "TT illegale o ordine instabile");
    const detail::Refutation saved{queen, quiet};
    check(saved.forSibling(queen) == Move{} && saved.forSibling(rook) == quiet, "Identita' della sorella");
    std::cout << "Ordine difese: TT coincidente, prioritaria o illegale, mosse stabili, promozioni distinte\n";
}

struct DefenseRun {
    std::vector<Report> levels;
    std::vector<DefenseTrace> events;
    Report outcome;
};

// La visita del padre identifica una singola invocazione, anche se la
// stessa posizione viene cercata di nuovo con un'altra finestra.
DefenseRun recorded(Search& search, const Board& b, SearchMode mode, bool reuse, int depth = 4) {
    DefenseRun run;
    const std::atomic_bool stop{false};
    const Limits limits{.depth = depth, .mode = mode, .reuseDefense = reuse};
    std::map<std::uint64_t, detail::Refutation> pairs;
    auto observe = [&](const DefenseTrace& e) {
        check(run.levels.size() == 3 && e.ply >= 1 && e.ply <= 3, "Difesa fuori iterazione o in quiescenza");
        check(e.start > e.parent && e.nodes > 0 && e.alpha < e.beta, "Intervallo difesa errato");
        auto& last = pairs[e.parent];
        check(e.source == last.candidate && e.reply == last.reply, "Coppia non locale o aggiornata senza taglio");
        const bool cut = e.exit == ReplyExit::Searched && e.value >= e.beta;
        check((e.cutoff.from >= 0) == cut, "Miglior mossa confusa con taglio");
        if (e.source == e.candidate || e.exit != ReplyExit::Searched || e.reply.from < 0)
            check(!e.before && !e.after, "Suggerimento senza sorella valida");
        if (e.before) {
            check(e.before >= e.after && e.after == 1 + (e.tt.from >= 0 && e.tt != e.reply),
                  "Precedenza TT violata");
        }
        if (e.attemptNodes) {
            check(e.before > e.after && e.attemptStart > e.start &&
                  e.attemptStart + e.attemptNodes <= e.start + e.nodes, "Visite fuori risposta anticipata");
            check((e.attemptScore >= e.beta) == (e.cutoff == e.reply), "Taglio della difesa non dimostrato");
        } else if (e.before > e.after) {
            check(e.tt.from >= 0 && e.tt == e.cutoff, "Mancato tentativo senza taglio TT");
        }
        if (reuse && cut) last = {e.candidate, e.cutoff};
        run.events.push_back(e);
    };
    run.outcome = search.run(b, limits, stop, [&](Report r) { run.levels.push_back(r); }, {}, {}, observe);
    check(run.outcome.depth == depth && identical(run.outcome, search.run(b, limits, stop)),
          "Traccia o go precedente altera la ricerca");
    return run;
}

void defenseCases(Search& search, SearchMode mode) {
    const bool tt = search.bytes() != 0;
    const bool pvs = mode == SearchMode::PVS;
    const char* method = pvs ? "PVS" : "SogliaConferma";
    const Board pawns("7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1");
    const auto on = recorded(search, pawns, mode, true, 5);
    const auto off = recorded(search, pawns, mode, false, 5);
    for (int i = 0; i < 3; ++i) check(identical(on.levels[i], off.levels[i]), "Divergenza prima di d4");
    check(!on.events.empty() && !off.events.empty(), "Manca la diagnostica");
    const auto changed = std::find_if(on.events.begin(), on.events.end(), [](const auto& e) {
        return !e.capture && e.attemptNodes >= 2 && e.reply == e.cutoff;
    });
    check(changed != on.events.end(), "Difesa tranquilla senza taglio anticipato");
    const auto& q = *changed;
    const std::atomic_bool stop{false};
    const Limits budget{.depth = 4, .nodes = q.attemptStart, .mode = mode, .reuseDefense = true};
    const auto partial = search.run(pawns, budget, stop);
    check(partial.nodes == budget.nodes && sameDecision(partial, on.levels[2]),
          "Arresto nella risposta anticipata senza recupero di d3");
    check(pvs || partial.interruptedQuestions == 1, "Domanda interrotta mancante");
    const auto again = search.run(pawns, Limits{.depth = 4, .mode = mode, .reuseDefense = true}, stop);
    check(identical(again, on.levels[3]), "Coppia residua dopo stop");
    std::cout << "Difesa tranquilla " << method << " tt=" << tt << " padre=" << q.parent
              << " origine=" << q.source.uci() << " sorella=" << q.candidate.uci()
              << " risposta=" << q.reply.uci() << " posto=" << q.before << "->" << q.after
              << " beta=" << q.beta << " valore=" << q.attemptScore << " visite=" << q.attemptNodes
              << " stop=" << partial.nodes << " d3=" << partial.best.uci() << " d5 senza interventi\n";

    check(std::any_of(on.events.begin(), on.events.end(), [](const auto& e) {
        return e.exit == ReplyExit::Searched && e.reply.uci() == "d5e4" && e.candidate != e.source && !e.before;
    }), "Cattura illegale nella sorella non ignorata");
    const Board second("7r/3k2p1/8/8/8/8/1P6/R3K3 w Q - 1 2");
    const auto rooks = recorded(search, second, mode, true);
    check(std::any_of(rooks.events.begin(), rooks.events.end(), [](const auto& e) {
        return e.ply == 1 && e.before > e.after && e.attemptNodes;
    }), "Nessun cambio di ordine alla radice");
    check(std::any_of(rooks.events.begin(), rooks.events.end(), [](const auto& e) {
        return e.attemptNodes && e.attemptScore < e.beta;
    }), "Manca una risposta legale senza taglio");
    if (!pvs) {
        const auto retry = recorded(search, Board(tt ? "7k/8/8/3p4/4P3/8/2K5/8 b - - 0 1"
                                                   : "7k/8/8/3p4/8/4P3/3K4/8 b - - 1 1"), mode, true);
        const auto same = std::find_if(retry.events.begin(), retry.events.end(), [&](const auto& e) {
            return e.ply == 1 && e.source == e.candidate && e.candidate.uci() == (tt ? "d5e4" : "d5d4");
        });
        check(same != retry.events.end() && !same->before, "Nuova domanda sulla stessa candidata non isolata");
        std::cout << "Stessa candidata tt=" << tt << " mossa=" << same->candidate.uci()
                  << " risposta non anticipata=" << same->reply.uci() << '\n';
    }
    auto verifyExit = [&](const char* fen, ReplyExit exit) {
        const auto test = recorded(search, Board(fen), mode, true);
        check(std::any_of(test.events.begin(), test.events.end(), [&](const auto& e) {
            return e.exit == exit && e.source.from >= 0 && !e.before && e.cutoff.from < 0 && e.nodes == 1;
        }), "Uscita senza ricerca della risposta non isolata");
    };
    verifyExit("8/k1P5/2K5/8/8/8/8/8 w - - 0 1", ReplyExit::Terminal);
    verifyExit(pvs ? "7k/8/8/3p4/8/4P3/2K5/8 w - - 98 51" : "6k1/8/8/8/8/8/P7/K7 w - - 100 52",
               ReplyExit::Claim);
    if (tt) {
        verifyExit(pvs ? "7k/8/3p1b2/4p3/3P4/8/8/K3R3 w - - 0 1" : "7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1",
                   ReplyExit::Table);
        check(std::any_of(on.events.begin(), on.events.end(), [](const auto& e) {
            return e.before == 1 && e.reply == e.tt;
        }), "Coincidenza con TT non osservata");
        const auto failure = std::find_if(rooks.events.begin(), rooks.events.end(), [](const auto& e) {
            return e.ply == 1 && e.reply.uci() == "h8a8" && e.tt.uci() == "h8e8" &&
                   e.after == 2 && e.attemptNodes && e.attemptScore < e.beta && e.cutoff.uci() == "h8d8";
        });
        check(failure != rooks.events.end(), "Conflitto TT o risposta non decisiva non osservati");
        std::cout << "Conflitto TT " << method << " origine=" << failure->source.uci()
                  << " sorella=" << failure->candidate.uci() << " TT=h8e8 difesa=h8a8 posto="
                  << failure->before << "->2 visite=" << failure->attemptNodes << " beta=" << failure->beta
                  << " valore=" << failure->attemptScore << " taglio=h8d8\n";
    }
}

void inertOptions(Search& search) {
    const Board pos("7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1");
    for (auto mode : {SearchMode::AlphaBeta, SearchMode::Soglia, SearchMode::SogliaU3}) {
        const auto on = recorded(search, pos, mode, true, 5);
        const auto off = recorded(search, pos, mode, false, 5);
        check(on.events.empty() && off.events.empty(), "Traccia di difese fuori modalita'");
        for (int i = 0; i < 5; ++i)
            check(identical(on.levels[i], off.levels[i]), "Opzione attiva fuori modalita'");
    }
    std::cout << "Riuso inerte in AlphaBeta, Soglia e SogliaU3 da d1 a d5 tt=" << (search.bytes() != 0) << '\n';
}

// Col matto tranquillo la sottopromozione resta la migliore anche a d2.
// Manteniamo il controllo di tutti i budget sulla vecchia radice, inclusi
// quelli in cui cambia il punteggio ma la mossa rimane identica.
void promotionCuts(Search& search, const Board& pos) {
    const std::atomic_bool stop{false};
    for (auto mode : {SearchMode::PVS, SearchMode::Soglia}) {
        auto run = [&](int depth, std::uint64_t nodes = Limits{}.nodes) {
            return search.run(pos, Limits{.depth = depth, .nodes = nodes, .mode = mode}, stop);
        };
        const auto first = run(1), full = run(2);
        check(first.depth == 1 && full.depth == 2 && first.best.uci() == "c7c8r" && first.best == full.best &&
              first.interval.lower == 524 && full.interval.lower == Mate - 3, "Matto con sottopromozione");
        for (auto n = first.nodes; n < full.nodes; ++n) {
            const auto r = run(2, n);
            check(r.nodes == n && sameDecision(r, first), "Matto pubblicato prima di d2");
        }
        check(identical(run(2, full.nodes), full), "Sottopromozione a fine livello");
    }
}

void draws(Search& search) {
    const std::atomic_bool stop{false};
    auto go = [&](Board pos) { return search.run(pos, Limits{.depth = 2}, stop); };
    auto mate = go(Board("7k/8/5KQ1/8/8/8/8/8 w - - 149 76"));
    check(mate.interval == Interval{Mate - 1, Mate - 1} && mate.best.uci() == "g6g7",
          "Matto prevale sulla patta");
    auto automatic = go(Board("7k/8/5KQ1/8/8/8/8/8 w - - 150 76"));
    check(automatic.interval == Interval{0, 0} && automatic.terminal == Result::SeventyFive, "75 mosse");
    Board pos("n6k/8/5KQ1/8/8/8/8/1N6 w - - 0 1");
    for (int i = 1; i <= 4; ++i) {
        for (auto m : {"b1c3", "a8b6", "c3b1", "b6a8"}) check(pos.play(m), m);
        const auto r = go(pos);
        if (i == 4) check(r.terminal == Result::Fivefold && r.interval == Interval{0, 0}, "Quintupla");
        else check(r.terminal == Result::Ongoing && r.interval == Interval{Mate - 1, Mate - 1},
                   "Reclamo facoltativo");
    }
    std::cout << "Ricerca: matto preferito a reclamo, patte automatiche verificate\n";
}

}  // namespace

int main() {
    try {
        chess::Search search;
        std::cout << "Tabella byte=" << search.bytes() << '\n';
        check(search.bytes() <= (128ULL << 20), "Budget memoria");
        interruption(search);
        draws(search);
        confirmationSelector();
        defenseOrder();
        chess::Search plain(0);
        const chess::Board skewer("4q3/8/8/4k3/8/8/8/R6K w - - 0 1");
        const chess::Board promotion("8/k1P5/2K5/8/8/8/8/8 w - - 0 1");
        for (auto* engine : {&plain, &search}) {
            inertOptions(*engine);
            defenseCases(*engine, SearchMode::PVS);
            defenseCases(*engine, SearchMode::SogliaConferma);
            pvsCuts(*engine, skewer, 1);
            promotionCuts(*engine, promotion);
            const chess::Board change("8/2P5/2K5/k7/8/8/8/8 w - - 0 1");
            pvsCuts(*engine, change, 2);
            thresholdCuts(*engine, skewer, 1);
            thresholdCuts(*engine, change, 2);
            reorderedCut(*engine, promotion, chess::Board("8/k1P5/2K5/8/8/8/8/8 w - - 99 51"));
            confirmationCut(*engine, chess::Board("7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1"), true);
            confirmationCut(*engine, chess::Board("8/8/5k2/8/8/2P5/3K4/8 w - - 0 1"), true);
            confirmationCut(*engine, chess::Board("8/8/5k2/8/8/2P5/2K5/8 w - - 0 1"), false);
            thresholdEdges(*engine);
            currentClaim(*engine);
        }
        return 0;
    } catch (const std::exception& e) {
        std::cerr << "ERRORE controllo: " << e.what() << '\n';
        return 1;
    }
}
