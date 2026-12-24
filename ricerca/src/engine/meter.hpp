#pragma once

#include "profile.hpp"
#include "order.hpp"

namespace chess::detail {

// Creato solo se richiesto. La discesa in quiescenza non cambia ramo
// finche' non ritorna al chiamante ordinario, anche con una risposta TT.
class Meter {
    const bool details;
    std::array<Move, MaxPly> path;
    int deepest = 0;

    static std::uint64_t elapsed(Clock::time_point start) {
        return std::chrono::duration_cast<std::chrono::nanoseconds>(Clock::now() - start).count();
    }

    Work& work(int depth) { return depth ? level.ordinaryWork : level.qWork; }

public:
    Profile level;
    explicit Meter(ProfileMode mode) : details(mode == ProfileMode::Detail) { level.depth = 1; }

    std::vector<Move> generate(Board& board, int depth) {
        auto& w = work(depth);
        const auto start = Clock::now();
        auto legal = board.legal();
        w.generationNs += elapsed(start);
        w.legalMoves += legal.size();
        ++w.generations;
        return legal;
    }

    void sort(const Board& board, std::vector<Move>& moves, Move hint, int depth) {
        auto& w = work(depth);
        const auto start = Clock::now();
        order(board, moves, hint);
        w.orderNs += elapsed(start);
        w.orderedMoves += moves.size();
        ++w.orders;
    }

    int evaluatePosition(const Board& board, int depth) {
        auto& w = work(depth);
        const auto start = Clock::now();
        const int score = evaluate(board);
        w.evaluationNs += elapsed(start);
        ++w.evaluations;
        return score;
    }

    void branch(int ply, Move move) {
        if (details && ply <= level.depth) path[ply - 1] = move;
    }

    void enter(int depth, int ply) {
        if (depth) ++level.ordinary;
        else if (ply == level.depth) {
            ++level.entries;
            deepest = ply;
        } else {
            ++level.recursive;
            deepest = std::max(deepest, ply);
        }
    }

    void finishSequence(std::uint64_t cost) {
        ++level.histogram[cost];
        if (details && (!level.example || cost > level.example->cost))
            level.example = Example{{path.begin(), path.begin() + level.depth}, cost, deepest};
    }
};

}  // namespace chess::detail
