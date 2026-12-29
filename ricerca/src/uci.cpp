#include "uci/session.hpp"

#include <iostream>
#include <string_view>

int main(int argc, char** argv) {
    std::cin.tie(nullptr);
    const bool evidence = argc == 2 && std::string_view(argv[1]) == "--p02-03";
    chess::uci::serve(std::cin, std::cout, evidence);
}
