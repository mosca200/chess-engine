#pragma once

#include "table.hpp"
#include "selection.hpp"

#include <span>

namespace chess {

// Solo dati gia' noti al momento della scelta. Finestra e punteggi
// dal lato della radice. Le visite comprendono anche i livelli precedenti.
struct Inquiry {
    int depth;
    std::size_t index;
    Move move;
    Window window;
    Interval before;
    QuestionKind kind;
    int previousUpper;
    std::uint64_t spent, limit;
    Clock::time_point deadline;
    bool operator==(const Inquiry&) const = default;
};

struct Answer {
    std::optional<int> value;
    std::optional<Bound> bound;
    std::uint64_t cost;
    Halt interrupted;
    bool operator==(const Answer&) const = default;
};

// Viste valide per la sola chiamata. Il risolutore non salva stati passati.
struct Inspection {
    std::function<void(const Inquiry&, std::span<const detail::Candidate>, const Board&,
                       const detail::Table&)> before;
    std::function<void(const Inquiry&, const Answer&, Interval)> after;
};

}  // namespace chess
