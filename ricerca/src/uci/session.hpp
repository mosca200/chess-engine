#pragma once

#include <iosfwd>

namespace chess::uci {

void serve(std::istream& commands, std::ostream& responses);

}  // namespace chess::uci
