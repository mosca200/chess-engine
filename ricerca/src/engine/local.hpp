#pragma once

#include "budget.hpp"
#include "meter.hpp"
#include "defense.hpp"
#include "search.hpp"

namespace chess::detail {

// Un risolutore per livello, indipendente dalla scelta della domanda.
// La stessa discesa serve anche a PVS. Un risultato numerico e' valido
// soltanto se nessun ingresso e' stato interrotto.
class Local {
public:
    Table& table;
    Budget& budget;
    Report& info;
    Meter* const meter;
    RootEvidence* evidence = nullptr;

    Local(Table& tt, Budget& clock, bool pvs, bool defenses,
          const Search::DefenseObserver& observer, Meter* timings)
        : table(tt), budget(clock), info(clock.report), meter(timings), usePvs(pvs),
          trackReplies(defenses && (clock.limits.reuseDefense || observer)), defenseObserver(observer) {}

    template<bool profile>
    int staticValue(const Board& pos, int depth) {
        ++info.evaluations;
        if constexpr (profile) return meter->evaluatePosition(pos, depth);
        else return evaluate(pos);
    }

    int full(Board& pos, int depth, Move& choice);
    Answer verify(Board& pos, const Inquiry& q, Refutation& last, std::uint64_t root);

private:
    const bool usePvs, trackReplies;
    const Search::DefenseObserver& defenseObserver;
    bool aborted() const { return info.halt != Halt::None; }

    struct Exchange {
        Move suggestion, cutoff;
        DefenseTrace* trace = nullptr;
    };

    template<bool profile>
    int descend(Board& pos, int depth, int ply, int alpha, int beta, Move candidate,
                Refutation& last, std::uint64_t parent);
    template<bool profile>
    int visit(Board& pos, int depth, int ply, int alpha, int beta, Move& choice,
              Exchange* exchange = nullptr);
    template<bool profile>
    int searchMove(Board& child, int depth, int ply, int alpha, int beta, Move move,
                   Refutation& last, std::uint64_t parent, bool first);
    template<bool profile>
    void quiescence(Board& pos, std::vector<Move>& moves, int& best, int beta);
};

}  // namespace chess::detail
