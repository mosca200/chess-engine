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
static Clock::time_point tick(std::uint64_t nodes) {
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
        const auto full = engine.run(b, l, stop);
        last = full.nodes;
        l.nodes = last - 1;
        const auto shortRun = engine.run(b, l, stop);
        check(shortRun.depth == 0 && shortRun.halt == Halt::Nodes && shortRun.best == stopped.best,
              "Manca una visita");
        l.nodes = last;
        const auto exact = engine.run(b, l, stop);
        check(exact.depth == 1 && exact.best.uci() == "a1e1" && exact.interval == full.interval &&
              exact.nodes == last, "Ultima visita esatta");
        l.nodes = UINT64_MAX;
        l.deadline = l.start + 1ms;
        int published = 0;
        const auto timed = engine.run(b, l, stop, [&](const Report&) { ++published; });
        check(timed.nodes == last && timed.ms == 1 && timed.halt == Halt::Deadline, "Orologio controllato");
        // Caratterizzazione del comportamento originale prima della correzione.
        check(timed.depth == (usesThreshold(mode) ? 0 : 1) && published == timed.depth &&
              timed.best == (usesThreshold(mode) ? stopped.best : full.best), "Scadenza ultima foglia");
        check(timed.interruptedQuestions == (usesThreshold(mode) ? 1u : 0u), "Domanda scaduta");
        std::cout << "modo=" << int(mode) << " esatto=" << last << " d" << exact.depth << " "
                  << exact.best.uci() << " scadenza=" << timed.ms << "ms alla visita " << timed.nodes
                  << " d" << timed.depth << " " << timed.best.uci() << " interrotte="
                  << timed.interruptedQuestions << std::endl;
    }
    std::cout << "OK sicurezza, stop, ripartenza, nodi esatti e ultima foglia\n";
}
