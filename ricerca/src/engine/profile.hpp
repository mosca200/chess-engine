#pragma once

#include "types.hpp"

#include <map>
#include <optional>

namespace chess {

// Differenze per singola iterazione. Le durate sono tempi monotoni delle
// chiamate strumentate e comprendono l'overhead della lettura dell'orologio.
struct Work {
    std::uint64_t generations = 0, legalMoves = 0, orders = 0, orderedMoves = 0, evaluations = 0;
    std::uint64_t generationNs = 0, orderNs = 0, evaluationNs = 0;
};

struct Example {
    std::vector<Move> path;
    std::uint64_t cost;
    int maxPly;
};

struct Profile {
    int depth = 0;
    std::uint64_t ordinary = 0, entries = 0, recursive = 0, ordinaryTT = 0, qTT = 0;
    std::uint64_t standPat = 0, checks = 0, evasions = 0, captures = 0, promotions = 0;
    Work ordinaryWork, qWork;
    std::map<std::uint64_t, std::uint64_t> histogram;
    std::optional<Example> example;
};

}  // namespace chess
