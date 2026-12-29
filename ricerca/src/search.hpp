#pragma once

#include "engine/evaluation.hpp"
#include "engine/evidence.hpp"
#include "engine/verification.hpp"
#include "engine/profile.hpp"

namespace chess {

class Search {
public:
    explicit Search(std::size_t bytes = TableBytes);
    using Listener = std::function<void(const Report&)>;
    using Observer = std::function<void(const Question&)>;
    using RootObserver = std::function<void(int, Move, Interval, int)>;
    using DefenseObserver = std::function<void(const DefenseTrace&)>;
    using ProfileObserver = std::function<void(const Profile&)>;
    Report run(Board pos, Limits limits, const std::atomic_bool& stop,
               Listener listener = {}, Observer observer = {}, RootObserver rootObserver = {},
               DefenseObserver defenseObserver = {}, Inspection inspection = {},
               ProfileObserver profiler = {}, RootEvidence* evidence = nullptr);
    std::size_t bytes() const { return table_.bytes(); }

private:
    detail::Table table_;
};

}  // namespace chess
