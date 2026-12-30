#include "engine/evaluation.hpp"
#include "uci/session.hpp"
#include "engine/selector.hpp"
#include "engine/allocation.hpp"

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
        else if (argc == next + 2 && std::string_view(argv[next]) == "--forecast")
            chess::AllocationModel(argv[next+1]).batch(std::cin,std::cout);
        else if (next == 3 && argc == 4 && std::string_view(argv[3]) == "--heuristic")
            chess::uci::allocate(std::cin,std::cout,nullptr,false);
        else if (next == 3 && argc == 5 && (std::string_view(argv[3]) == "--allocate" ||
                                           std::string_view(argv[3]) == "--advise")) {
            const chess::AllocationModel model(argv[4]);
            chess::uci::allocate(std::cin,std::cout,&model,std::string_view(argv[3])=="--advise");
        }
        else if (argc == next + 2 && std::string_view(argv[next]) == "--predict")
            chess::Advisor(argv[next+1]).batch(std::cin, std::cout);
        else if (next == 3 && argc == 5 && std::string_view(argv[next]) == "--priority") {
            std::string_view a = argv[next+1];
            if (a.size() != 1 || a.front() < '0' || a.front() > '3') throw std::invalid_argument("azione");
            chess::uci::serve(std::cin, std::cout, a.front() - '0');
        } else if (next == 3 && argc == 5 &&
                   (std::string_view(argv[next]) == "--selector" || std::string_view(argv[next]) == "--ignore")) {
            const chess::Advisor model(argv[next+1]);
            chess::uci::serve(std::cin, std::cout, -1, &model, std::string_view(argv[next]) == "--ignore");
        }
        else if (next + 1 == argc && std::string_view(argv[next]) == "--features") features();
        else throw std::invalid_argument("uso previsto motore [--weights file [--net file]] [--features]");
    } catch (const std::exception& e) {
        std::cerr << "Errore " << e.what() << '\n';
        return 2;
    }
}
