#pragma once

#include "local.hpp"
#include "policy.hpp"

#include <utility>

namespace chess::detail {

// La memoria U3 vale per un solo go. Move distingue anche le promozioni.
using Previous = std::vector<std::pair<Move, int>>;

class Decision {
    Local& local;
    const Policy& policy;
    int depth;
    Previous& previous;
    const Search::Observer& observer;
    const Search::RootObserver& rootObserver;
    const Inspection& inspection;

public:
    Decision(Local& solver, const Policy& config, int level, Previous& saved,
             const Search::Observer& answers, const Search::RootObserver& candidates, const Inspection& inspect)
        : local(solver), policy(config), depth(level), previous(saved), observer(answers),
          rootObserver(candidates), inspection(inspect) {}
    Candidate run(Board& pos, std::vector<Move> legal);

private:
    std::vector<Candidate> prepare(Board& pos, std::vector<Move> legal);
    Inquiry question(const Board& pos, const Selection& selection, const Candidate* first) const;
    void apply(const Board& pos, Candidate& candidate, const Inquiry& q, const Answer& answer,
               Confirmation& confirm);
    Candidate finish(const Board& pos, Candidate best, const std::vector<Candidate>& moves);
};

}  // namespace chess::detail
