#include "search.hpp"

#include <iostream>
#include <stdexcept>

using namespace chess;

static void check(bool valid, const char* message) {
    if (!valid) throw std::runtime_error(message);
}

static bool same(const Report& a, const Report& b) {
    return a.best == b.best && a.depth == b.depth && a.interval == b.interval && a.nodes == b.nodes &&
           a.qnodes == b.qnodes && a.hits == b.hits && a.evaluations == b.evaluations &&
           a.probes == b.probes && a.researches == b.researches && a.questions == b.questions &&
           a.interruptedQuestions == b.interruptedQuestions && a.openDecisions == b.openDecisions &&
           a.interrupted == b.interrupted && a.halt == b.halt && a.terminal == b.terminal &&
           a.plyLimit == b.plyLimit;
}

int main() {
    Search engine;
    std::atomic_bool stop{false};
    std::uint64_t evasions = 0, promotions = 0, captures = 0, hits = 0, staticExits = 0;
    int checked = 0;
    for (const Board& board : {Board(), Board("8/k1P5/2K5/8/8/8/8/8 w - - 0 1"),
                               Board("4q3/8/8/4k3/8/8/8/R6K w - - 0 1"),
                               Board("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1")})
        for (auto mode : {SearchMode::AlphaBeta, SearchMode::PVS, SearchMode::Soglia,
                          SearchMode::SogliaU3, SearchMode::SogliaConferma}) {
            Limits limits{.depth = 3, .mode = mode};
            std::vector<Report> reference;
            const auto baseline = engine.run(board, limits, stop, [&](const Report& r) { reference.push_back(r); },
                {}, {}, {}, {}, [](const Profile&) { throw std::runtime_error("Profilo non richiesto"); });
            for (auto setting : {ProfileMode::Summary, ProfileMode::Detail}) {
                limits.profile = setting;
                std::size_t count = 0;
                Report previous;
                auto observe = [&](const Profile& p) {
                    const auto& current = reference.at(count++);
                    const auto q = p.entries + p.recursive;
                    check(p.depth == current.depth && p.ordinary + q == current.nodes - previous.nodes &&
                          q == current.qnodes - previous.qnodes && p.qTT + p.ordinaryTT == current.hits - previous.hits,
                          "Contatori di livello");
                    check(p.qWork.evaluations + p.ordinaryWork.evaluations == current.evaluations - previous.evaluations &&
                          p.qWork.generations == q - p.qTT, "Lavoro di livello");
                    std::uint64_t sequences = 0, visits = 0;
                    for (auto [cost, n] : p.histogram) {
                        check(cost && n, "Classe vuota");
                        sequences += n;
                        visits += cost * n;
                    }
                    check(sequences == p.entries && visits == q, "Istogramma");
                    check(bool(p.example) == (p.entries && setting == ProfileMode::Detail), "Dettagli");
                    if (p.example) {
                        check(p.example->cost == p.histogram.rbegin()->first &&
                              int(p.example->path.size()) == p.depth, "Massimo");
                        Board replay = board;
                        for (auto move : p.example->path) check(replay.play(move.uci()), "Esempio illegale");
                    }
                    evasions += p.evasions;
                    promotions += p.promotions;
                    captures += p.captures;
                    staticExits += p.standPat;
                    hits += p.qTT;
                    previous = current;
                    ++checked;
                };
                const auto result = engine.run(board, limits, stop, {}, {}, {}, {}, {}, observe);
                check(count == reference.size() && same(result, baseline), "Risposta diversa dopo il profilo");
            }
        }
    check(checked == 120 && evasions && promotions && captures && hits && staticExits, "Copertura diagnostica");
    std::cout << "OK profilo, 5 metodi, 4 posizioni, 2 livelli diagnostici, " << checked
              << " iterazioni, istogrammi e percorsi rigiocati\n";
}
