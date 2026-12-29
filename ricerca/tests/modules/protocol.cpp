#include "uci/output.hpp"
#include "uci/parser.hpp"
#include "uci/session.hpp"

#include <iostream>
#include <stdexcept>

namespace {
using namespace chess;
using namespace chess::uci;
using namespace std::chrono_literals;

void check(bool ok, const char* message) {
    if (!ok) throw std::runtime_error(message);
}

template<class F>
void rejects(F action, std::string_view expected) {
    try {
        action();
    } catch (const std::invalid_argument& error) {
        check(expected == error.what(), error.what());
        return;
    }
    throw std::runtime_error("Manca il rifiuto del comando");
}

Request go(const std::string& line, bool white = true, const Options& options = {}) {
    std::istringstream input(line);
    return readGo(input, white, options);
}

void catalog() {
    Options options;
    auto change = [&](const std::string& line) {
        std::istringstream input(line);
        setOption(input, options);
    };
    check(options.mode == SearchMode::AlphaBeta && !options.trace && !options.reuseDefense &&
          options.profile == ProfileMode::Off, "Default");
    const auto lines = optionLines();
    check(lines.at(0) == "option name SearchMode type combo default AlphaBeta var AlphaBeta var PVS var Soglia"
                         " var SogliaU3 var SogliaConferma" &&
          lines.at(1) == "option name TraceQuestions type check default false" &&
          lines.at(2) == "option name ReuseDefense type check default false" &&
          lines.at(3) == "option name ProfileSearch type combo default Off var Off var Summary var Detail" &&
          lines.size() == 4, "Catalogo UCI");
    for (const auto mode : {SearchMode::AlphaBeta, SearchMode::PVS, SearchMode::Soglia,
                            SearchMode::SogliaU3, SearchMode::SogliaConferma}) {
        change("NAME searchmode VALUE " + std::string(modeName(mode)));
        check(options.mode == mode, "Nome non reversibile");
    }
    change("name TraceQuestions value True");
    change("name ReuseDefense value TRUE");
    change("NAME profilesearch VALUE summary");
    const auto request = go("nodes 1", true, options);
    change("name ProfileSearch value Detail");
    check(options.profile == ProfileMode::Detail && request.limits.profile == ProfileMode::Summary,
          "Profilo non conservato nel go");
    change("name ProfileSearch value Off");
    check(go("depth 1", true, options).limits.profile == ProfileMode::Off, "Profilo persistente");
    change("name SearchMode value pVs");
    change("name ReuseDefense value false");
    check(request.limits.mode == SearchMode::SogliaConferma && request.trace && request.limits.reuseDefense,
          "Il go non possiede una copia delle opzioni");
    const Options saved = options;
    rejects([&] { change("name ProfileSearch value true"); }, "ProfileSearch richiede Off, Summary o Detail");
    rejects([&] { change("name ReuseDefense value 1"); }, "ReuseDefense richiede true o false");
    rejects([&] { change("name foo value true"); }, "opzione sconosciuta");
    rejects([&] { change("name SearchMode value PVS altro"); }, "setoption non valido");
    rejects([&] { change("name SearchMode value altro"); },
            "SearchMode richiede AlphaBeta, PVS, Soglia, SogliaU3 o SogliaConferma");
    check(options == saved, "Comando rifiutato ha mutato le opzioni");
}

void parser() {
    std::istringstream moves("startpos moves g1f3 g8f6 f3g1 f6g8");
    const auto board = readPosition(moves);
    check(board.key() == Board{}.key() && board.repetitions() == 2, "Storia UCI persa");
    std::istringstream promotion("fen 8/k1P5/2K5/8/8/8/8/8 w - - 0 1 moves c7c8r");
    check(readPosition(promotion).piece(58) == 'R', "Sottopromozione UCI");
    rejects([] { std::istringstream in("fen 8/8"); readPosition(in); }, "FEN incompleta");
    rejects([] { std::istringstream in("startpos e2e4"); readPosition(in); }, "atteso moves");

    const auto duration = [](const Request& req) { return req.limits.deadline - req.limits.start; };
    check(go("nodes 0").limits.nodes == 0 && go("nodes 1").limits.nodes == 1, "Nodi 0/1");
    check(go("nodes 18446744073709551615").limits.nodes == std::numeric_limits<std::uint64_t>::max(),
          "Budget troncato");
    check(go("depth 0").limits.depth == 1 && go("depth 999").limits.depth == MaxDepth, "Profondita'");
    check(duration(go("movetime 1")) == 0ms && duration(go("movetime 50")) == 47ms, "Riserva");
    const auto clock = "wtime 1200 btime 6000 winc 30 binc 0";
    check(duration(go(clock)) == 57ms && duration(go(clock, false)) == 195ms, "Orologio del lato errato");
    check(duration(go("wtime 0 winc 250")) == 0ms, "Incremento senza tempo residuo");
    const auto forever = go("movetime 10 infinite");
    check(forever.infinite && forever.limits.deadline == Clock::time_point::max(), "go infinite");
    rejects([] { go("nodes"); }, "parametro mancante per nodes");
    rejects([] { go("mate"); }, "parametro mancante per mate");
    rejects([] { go("mate xyz"); }, "parametro non valido per mate");
    rejects([] { go("mate 1"); }, "parametro go non supportato mate");
    rejects([] { go("depth 2 altro 3"); }, "parametro go non supportato altro");
    for (const auto value : {"-1", "12x", "18446744073709551616"})
        rejects([&] { go(std::string("nodes ") + value); }, "parametro non valido per nodes");
}

void clocks() {
    const auto missing = "orologio mancante per il lato al tratto";
    Options options;
    options.mode = SearchMode::PVS;
    options.trace = options.reuseDefense = true;
    options.profile = ProfileMode::Summary;
    const auto saved = options;
    for (const auto line : {"btime 1200", "winc 30", "movestogo 30", "binc 0 btime 0 movestogo 1"})
        rejects([&] { go(line, true, options); }, missing);
    for (const auto line : {"wtime 1200", "binc 30", "winc 0", "movestogo 30"})
        rejects([&] { go(line, false, options); }, missing);
    check(options == saved, "Rifiuto ha cambiato le opzioni");
    const auto budget = [](const Request& req) { return req.limits.deadline - req.limits.start; };
    check(budget(go("wtime 1200")) == 36ms && budget(go("btime 1200", false)) == 36ms,
          "Orologio del solo lato al tratto");
    check(budget(go("btime 1 wtime 0")) == 0ms && budget(go("binc 20 btime 0", false)) == 0ms,
          "Tempo residuo nullo");
    check(go("btime 1200 nodes 1").limits.nodes == 1 && go("nodes 0 winc 30").limits.nodes == 0 &&
          go("binc 30 depth 2", false).limits.depth == 2 && budget(go("movetime 50 movestogo 30")) == 47ms,
          "Limite esplicito con orologio parziale");
    check(go("nodes 18446744073709551615 btime 1").limits.nodes == std::numeric_limits<std::uint64_t>::max() &&
          go("btime 1 depth 128").limits.depth == MaxDepth, "Limite esplicito uguale al predefinito");
    const auto bare = go("");
    check(!bare.infinite && bare.limits.deadline == Clock::time_point::max() &&
          go("infinite wtime 10", false).infinite && go("movestogo 30 infinite").infinite,
          "go senza parametri o infinito");
}

void output() {
    std::ostringstream stream;
    Output out(stream);
    auto quiet = out.observers(SearchMode::PVS, false);
    check(quiet.level && !quiet.initial && !quiet.question && !quiet.defense && !quiet.profile, "Traccia inattesa");
    auto trace = out.observers(SearchMode::Soglia, true);
    check(trace.level && trace.initial && trace.question && trace.defense && !trace.profile, "Osservatori assenti");
    Report report;
    report.depth = 1;
    report.nodes = 2;
    report.best = Move{12, 28};
    report.interval = {-29998, 21};
    trace.level(report);
    report.interval = {29999, 29999};
    quiet.level(report);
    check(stream.str() ==
          "info string interval depth 1 lower -29998 upper 21\n"
          "info depth 1 score cp 21 upperbound nodes 2 time 0 pv e2e4\n"
          "info depth 1 score mate 1 nodes 2 time 0 pv e2e4\n", "Formato degli esiti");
}

void profiles() {
    std::ostringstream stream;
    Output out(stream);
    const auto summary = out.observers(SearchMode::PVS, false, ProfileMode::Summary);
    const auto detail = out.observers(SearchMode::SogliaConferma, true, ProfileMode::Detail);
    check(summary.profile && !summary.question && !summary.defense && detail.profile && detail.question,
          "Profilo e tracce non indipendenti");
    Profile p;
    p.depth = 2;
    p.ordinary = 4;
    p.entries = 3;
    p.recursive = 2;
    p.ordinaryWork = {1, 2, 3, 4, 5, 6, 7, 8};
    p.qWork = {9, 10, 11, 12, 13, 14, 15, 16};
    p.histogram = {{3, 1}, {1, 2}};
    summary.profile(p);
    p.example = Example{{Move{12, 28}, Move{52, 36}}, 3, 4};
    detail.profile(p);
    const std::string prefix =
        R"(info string profile {"depth":2,"ordinary":4,"entries":3,"recursive":2,"ordinaryTT":0,"qTT":0,)"
        R"("standPat":0,"checks":0,"evasions":0,"captures":0,"promotions":0,)"
        R"("ordinaryWork":{"generations":1,"legalMoves":2,"orders":3,"orderedMoves":4,"evaluations":5,)"
        R"("generationNs":6,"orderNs":7,"evaluationNs":8},)"
        R"("qWork":{"generations":9,"legalMoves":10,"orders":11,"orderedMoves":12,"evaluations":13,)"
        R"("generationNs":14,"orderNs":15,"evaluationNs":16},"histogram":[[1,2],[3,1]])";
    check(stream.str() == prefix + "}\n" + prefix +
          R"(,"example":{"path":["e2e4","e7e5"],"cost":3,"expanded":2,"maxPly":4}})" + "\n",
          "Formato JSON del profilo");
}

void rejectedGo() {
    // Una sola evasione legale permette di verificare che la posizione
    // rimanga disponibile anche dopo il rifiuto, senza inviarla di nuovo.
    std::istringstream input(
        "position fen 7k/7R/6K1/8/8/8/8/8 b - - 0 1\ngo mate 1\nisready\ngo nodes 0\nquit\n");
    std::ostringstream sink;
    serve(input, sink);
    const auto text = sink.str();
    check(text.starts_with("info string errore parametro go non supportato mate\nbestmove 0000\n"
                           "readyok\ninfo string total nodes 0 "), "Rifiuto di go mate 1");
    check(text.ends_with("bestmove h8g8\n") &&
          text.find("bestmove ", text.find("bestmove ") + 1) == text.rfind("bestmove "),
          "Risposta doppia o mancato recupero dopo il rifiuto");
}

void session() {
    std::istringstream input(
        "position startpos\ngo infinite\nsetoption name SearchMode value PVS\nisready\nstop\n"
        "position startpos moves e2e9\ngo nodes 0\nucinewgame\ngo nodes 0\nquit\n");
    std::ostringstream sink;
    serve(input, sink);
    const auto text = sink.str();
    check(text.find("readyok\n") < text.find("bestmove "), "isready non disponibile durante la ricerca");
    const auto first = text.find(" mode AlphaBeta ");
    const auto second = text.find("bestmove 0000\n");
    check(first < second && second < text.find(" mode PVS ") && text.find(" mode PVS ") != std::string::npos,
          "Cambio di opzione o ripartenza");
    std::istringstream lines(text);
    int replies = 0;
    for (std::string line; std::getline(lines, line);)
        if (line.starts_with("bestmove ")) ++replies;
    check(replies == 3, "Numero di risposte bestmove");
}
}  // namespace

int main() {
    try {
        catalog();
        parser();
        clocks();
        output();
        profiles();
        rejectedGo();
        session();
        std::cout << "OK catalogo, parsing, orologi, storia, limiti, osservatori, profilo JSON, formati e sessione UCI\n";
    } catch (const std::exception& error) {
        std::cerr << error.what() << '\n';
        return 1;
    }
}
