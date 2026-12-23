#include "search.hpp"

#include <algorithm>
#include <iostream>
#include <stdexcept>

namespace {
using namespace chess;

void check(bool ok, const std::string& msg) {
    if (!ok) throw std::runtime_error(msg);
}

bool identical(const Report& a, const Report& b) {
    return a.score == b.score && a.depth == b.depth && a.best == b.best &&
           a.nodes == b.nodes && a.qnodes == b.qnodes && a.hits == b.hits &&
           a.probes == b.probes && a.researches == b.researches && a.interrupted == b.interrupted;
}

void interruption(Search& search) {
    std::atomic_bool stop{false};
    Board pos;
    std::vector<Report> completed;
    auto reference = search.run(pos, Limits{.depth = 4}, stop,
                                [&](Report r) { completed.push_back(r); });
    check(reference.depth == 4 && completed.size() == 4 && reference.qnodes && reference.hits,
          "Profondita', quiescenza o uso della tabella");
    const auto legal = pos.legal();
    int checks = 0;
    for (std::size_t i = 0; i < completed.size(); ++i) {
        const auto& target = completed[i];
        for (auto budget : {target.nodes - 1, target.nodes, target.nodes + 1}) {
            auto r = search.run(pos, Limits{.nodes = budget}, stop);
            check(r.nodes == budget && !r.plyLimit, "Limite nodi");
            check(std::find(legal.begin(), legal.end(), r.best) != legal.end(), "Mossa illegale");
            if (i == 0 && budget < target.nodes) check(r.depth == 0, "Prima iterazione incompleta");
            else {
                const auto& expected = budget < target.nodes ? completed[i - 1] : target;
                check(r.depth == expected.depth && r.best == expected.best && r.score == expected.score,
                      "Iterazione interrotta ha alterato la decisione");
            }
            ++checks;
        }
    }
    stop = true;
    auto early = search.run(pos, Limits{}, stop);
    check(!early.nodes && !early.depth && std::find(legal.begin(), legal.end(), early.best) != legal.end(),
          "Riserva con stop preventivo");
    stop = false;
    auto again = search.run(pos, Limits{.depth = 4}, stop);
    check(identical(again, reference), "Riproducibilita' dopo interruzioni");
    auto noTT = Search(0).run(pos, Limits{.depth = 4}, stop);
    check(reference.score == noTT.score && reference.best == noTT.best && !noTT.hits,
          "Disaccordo con ricerca senza TT");
    std::cout << "Interruzioni=" << checks + 1 << " differenze=0, replica d4 identica\n";
    for (auto& r : completed)
        std::cout << "startpos d=" << r.depth << " best=" << r.best.uci() << " cp=" << r.score
                  << " nodes=" << r.nodes << " qnodes=" << r.qnodes << " tthits=" << r.hits
                  << " ms=" << r.ms << '\n';
    std::cout << "Senza TT d=4 best=" << noTT.best.uci() << " cp=" << noTT.score
              << " nodes=" << noTT.nodes << " ms=" << noTT.ms << '\n';
}

// Trova il primo budget che interrompe davvero ciascuna fase, dopo almeno
// una visita. Il test non si lega a un conteggio fisso del generatore.
void pvsCuts(Search& search, const Board& pos, int depth) {
    const std::atomic_bool stop{false};
    auto run = [&](std::uint64_t nodes) {
        return search.run(pos, Limits{.depth = depth, .nodes = nodes, .mode = SearchMode::PVS}, stop);
    };
    const auto previous = depth == 1 ? run(0) :
        search.run(pos, Limits{.depth = depth - 1, .mode = SearchMode::PVS}, stop);
    const auto full = run(Limits{}.nodes);
    check(full.depth == depth && previous.depth == depth - 1 && full.best != previous.best,
          "Serve un cambio di decisione per provare le interruzioni PVS");
    Board legal = pos;
    check(legal.play(previous.best.uci()), "Riserva o decisione precedente illegale");
    bool probe = false, research = false;
    for (auto budget = previous.nodes + 1; budget < full.nodes && !(probe && research); ++budget) {
        auto r = run(budget);
        check(r.nodes == budget && !r.plyLimit && r.depth == previous.depth &&
              r.best == previous.best && r.score == previous.score, "Decisione PVS parziale pubblicata");
        if (r.interrupted == PvsStep::None) continue;
        const bool inProbe = r.interrupted == PvsStep::Probe;
        bool& found = inProbe ? probe : research;
        if (found) continue;
        found = true;
        check(r.probes > previous.probes && (inProbe || r.researches > previous.researches),
              "Fase PVS senza visita");
        check(identical(run(budget), r), "Interruzione PVS non riproducibile");
        std::cout << "Stop PVS tt=" << (search.bytes() != 0) << " d=" << depth
                  << " fase=" << (inProbe ? "sondaggio" : "seconda-ricerca")
                  << " budget=" << budget << " nodes=" << r.nodes << " probes=" << r.probes
                  << " researches=" << r.researches << " completata=" << r.depth
                  << " mantenuta=" << r.best.uci() << " a-fine-livello=" << full.best.uci() << '\n';
    }
    check(probe && research, "Interruzioni PVS mancanti a d=" + std::to_string(depth));
    check(identical(run(full.nodes), full), "Ricerca PVS non riproducibile dopo lo stop");
}

void draws(Search& search) {
    const std::atomic_bool stop{false};
    auto go = [&](Board pos) { return search.run(pos, Limits{.depth = 2}, stop); };
    auto mate = go(Board("7k/8/5KQ1/8/8/8/8/8 w - - 149 76"));
    check(mate.score == Mate - 1 && mate.best.uci() == "g6g7", "Matto prevale sulla patta");
    auto automatic = go(Board("7k/8/5KQ1/8/8/8/8/8 w - - 150 76"));
    check(automatic.score == 0 && automatic.terminal == Result::SeventyFive, "75 mosse");
    Board pos("n6k/8/5KQ1/8/8/8/8/1N6 w - - 0 1");
    for (int i = 1; i <= 4; ++i) {
        for (auto m : {"b1c3", "a8b6", "c3b1", "b6a8"}) check(pos.play(m), m);
        const auto r = go(pos);
        if (i == 4) check(r.terminal == Result::Fivefold && r.score == 0, "Quintupla");
        else check(r.terminal == Result::Ongoing && r.score == Mate - 1, "Reclamo facoltativo");
    }
    std::cout << "Ricerca: matto preferito a reclamo, patte automatiche verificate\n";
}

}  // namespace

int main() {
    try {
        chess::Search search;
        std::cout << "Tabella byte=" << search.bytes() << '\n';
        check(search.bytes() <= (128ULL << 20), "Budget memoria");
        interruption(search);
        draws(search);
        chess::Search plain(0);
        for (auto* engine : {&search, &plain}) {
            pvsCuts(*engine, chess::Board("4q3/8/8/4k3/8/8/8/R6K w - - 0 1"), 1);
            pvsCuts(*engine, chess::Board("8/k1P5/2K5/8/8/8/8/8 w - - 0 1"), 2);
        }
        return 0;
    } catch (const std::exception& e) {
        std::cerr << "ERRORE controllo: " << e.what() << '\n';
        return 1;
    }
}
