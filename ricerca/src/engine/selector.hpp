#pragma once
#include "types.hpp"

#include <array>
#include <iosfwd>

namespace chess {
using Signals = std::array<int, 24>;

struct Advisor {
    using I = std::int64_t;
    struct Unit { I bias, v; Signals w; };
    std::array<Unit, 12> units{};
    I bias = 0, threshold = 0;
    explicit Advisor(const std::string& path);
    I score(const Signals& x) const;
    void batch(std::istream& in, std::ostream& out) const;
};

// Ogni go ha il proprio osservatore. Il prefisso non dipende dall'azione.
struct Priority {
    struct Branch {
        Move move;
        int value; // Valore esatto o limite superiore dalla radice.
        bool exact;
        std::uint64_t nodes;
    };
    struct Offer {
        Move move;
        Signals x;
        std::int64_t score;
    };
    using Count = std::uint64_t;
    static constexpr Count minimum = 65536;
    const Advisor* advisor;
    int fixed;
    bool ignore;
    std::vector<Branch> branches;
    std::vector<Offer> offers;
    std::vector<Report> levels;
    Report point;
    int advice = 0, action = 0;
    Count firstEnd = 0, pairEnd = 0;
    int firstValue = 0, rivalBound = 0;
    bool used = false;

    Priority(int a, const Advisor* model = nullptr, bool discard = false)
        : advisor(model), fixed(a), ignore(discard) {}
    void complete(const Board& pos, const Report& r, const Limits& limits);
    void promote(std::vector<Move>& moves, int depth) const;
    void observe(Move m, int d, int alpha, int value, Count cost, Count total, PvsStep step);
    void finish(Report& r);
    std::string trace() const;
};
} // namespace chess
