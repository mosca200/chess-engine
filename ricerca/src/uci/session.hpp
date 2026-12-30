#pragma once

#include <iosfwd>

namespace chess { struct Advisor; struct AllocationModel; }
namespace chess::uci {

void allocate(std::istream& commands, std::ostream& responses, const AllocationModel* model, bool ignore);

void serve(std::istream& commands, std::ostream& responses, int fixed = -1,
           const Advisor* advisor = nullptr, bool ignore = false);

}  // namespace chess::uci
