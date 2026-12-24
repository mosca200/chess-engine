#include "engine/budget.hpp"
#include "search.hpp"

#include <iostream>
#include <stdexcept>

using namespace chess;
using namespace std::chrono_literals;
static void check(bool valid, const char* message) {
    if (!valid) throw std::runtime_error(message);
}

static std::uint64_t last;
static std::atomic_bool* stopDuringLeaf;
static Clock::time_point tick(std::uint64_t nodes) {
    // Il controllo di stop precede quello del tempo all'ingresso del nodo.
    if (stopDuringLeaf && nodes + 1 == last) *stopDuringLeaf = true;
    return Clock::time_point{} + (nodes >= last ? 1ms : 0ms);
}

int main() {
    std::atomic_bool stop{false};
    Report report;
    Limits limits;
    detail::Budget budget{limits, stop, report};
    check(budget.enter(MaxPly - 1) && !budget.enter(MaxPly) && report.nodes == 1 &&
          report.plyLimit && report.halt == Halt::Safety && !budget.enter(0), "Limite di sicurezza");
    const Board b("4q3/8/8/4k3/8/8/8/R6K w - - 0 1");
    Search engine;
    for (auto mode : {SearchMode::AlphaBeta, SearchMode::PVS, SearchMode::Soglia,
                      SearchMode::SogliaU3, SearchMode::SogliaConferma}) {
        Limits l{.depth = 1, .mode = mode, .start = Clock::time_point{}, .clock = tick};
        stop = true;
        const auto stopped = engine.run(b, l, stop);
        check(stopped.halt == Halt::Stop && !stopped.nodes && !stopped.depth &&
              stopped.best.uci() == "a1d1", "Stop preventivo");
        stop = false;
        std::uint64_t lastStart = 0;
        Inspection firstRun;
        firstRun.before = [&](const Inquiry& q, auto, const Board&, const detail::Table&) {
            lastStart = q.spent;
        };
        const auto full = engine.run(b, l, stop, {}, {}, {}, {}, firstRun);
        last = full.nodes;
        l.nodes = last - 1;
        const auto shortRun = engine.run(b, l, stop);
        check(shortRun.depth == 0 && shortRun.halt == Halt::Nodes && shortRun.best == stopped.best,
              "Manca una visita");
        l.nodes = last;
        const auto exact = engine.run(b, l, stop);
        check(exact.depth == 1 && exact.best.uci() == "a1e1" && exact.interval == full.interval &&
              exact.nodes == last && exact.halt == Halt::None, "Ultima visita esatta");
        l.nodes = UINT64_MAX;
        l.deadline = l.start + 1ms;
        int published = 0;
        const auto timed = engine.run(b, l, stop, [&](const Report&) { ++published; });
        check(timed.nodes == last && timed.ms == 1 && timed.halt == Halt::Deadline, "Orologio controllato");
        check(!timed.depth && !published && timed.best == stopped.best && timed.interval == Interval{},
              "Scadenza ultima foglia");
        // A parita' di nodi spesi ci sono piu' letture fra due domande.
        // Armare il segnale dall'interno dell'ultima verifica evita di
        // interrompere la precedente subito dopo il suo ultimo nodo.
        Inspection finalQuestion;
        finalQuestion.before = [&](const Inquiry& q, auto, const Board&, const detail::Table&) {
            if (q.spent == lastStart) stopDuringLeaf = &stop;
        };
        finalQuestion.after = [&](const Inquiry& q, const Answer& answer, Interval after) {
            if (q.spent == lastStart)
                check(answer.interrupted == Halt::Stop && !answer.value && !answer.bound &&
                      answer.cost == last - lastStart && after == q.before, "Stop con aggiornamento");
        };
        if (!usesThreshold(mode)) stopDuringLeaf = &stop;
        const auto cancelled = engine.run(b, l, stop, [&](const Report&) { ++published; },
                                          {}, {}, {}, finalQuestion);
        stopDuringLeaf = nullptr;
        check(cancelled.halt == Halt::Stop && cancelled.nodes == last && !cancelled.depth &&
              cancelled.best == stopped.best && !published, "Stop nell'ultima foglia");
        stop = false;
        if (usesThreshold(mode)) {
            std::uint64_t answered = 0;
            const auto closed = engine.run(b, Limits{.depth = 1, .nodes = last, .mode = mode}, stop,
                {}, [&](const Question&) { if (++answered == full.questions) stop = true; });
            check(stop && answered && closed.depth == 1 && closed.best == full.best &&
                  closed.interval == full.interval && !closed.interruptedQuestions, "Stop dopo la risposta");
            stop = false;
            last = 1;
            const Board forced("7k/7R/6K1/8/8/8/8/8 b - - 0 1");
            const auto forcedTimeout = engine.run(forced, l, stop);
            check(forcedTimeout.depth == 0 && forcedTimeout.halt == Halt::Deadline &&
                  !forcedTimeout.questions && forcedTimeout.best.uci() == "h8g8", "Scadenza senza domande");
            last = full.nodes;
        }
        check(timed.interruptedQuestions == (usesThreshold(mode) ? 1u : 0u), "Domanda scaduta");
        std::cout << "modo=" << int(mode) << " esatto=" << last << " d" << exact.depth << " "
                  << exact.best.uci() << " scadenza=" << timed.ms << "ms alla visita " << timed.nodes
                  << " d" << timed.depth << " " << timed.best.uci() << " interrotte="
                  << timed.interruptedQuestions << " stop=" << cancelled.nodes
                  << " inizio-ultima-domanda=" << lastStart << std::endl;

        // A d2 la decisione precedente, diversa dalla riserva, deve sopravvivere.
        l.depth = 2;
        l.deadline = Clock::time_point::max();
        const auto second = engine.run(b, l, stop);
        last = second.nodes;
        l.deadline = l.start + 1ms;
        const auto interrupted = engine.run(b, l, stop, [&](const Report&) { ++published; });
        check(second.depth == 2 && interrupted.nodes == last && interrupted.halt == Halt::Deadline &&
              published == 1 && interrupted.depth == 1 && interrupted.best == full.best &&
              interrupted.interval == full.interval, "Recupero d1");
        l.nodes = last;
        l.deadline = Clock::time_point::max();
        const auto recovery = engine.run(b, l, stop);
        check(recovery.depth == 2 && recovery.best == second.best && recovery.interval == second.interval &&
              recovery.nodes == last && recovery.halt == Halt::None, "Ripartenza d2");
    }
    std::cout << "OK sicurezza, stop finale, ripartenza, nodi esatti e ultima foglia d1/d2\n";
}
