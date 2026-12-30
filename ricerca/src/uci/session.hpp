#pragma once

#include <iosfwd>

namespace chess { struct Advisor; }
namespace chess::uci {

void serve(std::istream& commands, std::ostream& responses, int fixed = -1,
           const Advisor* advisor = nullptr, bool ignore = false);

}  // namespace chess::uci
