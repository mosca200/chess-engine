#include "search.hpp"

#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <tuple>

namespace {
using namespace chess;

void check(bool valid, const char* message) {
    if (!valid) throw std::runtime_error(message);
}

// Tutti i rami, senza finestre, TT o ordinamento. Il valore della mossa
// include il reclamo dichiarabile con essa. Il reclamo corrente della
// radice entra invece solo nel valore finale del livello completo.
int exact(Board& b, int depth, int ply) {
    check(ply < MaxPly, "Albero oltre il limite");
    const auto legal = b.legal();
    const auto end = b.result(legal);
    if (end != Result::Ongoing) return end == Result::Mate ? -Mate + ply : 0;
    const bool all = depth > 0 || b.inCheck();
    int best = b.claimable() ? 0 : -Infinity;
    if (!all) best = std::max(best, evaluate(b));
    for (Move m : legal) {
        const bool expand = all || b.isCapture(m) || m.promotion;
        b.make(m);
        if (b.claimable()) best = std::max(best, 0);
        if (expand) best = std::max(best, -exact(b, std::max(depth - 1, 0), ply + 1));
        b.undo();
    }
    return best;
}

struct Value { Move move; int score; };
using Values = std::vector<Value>;

Values resolve(Board b, int depth) {
    Values values;
    for (Move m : b.legal()) {
        b.make(m);
        int score = -exact(b, depth - 1, 1);
        if (b.claimable()) score = std::max(score, 0);
        b.undo();
        values.push_back({m, score});
    }
    return values;
}

int value(const Values& values, Move m) {
    for (const auto& v : values) if (v.move == m) return v.score;
    throw std::runtime_error("Mossa estranea alla radice");
}

struct Totals {
    int budgets = 0, proofs = 0, probes = 0, retries = 0;
    int byProbe = 0, byFull = 0, firstDenied = 0, hits = 0;
};

// Ricostruisce le finestre effettive ed esamina i limiti dopo ogni
// risposta. Il valore minimax serve anche per gli estremi non esatti.
void verify(const RootEvidence& ev, const Report& r, const Values& values, Totals& count) {
    int alpha = -Infinity;
    bool again = false;
    std::vector<RootLimit> seen;
    for (const auto& c : ev.calls) {
        const auto step = again ? PvsStep::Research : seen.empty() ? PvsStep::None : PvsStep::Probe;
        const int beta = step == PvsStep::Probe ? alpha + 1 : Infinity;
        check(c.step == step && c.window == Window{alpha, beta}, "Finestra effettiva errata");
        if (again) check(seen.back().move == c.move, "Seconda ricerca su altra mossa");
        if (!c.value) {
            check(&c == &ev.calls.back(), "Risposta successiva allo stop");
            if (c.nodes) {
                count.probes += step == PvsStep::Probe;
                count.retries += again;
            } else count.firstDenied += again;
            break;
        }
        if (!again) seen.push_back({c.move, {}});
        auto& bounds = seen.back().bounds;
        const int score = *c.value;
        if (score > alpha) bounds.lower = std::max(bounds.lower, score);
        if (score < beta) bounds.upper = std::min(bounds.upper, score);
        const int truth = value(values, c.move);
        check(bounds.lower <= truth && truth <= bounds.upper, "Minimax fuori dai limiti");
        ++count.proofs;
        again = step == PvsStep::Probe && score > alpha;
        if (!again) alpha = std::max(alpha, score);
    }
    check(seen.size() == ev.limits.size(), "Limiti di risposta interrotta o persa");
    Move expected = r.best;
    int required = Infinity;
    if (r.depth && r.depth + 1 == ev.depth && !seen.empty()) {
        check(seen.front().move == r.best && seen.front().bounds.exact(), "A non risolta per prima");
        required = seen.front().bounds.upper;
    }
    for (std::size_t i = 0; i < seen.size(); ++i) {
        const auto& m = seen[i];
        check(ev.limits[i].move == m.move && ev.limits[i].bounds == m.bounds, "Limiti o ordine errati");
        if (m.bounds.lower > required) {
            expected = m.move;
            required = m.bounds.lower;
        }
    }
    check(ev.alternative(r) == expected, "Alternativa errata");
    if (expected != r.best) {
        check(value(values, expected) > value(values, r.best), "Cambio smentito dal minimax");
        if (again && expected == seen.back().move) ++count.byProbe;
        else ++count.byFull;
    }
}

auto trace(const Report& r) {
    return std::tuple{r.best, r.interval, r.depth, r.terminal, r.nodes, r.qnodes, r.hits,
                      r.evaluations, r.probes, r.researches, r.interrupted, r.halt};
}

// Ogni budget fra l'ingresso alla radice e l'ultima visita inclusa.
// Ogni chiamata deve coincidere con il prefisso della corsa senza taglio.
void sweep(Search& engine, Board b, Totals& count) {
    const std::atomic_bool stop{false};
    RootEvidence ev;
    Limits limits{.mode = SearchMode::PVS};
    auto observe = [&] { return engine.run(b, limits, stop, {}, {}, {}, {}, {}, {}, &ev); };
    limits.nodes = 0;
    Report prior = observe();
    check(!prior.depth && ev.alternative(prior) == prior.best, "Riserva a zero visite");
    for (int d = 1; d <= 3; ++d) {
        const auto values = resolve(b, d);
        limits.depth = d;
        limits.nodes = UINT64_MAX;
        const auto full = observe();
        check(full.depth == d && full.halt == Halt::None && ev.limits.size() == values.size(), "Livello incompleto");
        int score = value(values, full.best);
        for (const auto& v : values) check(v.score <= score, "Scelta non ottima");
        if (b.claimable()) score = std::max(0, score);
        check(full.interval == Interval{score, score}, "Valore completo diverso");
        const auto calls = ev.calls;
        limits.depth = d + 1;
        for (auto n = prior.nodes + 1; n <= full.nodes; ++n) {
            limits.nodes = n;
            const auto r = observe();
            const auto& published = n == full.nodes ? full : prior;
            check(r.halt == Halt::Nodes && r.nodes == n && ev.depth == d, "Arresto al budget");
            check(r.best == published.best && r.interval == published.interval && r.depth == published.depth,
                  "Decisione pubblicata alterata");
            check(trace(r) == trace(engine.run(b, limits, stop)), "Percorso diverso senza osservatore");
            ++count.budgets;
            count.hits += r.hits > 0;
            auto spent = prior.nodes + 1;
            std::size_t i = 0;
            for (const auto& c : calls) {
                const auto& actual = ev.calls.at(i++);
                check(c.before == spent && c.nodes && c.value, "Contatori della corsa completa");
                check(actual.move == c.move && actual.step == c.step && actual.window == c.window &&
                      actual.before == spent && actual.nodes == std::min(c.nodes, n - spent), "Prefisso diverso");
                spent += c.nodes;
                if (spent > n) {
                    check(!actual.value, "Valore di una chiamata interrotta");
                    break;
                }
                check(actual.value == c.value, "Risposta conclusa persa o alterata");
            }
            check(i == ev.calls.size() && ev.calls.back().value.has_value() == (n == full.nodes),
                  "Chiusura esatta all'ultima visita");
            verify(ev, r, values, count);
        }
        prior = full;
    }
}

void boundaries() {
    // Casi sintetici per isolare il confronto degli estremi e i pareggi.
    const Move a{1, 18}, b{6, 21}, c{6, 23};
    RootEvidence ev;
    Report r;
    r.best = a;
    r.depth = 2;
    r.halt = Halt::Nodes;
    ev.begin(3);
    ev.record({a, PvsStep::None, {-Infinity, Infinity}, 10, 3, 10});
    ev.record({b, PvsStep::Probe, {9, 10}, 13, 2, 10});
    check(ev.alternative(r) == a, "Uguaglianza con A");
    ev.begin(3);
    ev.record({a, PvsStep::None, {-Infinity, Infinity}, 10, 3, 10});
    ev.record({c, PvsStep::Probe, {10, 11}, 13, 2, 12});
    ev.record({b, PvsStep::Probe, {10, 11}, 15, 2, 12});
    check(ev.alternative(r) == c, "Precedenza fra limiti uguali");
    ev.record({b, PvsStep::Research, {10, Infinity}, 17, 3, 14});
    check(ev.alternative(r) == b, "Limite massimo");
    for (auto h : {Halt::Stop, Halt::Deadline, Halt::Safety, Halt::None}) {
        r.halt = h;
        check(ev.alternative(r) == a, "Causa diversa dai nodi");
    }
    r.halt = Halt::Nodes;
    r.depth = 3;
    check(ev.alternative(r) == a, "Livello gia' concluso");
    ev.begin(4);
    check(ev.limits.empty() && ev.calls.empty() && ev.alternative(r) == a, "Reset a d+1");
    ev.record({b, PvsStep::Probe, {11, 12}, 30, 2, 18});
    check(ev.alternative(r) == a, "Manca il limite di A");

    Search engine(0);
    const std::atomic_bool stop{true};
    const auto cancelled = engine.run(Board(), Limits{.mode = SearchMode::PVS}, stop,
                                      {}, {}, {}, {}, {}, {}, &ev);
    check(cancelled.halt == Halt::Stop && ev.calls.empty() && ev.limits.empty() &&
          ev.alternative(cancelled) == cancelled.best, "Stop prima della visita");
}

void tests() {
    boundaries();
    Board cycle("7k/8/8/8/8/8/8/R3K3 w - - 0 1");
    for (const auto* m : {"a1b1", "h8h7", "b1a1", "h7h8", "a1b1", "h8h7", "b1a1"})
        check(cycle.play(m), "Storia non valida");
    const Move repeat{55, 63};
    check(value(resolve(cycle, 1), repeat) == 0 &&
          value(resolve(Board(cycle.fen()), 1), repeat) < 0, "Triplice dichiarabile");
    const Board promote("8/k1P5/2K5/8/8/8/8/8 w - - 0 1");
    check(value(resolve(promote, 3), {50, 58, 'r'}) == Mate - 3, "Distanza del matto");
    for (bool tt : {false, true}) {
        Search engine(tt ? TableBytes : 0);
        Totals count;
        sweep(engine, promote, count);
        sweep(engine, Board("7k/8/3p1b2/4p3/3P4/8/8/K3R3 w - - 0 1"), count);
        sweep(engine, Board("7k/8/8/8/8/8/8/R3K3 b - - 99 51"), count);
        sweep(engine, Board("7k/8/5KQ1/8/8/8/8/8 w - - 149 76"), count);
        sweep(engine, cycle, count);
        sweep(engine, Board(cycle.fen()), count);
        std::cout << "P02-03 TT=" << tt << " budget=" << count.budgets << " prove=" << count.proofs
                  << " interruzioniProva=" << count.probes << " interruzioniRicerca=" << count.retries
                  << " ingressiNegatiRicerca=" << count.firstDenied << " cambiSoloProva=" << count.byProbe
                  << " cambiCompleti=" << count.byFull << " budgetConHit=" << count.hits << '\n';
        check(count.probes && count.retries && count.firstDenied && count.byProbe && count.byFull &&
              bool(count.hits) == tt, "Copertura insufficiente");
    }
}
}  // namespace

int main() {
    try {
        tests();
        return 0;
    } catch (const std::exception& e) {
        std::cerr << "ERRORE P02-03 " << e.what() << '\n';
        return 1;
    }
}
