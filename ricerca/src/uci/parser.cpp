#include "parser.hpp"

#include <algorithm>
#include <charconv>
#include <istream>
#include <stdexcept>

namespace chess::uci {

Board readPosition(std::istream& in) {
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

Request readGo(std::istream& in, bool white, const Options& options) {
    Request req;
    req.limits.mode = options.mode;
    req.limits.reuseDefense = options.reuseDefense;
    req.limits.profile = options.profile;
    req.trace = options.trace;
    long long remain = -1, increment = 0, movetime = -1, moves = 30;
    bool clockFields = false, explicitLimit = false;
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
        if (key == "depth" || key == "nodes" || key == "movetime") {
            // Anche un limite uguale al valore predefinito e' esplicito.
            explicitLimit = true;
            if (key == "depth") req.limits.depth = static_cast<int>(std::clamp<long long>(n, 1, MaxDepth));
            else if (key == "nodes") req.limits.nodes = number;
            else movetime = n;
            continue;
        }
        clockFields = true;
        if (key == "movestogo") moves = std::max(n, 1LL);
        else if (key == "wtime" || key == "btime") {
            if (key == (white ? "wtime" : "btime")) remain = n;
        } else if (key == "winc" || key == "binc") {
            if (key == (white ? "winc" : "binc")) increment = n;
        } else {
            // Ignorare un limite non implementato puo' avviare una ricerca illimitata.
            throw std::invalid_argument("parametro go non supportato " + key);
        }
    }
    if (!req.infinite) {
        // Il tempo del lato al tratto puo' arrivare per ultimo. Zero e' valido.
        if (clockFields && remain < 0 && !explicitLimit)
            throw std::invalid_argument("orologio mancante per il lato al tratto");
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

}  // namespace chess::uci
