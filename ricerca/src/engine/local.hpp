#pragma once

#include "budget.hpp"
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

    Local(Table& tt, Budget& clock, bool pvs, bool defenses, const Search::DefenseObserver& observer)
        : table(tt), budget(clock), info(clock.report), usePvs(pvs),
          trackReplies(defenses && (clock.limits.reuseDefense || observer)), defenseObserver(observer) {}

    int staticValue(const Board& pos) {
        ++info.evaluations;
        return evaluate(pos);
    }

    int full(Board& pos, int depth, Move& choice) {
        return visit(pos, depth, 0, -Infinity, Infinity, choice);
    }
    Answer verify(Board& pos, const Inquiry& q, Refutation& last, std::uint64_t root);

private:
    const bool usePvs, trackReplies;
    const Search::DefenseObserver& defenseObserver;
    bool aborted() const { return info.halt != Halt::None; }

    struct Exchange {
        Move suggestion, cutoff;
        DefenseTrace* trace = nullptr;
    };

    int descend(Board& pos, int depth, int ply, int alpha, int beta, Move candidate,
                Refutation& last, std::uint64_t parent);
    int visit(Board& pos, int depth, int ply, int alpha, int beta, Move& choice,
              Exchange* exchange = nullptr);
    int searchMove(Board& child, int depth, int ply, int alpha, int beta, Move move,
                   Refutation& last, std::uint64_t parent, bool first);
    void quiescence(Board& pos, std::vector<Move>& moves, int& best, int beta);
};

}  // namespace chess::detail
