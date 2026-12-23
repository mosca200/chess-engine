#pragma once

#include "board.hpp"

#include <atomic>
#include <chrono>
#include <functional>
#include <limits>

namespace chess {

using Clock = std::chrono::steady_clock;
constexpr int Mate = 30000;
constexpr int MaxPly = 256;
constexpr int MaxDepth = 128;
constexpr int Infinity = 32000;
constexpr std::size_t TableBytes = 120ULL << 20;

int evaluate(const Board& board);  // Centipedoni dal lato al tratto.

enum class SearchMode { AlphaBeta, PVS };
enum class PvsStep { None, Probe, Research };

struct Limits {
    int depth = MaxDepth;
    std::uint64_t nodes = std::numeric_limits<std::uint64_t>::max();
    SearchMode mode = SearchMode::AlphaBeta;
    Clock::time_point start = Clock::now();
    Clock::time_point deadline = Clock::time_point::max();
};

struct Report {
    Move best;
    int score = 0;
    int depth = 0;  // Ultima iterazione completa, 0 se manca.
    Result terminal = Result::Ongoing;
    std::uint64_t nodes = 0, qnodes = 0, hits = 0;
    std::uint64_t probes = 0, researches = 0;
    PvsStep interrupted = PvsStep::None;  // Fase PVS entrata e non conclusa.
    long long ms = 0;
    bool plyLimit = false;
};

class Search {
public:
    explicit Search(std::size_t bytes = TableBytes);
    using Listener = std::function<void(const Report&)>;
    Report run(Board pos, Limits limits, const std::atomic_bool& stop, Listener listener = {});
    std::size_t bytes() const { return table_.size() * sizeof(Entry); }

private:
    enum Bound : std::uint8_t { Exact, Lower, Upper };
    struct Entry {
        std::uint64_t key, history;
        Move move;
        std::uint32_t generation;
        int score;
        std::uint16_t depth;
        Bound bound;
    };
    std::vector<Entry> table_;
    std::uint32_t generation_ = 0;
    struct Traversal;
};

}  // namespace chess
