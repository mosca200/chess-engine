#include "engine/policy.hpp"
#include "search.hpp"

#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <tuple>

using namespace chess;
using namespace chess::detail;
static void check(bool valid, const char* message) {
    if (!valid) throw std::runtime_error(message);
}

using Step = std::tuple<Inquiry, Answer, Interval>;
struct Snapshot {
    std::vector<Step> prefix;
    std::vector<Candidate> moves;
    std::optional<Table> table;
    std::uint64_t history = 0, key = 0;
    std::string fen;
    Report completed;
};

// Percorsi indipendenti, TT nuove. Copia una sola tabella al punto di scelta,
// mai ad ogni domanda. Il prefisso contiene anche tutte le risposte d1-d3.
static void execute(Snapshot& saved, bool confirm, std::uint64_t limit) {
    const Board initial("7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1");
    const auto mode = confirm ? SearchMode::SogliaConferma : SearchMode::Soglia;
    const Limits limits{.depth = 4, .nodes = limit, .mode = mode};
    const std::atomic_bool stop{false};
    Search engine;
    std::vector<Step> prefix;
    Report last;
    bool target = false, verified = false;
    Inspection inspect;
    inspect.before = [&](const Inquiry& q, std::span<const Candidate> moves, const Board& b, const Table& tt) {
        if (verified || q.depth < 4 || q.kind == QuestionKind::Witness) return;
        check(!target && q.spent == 154 && q.window == Window{23, 24}, "Finestra e costo pregresso");
        check(q.deadline == limits.deadline && q.limit == limit, "Budget");
        check(last.depth == 3 && last.best.uci() == "c2d3" && last.interval == Interval{23, 29999}, "d3");
        check(b.fen() == initial.fen() && b.historyKey() == initial.historyKey() && b.repetitions() == 1,
              "Storia della partita");
        check(q.index < moves.size() && moves[q.index].move == q.move && moves[q.index].bounds == q.before,
              "Candidata");
        if (!confirm) {
            saved = {prefix, {moves.begin(), moves.end()}, tt, b.historyKey(), b.key(), b.fen(), last};
        } else {
            check(prefix == saved.prefix, "Prefisso diverso");
            check(std::equal(moves.begin(), moves.end(), saved.moves.begin(), saved.moves.end()), "Intervalli");
            check(b.key() == saved.key && b.fen() == saved.fen && b.historyKey() == saved.history,
                  "Posizione diversa");
            check(saved.table && tt == *saved.table && tt.bytes() == TableBytes, "Intera TT diversa");
            check(last.nodes == saved.completed.nodes && last.hits == saved.completed.hits &&
                  last.qnodes == saved.completed.qnodes && last.evaluations == saved.completed.evaluations,
                  "Lavoro diverso");
        }

        // Anche scegliendo direttamente dallo stesso vettore pre-verifica.
        const auto& [raised, answer, bounds] = prefix.back();
        check(raised.depth == 4 && answer.bound == Bound::Lower && bounds.lower == 23, "Testimone");
        Confirmation policyState{policy(mode, 4).confirm, &saved.moves.at(raised.index)};
        const auto choice = selectQuestion(saved.moves, last.interval.lower, false, policyState);
        check(!choice.decided && choice.kind == q.kind && choice.candidate.move == q.move &&
              choice.threshold == q.window.beta, "Selettore");
        check(q.kind == (confirm ? QuestionKind::Confirmation : QuestionKind::Rival) &&
              q.move.uci() == (confirm ? "c2d3" : "c2d2"), "Politica");
        target = true;
        std::cout << (confirm ? "SogliaConferma" : "Soglia") << " d4 prefisso=" << prefix.size()
                  << " storia=" << b.historyKey() << " TT=" << tt.bytes() << " candidate=" << moves.size()
                  << " spese=" << q.spent << " limite=" << limit << " " << q.move.uci()
                  << " finestra=[" << q.window.alpha << "," << q.window.beta << "]"
                  << " prima=[" << q.before.lower << "," << q.before.upper << "]";
    };
    inspect.after = [&](const Inquiry& q, const Answer& a, Interval after) {
        if (verified) return;
        if (!target) {
            prefix.emplace_back(q, a, after);
            return;
        }
        if (limit == 155) {
            check(a.interrupted == Halt::Nodes && !a.value && !a.bound && a.cost == 1 &&
                  after == q.before, "Interruzione senza aggiornamento");
            std::cout << " interrotta=nodi";
        } else {
            check(a.interrupted == Halt::None && a.value == (confirm ? 31 : -1) &&
                  a.bound == (confirm ? Bound::Lower : Bound::Upper) && a.cost == (confirm ? 36 : 18),
                  "Risposta diversa");
            Interval expected = q.before;
            (confirm ? expected.lower : expected.upper) = *a.value;
            check(after == expected, "Aggiornamento");
            std::cout << (confirm ? " inferiore=" : " superiore=") << *a.value;
        }
        std::cout << " costo=" << a.cost << " dopo=[" << after.lower << "," << after.upper << "]";
        verified = true;
    };
    const auto result = engine.run(initial, limits, stop, [&](const Report& r) { last = r; }, {}, {}, {}, inspect);
    check(verified && result.best.uci() == "c2d3", "Decisione");
    if (limit == 155)
        check(result.depth == 3 && result.nodes == limit && result.halt == Halt::Nodes &&
              result.interruptedQuestions == 1 && result.interval == last.interval, "Recupero d3");
    else check(result.depth == 4 && result.halt == Halt::None, "Livello completo");
    std::cout << " pubblicata=d" << result.depth << " " << result.best.uci() << std::endl;
}

int main() {
    for (std::uint64_t limit : {std::uint64_t{4096}, std::uint64_t{155}}) {
        Snapshot saved;
        execute(saved, false, limit);
        execute(saved, true, limit);
    }
    std::cout << "OK stesso prefisso, storia, candidati, budget, TT e risolutore locale\n";
}
