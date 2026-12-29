#pragma once

#include <iosfwd>

namespace chess::uci {

void serve(std::istream& commands, std::ostream& responses, bool evidence = false);

}  // namespace chess::uci
