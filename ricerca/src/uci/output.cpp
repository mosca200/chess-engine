#include "output.hpp"
#include "options.hpp"

#include <cstdlib>

#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <psapi.h>
#endif

namespace chess::uci {
namespace {

std::size_t peakBytes() {
#ifdef _WIN32
    PROCESS_MEMORY_COUNTERS counters{};
    if (GetProcessMemoryInfo(GetCurrentProcess(), &counters, sizeof(counters)))
        return counters.PeakWorkingSetSize;
#endif
    return 0;
}

const char* reason(Result result) {
    switch (result) {
        case Result::Mate: return "checkmate";
        case Result::Stalemate: return "stalemate";
        case Result::Dead: return "dead position";
        case Result::Fivefold: return "fivefold repetition";
        case Result::SeventyFive: return "75 moves";
        default: return "";
    }
}

}  // namespace

void Output::hello() {
    send("id name Ricerca 0.1");
    send("id author Progetto Ricerca");
    for (const auto& line : optionLines()) send(line);
    send("uciok");
}

void Output::iteration(const Report& r, SearchMode mode) {
    const auto bounds = r.interval;
    if (usesThreshold(mode))
        send("info string interval depth ", r.depth, " lower ", bounds.lower, " upper ", bounds.upper);
    std::ostringstream line;
    line << "info depth " << r.depth;
    // Per una mossa obbligata puo' mancare qualunque informazione sul valore.
    // Se L e' ancora nell'estremo di matto negativo, preferisci U se utile.
    if (bounds != Interval{}) {
        const bool upper = !bounds.exact() && bounds.lower <= -Mate + MaxPly &&
                           bounds.upper < Interval{}.upper;
        const int score = upper ? bounds.upper : bounds.lower;
        if (std::abs(score) >= Mate - MaxPly) {
            const int moves = (Mate - std::abs(score) + 1) / 2;
            line << " score mate " << (score < 0 ? -moves : moves);
        } else {
            line << " score cp " << score;
        }
        if (!bounds.exact()) line << (upper ? " upperbound" : " lowerbound");
    }
    send(line.str(), " nodes ", r.nodes, " time ", r.ms, " pv ", r.best.uci());
}

void Output::result(const Report& r, const Board& board, SearchMode mode, std::size_t ttBytes) {
    if (r.plyLimit) send("info string limite di sicurezza raggiunto, iterazione scartata");
    if (r.interrupted != PvsStep::None)
        send("info string pvs interrupted ", r.interrupted == PvsStep::Probe ? "probe" : "research");
    if (r.terminal != Result::Ongoing) send("info string terminal ", reason(r.terminal));
    else if (board.claimable()) send("info string draw claim available now");
    else {
        Board after = board;
        after.make(r.best);
        if (after.claimable()) send("info string draw claim available with ", r.best.uci());
    }
    send("info string total nodes ", r.nodes, " qnodes ", r.qnodes, " time ", r.ms,
         " tthits ", r.hits, " ttbytes ", ttBytes, " peakbytes ", peakBytes(),
         " mode ", modeName(mode), " probes ", r.probes, " researches ", r.researches,
         " evaluations ", r.evaluations, " decisions ", r.depth, " open ", r.openDecisions,
         " questions ", r.questions, " interrupted ", r.interruptedQuestions);
    send("bestmove ", r.best.uci());
}

}  // namespace chess::uci
