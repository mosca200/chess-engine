#include "uci/session.hpp"

#include <iostream>

int main() {
    std::cin.tie(nullptr);
    chess::uci::serve(std::cin, std::cout);
}
