#pragma once

#include "search.hpp"

#include <iosfwd>
#include <string>
#include <string_view>
#include <vector>

namespace chess::uci {

// Unica configurazione della sessione. L'annuncio UCI usa gli stessi default.
struct Options {
    SearchMode mode = SearchMode::AlphaBeta;
    bool trace = false;
    bool reuseDefense = false;
    ProfileMode profile = ProfileMode::Off;
    bool operator==(const Options&) const = default;
};

std::string_view modeName(SearchMode mode);
std::vector<std::string> optionLines();
void setOption(std::istream& in, Options& options);

}  // namespace chess::uci
