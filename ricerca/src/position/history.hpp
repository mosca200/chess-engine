#pragma once

#include <cstddef>
#include <cstdint>

namespace chess::position {

// Parte dello stato ripristinata da undo. La chiave di ripetizione dipende
// dalla posizione corrente. Quella di ricerca include storia e contatore.
struct History {
    std::uint64_t placement = 0;
    std::uint64_t key = 0;
    std::uint64_t sum = 0;
    std::size_t reversibleStart = 0;

    void replace(int sq, char from, char to) {
        placement ^= pieceKey(sq, from) ^ pieceKey(sq, to);
    }

    void record(bool white, int rights, int epFile, bool reset, std::size_t ply) {
        key = placement ^ mix(rights) ^ (white ? mix(16) : 0);
        if (epFile >= 0) key ^= mix(32 + epFile);
        if (reset) {
            reversibleStart = ply;
            sum = 0;
        }
        // La somma conserva anche le occorrenze pari della stessa posizione.
        sum += mix(key);
    }

    std::uint64_t searchKey(int halfmove) const { return mix(sum) ^ mix(halfmove) ^ key; }

private:
    // SplitMix64 per valori Zobrist riproducibili.
    static constexpr std::uint64_t mix(std::uint64_t v) {
        v += 0x9e3779b97f4a7c15ULL;
        v = (v ^ (v >> 30)) * 0xbf58476d1ce4e5b9ULL;
        v = (v ^ (v >> 27)) * 0x94d049bb133111ebULL;
        return v ^ (v >> 31);
    }

    static constexpr std::uint64_t pieceKey(int sq, char c) {
        return c == '.' ? 0 : mix(64 * c + sq);
    }
};

}  // namespace chess::position
