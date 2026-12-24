#pragma once

#include "types.hpp"

#include <algorithm>
#include <optional>

namespace chess::detail {

class Table {
    struct Entry {
        std::uint64_t key, history;
        Move move;
        std::uint32_t generation;
        int score;
        std::uint16_t depth;
        Bound bound;
        bool operator==(const Entry&) const = default;
    };
    static_assert(sizeof(Entry) == 40, "Cambierebbe il numero di voci della TT");

    std::vector<Entry> slots_;
    std::uint32_t generation_ = 0;

    // In tabella la distanza del matto parte dal nodo, in ricerca dalla radice.
    static int adjustMate(int score, int shift) {
        if (score >= Mate - MaxPly) return score + shift;
        if (score <= -Mate + MaxPly) return score - shift;
        return score;
    }

public:
    explicit Table(std::size_t bytes) : slots_(bytes / sizeof(Entry)) {}
    std::size_t bytes() const { return slots_.size() * sizeof(Entry); }
    bool operator==(const Table&) const = default;  // Prova di parita' prima della scelta.

    void beginSearch() {
        if (++generation_ == 0) {
            std::fill(slots_.begin(), slots_.end(), Entry{});
            ++generation_;
        }
    }

    struct Probe {
        Entry* slot = nullptr;
        Move hint;                  // L'ordinatore lo confronta solo con mosse legali.
        std::optional<int> score;   // Valido solo per questa finestra e storia.
    };

    Probe probe(const Board& pos, int depth, int ply, Window window) {
        Probe result;
        if (slots_.empty()) return result;
        auto& e = slots_[pos.key() % slots_.size()];
        result.slot = &e;
        if (e.generation != generation_ || e.key != pos.key()) return result;
        result.hint = e.move;
        if (!ply || e.depth != depth || e.history != pos.historyKey()) return result;
        const int score = adjustMate(e.score, -ply);
        if (e.bound == Bound::Exact || (e.bound == Bound::Lower && score >= window.beta) ||
            (e.bound == Bound::Upper && score <= window.alpha))
            result.score = score;
        return result;
    }

    void store(Probe place, const Board& pos, int depth, int ply, Window original, Move move, int score) {
        if (place.slot) *place.slot = {pos.key(), pos.historyKey(), move, generation_, adjustMate(score, ply),
                                      static_cast<std::uint16_t>(depth), original.type(score)};
    }
};

}  // namespace chess::detail
