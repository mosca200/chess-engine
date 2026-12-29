#include "session.hpp"

#include "output.hpp"
#include "parser.hpp"

#include <optional>
#include <stdexcept>
#include <thread>
#include <utility>

namespace chess::uci {
namespace {
using namespace std::chrono_literals;

class Session {
public:
    Session(std::ostream& responses, bool evidence) : out_(responses), evidence_(evidence) {}
    ~Session() { finish(); }

    void loop(std::istream& commands) {
        std::string line, cmd;
        while (std::getline(commands, line)) {
            std::istringstream in(line);
            if (!(in >> cmd)) continue;
            try {
                if (cmd == "uci") out_.hello();
                else if (cmd == "setoption") setOption(in, options_);
                else if (cmd == "isready") out_.send("readyok");
                else if (cmd == "stop") finish();
                else if (cmd == "quit") break;
                else if (cmd == "ucinewgame") {
                    finish();
                    board_.emplace();
                } else if (cmd == "position") {
                    finish();
                    // Un errore di parsing invalida anche la posizione precedente.
                    board_.reset();
                    board_ = readPosition(in);
                } else if (cmd == "go") start(in);
            } catch (const std::invalid_argument& error) {
                out_.send("info string errore ", error.what());
                // Anche un go rifiutato dal parser deve sbloccare il client.
                if (cmd == "go") out_.send("bestmove 0000");
            }
        }
    }

private:
    Output out_;
    const bool evidence_;
    std::optional<Board> board_{std::in_place};
    Search search_;
    Options options_;
    std::atomic_bool stop_{false};
    std::thread worker_;

    void finish() {
        stop_.store(true, std::memory_order_relaxed);
        if (worker_.joinable()) worker_.join();
    }

    void start(std::istream& in) {
        finish();
        if (!board_) throw std::invalid_argument("go rifiutato: inviare un comando position valido");
        // Solo il thread UCI legge options_. Ogni go ne riceve una copia.
        const auto req = readGo(in, board_->white(), options_);
        stop_.store(false, std::memory_order_relaxed);
        // Con budget nullo si puo' scegliere la riserva senza creare un thread.
        if (!req.infinite && (req.limits.nodes == 0 || req.limits.deadline <= Clock::now()))
            think(req);
        else
            worker_ = std::thread(&Session::think, this, req);
    }

    void think(Request req) {
        auto observe = out_.observers(req.limits.mode, req.trace, req.limits.profile);
        std::optional<RootEvidence> evidence;
        if (evidence_ && req.limits.mode == SearchMode::PVS) evidence.emplace();
        const auto result = search_.run(*board_, req.limits, stop_, std::move(observe.level),
                                        std::move(observe.question), std::move(observe.initial),
                                        std::move(observe.defense), Inspection{}, std::move(observe.profile),
                                        evidence ? &*evidence : nullptr);
        if (req.infinite)
            while (!stop_.load(std::memory_order_relaxed)) std::this_thread::sleep_for(1ms);
        if (evidence) out_.evidence(*evidence, result);
        out_.result(result, *board_, req.limits.mode, search_.bytes());
    }
};

}  // namespace

void serve(std::istream& commands, std::ostream& responses, bool evidence) {
    Session(responses, evidence).loop(commands);
}

}  // namespace chess::uci
