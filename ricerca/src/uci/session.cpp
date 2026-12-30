#include "session.hpp"

#include "output.hpp"
#include "parser.hpp"
#include "engine/selector.hpp"
#include "engine/allocation.hpp"

#include <optional>
#include <stdexcept>
#include <thread>
#include <utility>

namespace chess::uci {
namespace {
using namespace std::chrono_literals;

class Session {
public:
    Session(std::ostream& responses, int fixed, const Advisor* advisor, bool ignore)
        : out_(responses), fixed_(fixed), advisor_(advisor), ignore_(ignore) {}
    Session(std::ostream& responses, const AllocationModel* model, bool ignore)
        : Session(responses,-1,nullptr,ignore) { allocation_=true; model_=model; }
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
                else if (cmd == "credito" && allocation_) {
                    std::int64_t n;
                    credit_.reset();
                    if (!(in >> n) || n<0 || (in >> cmd)) throw std::invalid_argument("credito non valido");
                    credit_=n;
                } else if (cmd == "ucinewgame") {
                    credit_.reset();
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
    int fixed_;
    const Advisor* advisor_;
    bool ignore_;
    bool allocation_ = false;
    const AllocationModel* model_ = nullptr;
    std::optional<std::uint64_t> credit_;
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
        if ((fixed_ >= 0 || advisor_) && req.limits.mode != SearchMode::PVS)
            throw std::invalid_argument("selettore disponibile solo in PVS");
        const auto balance=std::exchange(credit_,std::nullopt);
        if (allocation_ && (!balance || req.infinite || req.limits.mode!=SearchMode::PVS ||
            req.limits.nodes!=Quota || req.limits.depth!=MaxDepth ||
            req.limits.deadline!=Clock::time_point::max()))
            throw std::invalid_argument("attesi credito, PVS e go nodes 262144");
        stop_.store(false, std::memory_order_relaxed);
        // Con budget nullo si puo' scegliere la riserva senza creare un thread.
        if (!req.infinite && (req.limits.nodes == 0 || req.limits.deadline <= Clock::now()))
            think(req,balance.value_or(0));
        else
            worker_ = std::thread(&Session::think, this, req,balance.value_or(0));
    }

    void think(Request req, std::uint64_t credit) {
        Allocation allocation(model_,credit,ignore_);
        if (allocation_) req.limits.allocation=&allocation;
        Priority priority(fixed_, advisor_, ignore_);
        if (fixed_ >= 0 || advisor_) req.limits.priority = &priority;
        auto observe = out_.observers(req.limits.mode, req.trace, req.limits.profile);
        const auto result = search_.run(*board_, req.limits, stop_, std::move(observe.level),
                                        std::move(observe.question), std::move(observe.initial),
                                        std::move(observe.defense), Inspection{}, std::move(observe.profile));
        if (req.infinite)
            while (!stop_.load(std::memory_order_relaxed)) std::this_thread::sleep_for(1ms);
        if (req.limits.priority) out_.send("info string auto02 ", priority.trace());
        if (allocation_) out_.send("info string auto03 ", allocation.trace());
        out_.result(result, *board_, req.limits.mode, search_.bytes());
    }
};

}  // namespace

void allocate(std::istream& commands, std::ostream& responses, const AllocationModel* model, bool ignore) {
    Session(responses,model,ignore).loop(commands);
}

void serve(std::istream& commands, std::ostream& responses, int fixed, const Advisor* advisor, bool ignore) {
    Session(responses, fixed, advisor, ignore).loop(commands);
}

}  // namespace chess::uci
