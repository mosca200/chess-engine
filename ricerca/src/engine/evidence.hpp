#pragma once

#include "types.hpp"

#include <algorithm>
#include <optional>
#include <stdexcept>
#include <vector>

namespace chess {

// Finestra e punteggio sono entrambi dalla prospettiva del tratto alla radice.
// Una chiamata interrotta ha un costo, anche nullo, ma nessun valore.
struct RootCall {
    Move move;
    PvsStep step;
    Window window;
    std::uint64_t before, nodes;
    std::optional<int> value;
};

struct RootLimit {
    Move move;
    Interval bounds;
};

// Osservatore del solo livello corrente. Non scrive nel Report, nella TT
// o nei dati usati da PVS per l'ordinamento e le finestre successive.
class RootEvidence {
public:
    int depth = 0;
    std::vector<RootCall> calls;
    std::vector<RootLimit> limits;

    void begin(int level) {
        depth = level;
        calls.clear();
        limits.clear();
    }

    void record(RootCall call) {
        calls.push_back(call);
        if (!call.value) return;
        // La nuova ricerca segue immediatamente la prova della stessa mossa.
        if (limits.empty() || limits.back().move != call.move)
            limits.push_back({call.move, {}});
        auto& bounds = limits.back().bounds;
        const int score = *call.value;
        const Bound type = call.window.type(score);
        if (type != Bound::Upper) bounds.lower = std::max(bounds.lower, score);
        if (type != Bound::Lower) bounds.upper = std::min(bounds.upper, score);
        if (bounds.lower > bounds.upper)
            throw std::logic_error("Prove incompatibili alla radice");
    }

    Move alternative(const Report& report) const {
        if (report.halt != Halt::Nodes || !report.depth || depth != report.depth + 1)
            return report.best;
        const auto incumbent = std::find_if(limits.begin(), limits.end(),
            [&](const RootLimit& entry) { return entry.move == report.best; });
        if (incumbent == limits.end()) return report.best;
        int threshold = incumbent->bounds.upper;
        Move choice = report.best;
        for (const auto& entry : limits) {
            if (entry.bounds.lower > threshold) {
                threshold = entry.bounds.lower;
                choice = entry.move;
            }
        }
        return choice;
    }
};

}  // namespace chess
