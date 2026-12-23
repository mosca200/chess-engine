#include "search.hpp"

#include <algorithm>
#include <charconv>
#include <cctype>
#include <cstdlib>
#include <iostream>
#include <mutex>
#include <optional>
#include <sstream>
#include <stdexcept>
#include <thread>
#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <psapi.h>
#endif

namespace {
using namespace chess;
using namespace std::chrono_literals;
std::mutex output;

template<class... Args>
void send(const Args&... args) {
    std::ostringstream line;
    (line << ... << args);
    std::lock_guard lock(output);
    std::cout << line.str() << std::endl;
}

std::size_t peakBytes() {
#ifdef _WIN32
    PROCESS_MEMORY_COUNTERS counters{};
    if (GetProcessMemoryInfo(GetCurrentProcess(), &counters, sizeof(counters)))
        return counters.PeakWorkingSetSize;
#endif
    return 0;
}

const char* modeName(SearchMode mode) {
    switch (mode) {
        case SearchMode::AlphaBeta: return "AlphaBeta";
        case SearchMode::PVS: return "PVS";
        case SearchMode::Soglia: return "Soglia";
        case SearchMode::SogliaU3: return "SogliaU3";
        case SearchMode::SogliaConferma: return "SogliaConferma";
    }
    return "";
}

void iteration(const Report& r, SearchMode mode) {
    const auto bounds = r.interval;
    if (usesThreshold(mode))
        send("info string interval depth ", r.depth, " lower ", bounds.lower, " upper ", bounds.upper);
    std::ostringstream line;
    line << "info depth " << r.depth;
    // Per una mossa obbligata puo' mancare qualunque informazione sul valore.
    // Se L e' ancora nell'estremo di matto negativo, preferisci U se utile.
    if (bounds != Interval{}) {
        const bool upper = !bounds.exact() && bounds.lower <= -Mate + MaxPly &&
                           bounds.upper < Interval{}.upper;
        const int score = upper ? bounds.upper : bounds.lower;
        if (std::abs(score) >= Mate - MaxPly) {
            const int moves = (Mate - std::abs(score) + 1) / 2;
            line << " score mate " << (score < 0 ? -moves : moves);
        } else {
            line << " score cp " << score;
        }
        if (!bounds.exact()) line << (upper ? " upperbound" : " lowerbound");
    }
    send(line.str(), " nodes ", r.nodes, " time ", r.ms, " pv ", r.best.uci());
}

Board position(std::istringstream& in) {
    std::string type, token;
    in >> type;
    Board pos;
    if (type == "fen") {
        std::string fen;
        for (int i = 0; i < 6; ++i) {
            if (!(in >> token)) throw std::invalid_argument("FEN incompleta");
            fen += token + " ";
        }
        pos = Board(fen);
    } else if (type != "startpos") {
        throw std::invalid_argument("posizione mancante");
    }
    if (in >> token) {
        if (token != "moves") throw std::invalid_argument("atteso moves");
        while (in >> token)
            if (!pos.play(token)) throw std::invalid_argument("mossa illegale " + token);
    }
    return pos;
}

struct Request {
    Limits limits;
    bool infinite = false;
    bool trace = false;
};

void setOption(std::istringstream& in, SearchMode& mode, bool& trace, bool& reuseDefense) {
    std::string nameTag, name, valueTag, value, extra;
    if (!(in >> nameTag >> name >> valueTag >> value) || in >> extra)
        throw std::invalid_argument("setoption non valido");
    for (auto* token : {&nameTag, &name, &valueTag, &value})
        for (char& c : *token) c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
    if (nameTag != "name" || valueTag != "value")
        throw std::invalid_argument("opzione sconosciuta");
    if (name == "tracequestions" || name == "reusedefense") {
        if (value != "true" && value != "false")
            throw std::invalid_argument(name == "tracequestions" ? "TraceQuestions richiede true o false"
                                                                : "ReuseDefense richiede true o false");
        (name == "tracequestions" ? trace : reuseDefense) = value == "true";
        return;
    }
    if (name != "searchmode") throw std::invalid_argument("opzione sconosciuta");
    if (value == "alphabeta") mode = SearchMode::AlphaBeta;
    else if (value == "pvs") mode = SearchMode::PVS;
    else if (value == "soglia") mode = SearchMode::Soglia;
    else if (value == "sogliau3") mode = SearchMode::SogliaU3;
    else if (value == "sogliaconferma") mode = SearchMode::SogliaConferma;
    else throw std::invalid_argument("SearchMode richiede AlphaBeta, PVS, Soglia, SogliaU3 o SogliaConferma");
}

Request readGo(std::istringstream& in, bool white) {
    Request req;
    long long remain = -1, increment = 0, movetime = -1, moves = 30;
    std::string key, arg;
    while (in >> key) {
        if (key == "infinite") {
            req.infinite = true;
            continue;
        }
        if (!(in >> arg)) throw std::invalid_argument("parametro mancante per " + key);
        std::uint64_t number;
        const auto end = arg.data() + arg.size();
        auto [ptr, error] = std::from_chars(arg.data(), end, number);
        if (error != std::errc{} || ptr != end)
            throw std::invalid_argument("parametro non valido per " + key);
        const long long n = std::min<std::uint64_t>(number, 0x7fffffff);
        if (key == "depth") req.limits.depth = static_cast<int>(std::clamp<long long>(n, 1, MaxDepth));
        else if (key == "nodes") req.limits.nodes = number;
        else if (key == "movetime") movetime = n;
        else if (key == "movestogo") moves = std::max(n, 1LL);
        else if (key == (white ? "wtime" : "btime")) remain = n;
        else if (key == (white ? "winc" : "binc")) increment = n;
    }
    if (!req.infinite) {
        if (remain >= 0) {
            const auto reserve = std::min(50LL, 2 + remain / 20);
            const auto available = std::max(0LL, remain - reserve);
            const auto budget = std::min(available, available / moves + increment * 3 / 4);
            movetime = movetime < 0 ? budget : std::min(movetime, budget);
        }
        if (movetime >= 0) {
            const auto margin = std::min(3LL, 1 + movetime / 25);
            req.limits.deadline = req.limits.start +
                                  std::chrono::milliseconds(std::max(0LL, movetime - margin));
        }
    }
    return req;
}

const char* reason(Result result) {
    switch (result) {
        case Result::Mate: return "checkmate";
        case Result::Stalemate: return "stalemate";
        case Result::Dead: return "dead position";
        case Result::Fivefold: return "fivefold repetition";
        case Result::SeventyFive: return "75 moves";
        default: return "";
    }
}

class Session {
    std::optional<Board> board_{std::in_place};
    Search search_;
    SearchMode mode_ = SearchMode::AlphaBeta;
    bool trace_ = false;
    bool reuseDefense_ = false;
    std::thread worker_;
    std::atomic_bool stop_{false};

    void finish() {
        stop_.store(true, std::memory_order_relaxed);
        if (worker_.joinable()) worker_.join();
    }

    void think(Request req) {
        Search::Observer question;
        Search::RootObserver initial;
        Search::DefenseObserver defense;
        if (req.trace) {
            initial = [](int depth, Move move, Interval bounds, int u3) {
                if (depth == 3 || depth == 4)
                    send("info string candidate ", depth, " ", move.uci(), " ", bounds.lower,
                         " ", bounds.upper, " ", u3);
            };
            question = [](const Question& q) {
                if (q.depth == 3 || q.depth == 4)
                    send("info string question ", q.depth, " ", q.move.uci(), " ", q.threshold,
                         " ", q.value, " ", static_cast<int>(q.kind), " ", q.previousUpper, " ", q.nodes);
            };
            defense = [](const DefenseTrace& e) {
                send("info string defense ", e.parent, " ", e.start, " ", e.nodes, " ", e.ply,
                     " ", e.alpha, " ", e.beta, " ", e.value, " ", e.candidate.uci(), " ", e.source.uci(),
                     " ", e.reply.uci(), " ", e.tt.uci(), " ", e.cutoff.uci(), " ", static_cast<int>(e.exit),
                     " ", e.before, " ", e.after, " ", e.capture, " ", e.cutCapture,
                     " ", e.attemptStart, " ", e.attemptNodes, " ", e.attemptScore);
            };
        }
        Report r = search_.run(*board_, req.limits, stop_, [&](const Report& level) {
            iteration(level, req.limits.mode);
        }, question, initial, defense);
        if (req.infinite)
            while (!stop_.load(std::memory_order_relaxed)) std::this_thread::sleep_for(1ms);
        if (r.plyLimit) send("info string limite di sicurezza raggiunto, iterazione scartata");
        if (r.interrupted != PvsStep::None)
            send("info string pvs interrupted ", r.interrupted == PvsStep::Probe ? "probe" : "research");
        if (r.terminal != Result::Ongoing) send("info string terminal ", reason(r.terminal));
        else if (board_->claimable()) send("info string draw claim available now");
        else {
            Board after = *board_;
            after.make(r.best);
            if (after.claimable()) send("info string draw claim available with ", r.best.uci());
        }
        send("info string total nodes ", r.nodes, " qnodes ", r.qnodes, " time ", r.ms,
             " tthits ", r.hits, " ttbytes ", search_.bytes(), " peakbytes ", peakBytes(),
             " mode ", modeName(req.limits.mode), " probes ", r.probes, " researches ", r.researches,
             " evaluations ", r.evaluations, " decisions ", r.depth, " open ", r.openDecisions,
             " questions ", r.questions, " interrupted ", r.interruptedQuestions);
        send("bestmove ", r.best.uci());
    }

public:
    ~Session() { finish(); }
    void loop() {
        std::string line, cmd;
        while (std::getline(std::cin, line)) {
            std::istringstream in(line);
            if (!(in >> cmd)) continue;
            try {
                if (cmd == "uci") {
                    send("id name Ricerca 0.1");
                    send("id author Progetto Ricerca");
                    send("option name SearchMode type combo default AlphaBeta var AlphaBeta var PVS var Soglia var SogliaU3 var SogliaConferma");
                    send("option name TraceQuestions type check default false");
                    send("option name ReuseDefense type check default false");
                    send("uciok");
                } else if (cmd == "setoption") {
                    setOption(in, mode_, trace_, reuseDefense_);
                } else if (cmd == "isready") {
                    send("readyok");
                } else if (cmd == "stop") {
                    finish();
                } else if (cmd == "quit") {
                    break;
                } else if (cmd == "ucinewgame") {
                    finish();
                    board_.emplace();
                } else if (cmd == "position") {
                    finish();
                    // Un errore di parsing invalida anche la posizione precedente.
                    board_.reset();
                    board_ = position(in);
                } else if (cmd == "go") {
                    finish();
                    if (!board_) {
                        send("info string errore go rifiutato: inviare un comando position valido");
                        send("bestmove 0000");
                        continue;
                    }
                    auto req = readGo(in, board_->white());
                    // Solo il thread UCI legge mode_. Ogni go ne riceve una copia.
                    req.limits.mode = mode_;
                    req.limits.reuseDefense = reuseDefense_;
                    req.trace = trace_;
                    stop_.store(false, std::memory_order_relaxed);
                    // Budget utile nullo: la sola riserva legale non richiede
                    // il costo di creazione e schedulazione di un thread.
                    if (!req.infinite && (req.limits.nodes == 0 || req.limits.deadline <= Clock::now()))
                        think(req);
                    else
                        worker_ = std::thread(&Session::think, this, req);
                }
            } catch (const std::invalid_argument& error) {
                send("info string errore ", error.what());
                // Anche un go rifiutato dal parser deve sbloccare il client.
                if (cmd == "go") send("bestmove 0000");
            }
        }
    }
};
}  // namespace

int main() {
    std::cin.tie(nullptr);
    Session session;
    session.loop();
}
