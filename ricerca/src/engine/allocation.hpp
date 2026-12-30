#pragma once
#include "types.hpp"

#include <array>
#include <iosfwd>

namespace chess {
constexpr std::uint64_t Quota = 262144;
using Inputs = std::array<int,20>;
using Predictions = std::array<std::int64_t,6>;

struct AllocationModel {
    using I = std::int64_t;
    struct Unit { I bias; Inputs w; Predictions v; };
    std::array<Unit,16> layer{};
    Predictions last{};
    int price = 1;
    AllocationModel() = default;
    explicit AllocationModel(const std::string& path);
    Predictions predict(const Inputs& x) const;
    int decide(const Predictions& s, std::uint64_t credit) const;
    void batch(std::istream& in, std::ostream& out) const;
};

// Stato di un singolo go, senza accesso a posizione futura o risultato.
struct Allocation {
    const AllocationModel* model;
    std::uint64_t credit;
    bool ignore;
    struct Level { Move best; int value; std::uint64_t nodes; };
    std::vector<Level> levels;
    Inputs x{};
    Predictions scores{};
    int depth = 0, choice = 1, advice = 1, simple = 1;
    Allocation(const AllocationModel* m, std::uint64_t balance, bool discard)
        : model(m), credit(balance), ignore(discard) {}
    void complete(const Report& r, Limits& limit);
    Inputs inputs() const;
    std::string trace() const;
};
} // namespace chess
