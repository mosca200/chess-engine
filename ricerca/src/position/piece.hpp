#pragma once

namespace chess::position {

// Coordinate interne da a1 = 0 a h8 = 63. '.' e' una casa libera.
constexpr int file(int sq) { return sq % 8; }
constexpr int rank(int sq) { return sq / 8; }
constexpr char kind(char c) { return c >= 'A' && c <= 'Z' ? char(c - 'A' + 'a') : c; }
constexpr char colored(char lower, bool white) { return white ? char(lower - 'a' + 'A') : lower; }
constexpr bool mine(char c, bool white) { return c != '.' && (c <= 'Z') == white; }
constexpr int pawnStep(bool white) { return white ? 8 : -8; }

}  // namespace chess::position
