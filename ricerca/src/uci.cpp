#include "engine/evaluation.hpp"
#include "uci/session.hpp"

#include <iostream>
#include <stdexcept>
#include <string_view>

namespace {
// Modalita' batch separata dal protocollo UCI. Il punteggio proviene dalla
// stessa funzione usata in ricerca ed e' sempre orientato al Bianco.
void features() {
    std::string fen;
    while (std::getline(std::cin, fen)) {
        const chess::Board pos(fen);
        const auto f = chess::whiteFeatures(pos);
        std::cout << (pos.white() ? 1 : -1) * chess::evaluate(pos) << ' ' << f.fixed;
        for (const int term : f.terms) std::cout << ' ' << term;
        std::cout << '\n';
    }
    std::cout.flush();
    if (!std::cin.eof() || !std::cout) throw std::runtime_error("errore nel lotto di FEN");
}
}  // namespace

int main(int argc, char** argv) {
    std::cin.tie(nullptr);
    try {
        int next = 1;
        if (next + 1 < argc && std::string_view(argv[next]) == "--weights") {
            chess::loadWeights(argv[next + 1]);
            next += 2;
            if (next + 1 < argc && std::string_view(argv[next]) == "--net") {
                chess::loadNetwork(argv[next + 1]);
                next += 2;
            }
        }
        if (next == argc) chess::uci::serve(std::cin, std::cout);
        else if (next + 1 == argc && std::string_view(argv[next]) == "--features") features();
        else throw std::invalid_argument("uso previsto motore [--weights file [--net file]] [--features]");
    } catch (const std::exception& e) {
        std::cerr << "Errore " << e.what() << '\n';
        return 2;
    }
}
