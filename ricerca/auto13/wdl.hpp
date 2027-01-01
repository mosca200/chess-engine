#pragma once

#include <iosfwd>

namespace chess {
class Board;

namespace wdl {
struct Probabilities {
    double win, draw, loss;
    int score() const;
};

// La scelta vale per tutto il processo e precede la sessione UCI.
void load(const char* path);
bool active();
Probabilities predict(const Board& pos);
void batch(std::istream& in, std::ostream& out);
}  // namespace wdl
}  // namespace chess
