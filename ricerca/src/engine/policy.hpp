#pragma once

#include "types.hpp"

namespace chess::detail {

// Parametri immutabili per l'iterazione corrente. L'unico punto di
// attivazione degli esperimenti storici e' la configurazione alla radice.
struct Policy {
    bool threshold, pvs, saveUpper, useUpper, confirm, defenses;
};

constexpr Policy policy(SearchMode mode, int depth) {
    const bool pvs = mode == SearchMode::PVS;
    const bool u3 = mode == SearchMode::SogliaU3;
    const bool confirm = mode == SearchMode::SogliaConferma;
    return {usesThreshold(mode), pvs, u3 && depth == 3, u3 && depth == 4,
            confirm && depth == 4, (pvs || confirm) && depth == 4};
}

}  // namespace chess::detail
