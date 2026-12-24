#pragma once

#include "types.hpp"

namespace chess::detail {

// Un nodo e' consumato all'ingresso. Un limite di nodi impedisce l'ingresso
// successivo, non annulla il valore restituito dall'ultima visita.
struct Budget {
    const Limits& limits;
    const std::atomic_bool& stop;
    Report& report;

    Clock::time_point now() const {
        return limits.clock ? limits.clock(report.nodes) : Clock::now();
    }
    void timestamp() const {
        report.ms = std::chrono::duration_cast<std::chrono::milliseconds>(now() - limits.start).count();
    }
    Halt cancellation() const {
        if (stop.load(std::memory_order_relaxed)) return Halt::Stop;
        if (limits.deadline != Clock::time_point::max() && now() >= limits.deadline) return Halt::Deadline;
        return Halt::None;
    }
    bool cancelled() const {
        if (report.halt == Halt::None) report.halt = cancellation();
        return report.halt != Halt::None;
    }
    bool expired() const {
        if (report.nodes < limits.nodes) return cancelled();
        if (report.halt == Halt::None) report.halt = Halt::Nodes;
        return true;
    }
    bool enter(int ply) const {
        if (ply >= MaxPly) {
            report.plyLimit = true;
            report.halt = Halt::Safety;
            return false;
        }
        if (expired()) return false;
        ++report.nodes;
        return true;
    }
};

}  // namespace chess::detail
