#pragma once

#include "options.hpp"

namespace chess::uci {

struct Request {
    Limits limits;
    bool infinite = false;
    bool trace = false;
};

Board readPosition(std::istream& in);
Request readGo(std::istream& in, bool white, const Options& options);

}  // namespace chess::uci
