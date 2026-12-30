// IA-01. Un processo, un thread, due visite senza stato condiviso.
#include "board.hpp"

#include <algorithm>
#include <chrono>
#include <cmath>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <utility>
#include <vector>

namespace {
using namespace chess;
using namespace chess::position;
using Clock = std::chrono::steady_clock;
constexpr int budget = 16384;

void require(bool ok) {
    if (!ok) throw std::runtime_error("Dati o invarianti non validi");
}

int king(const Board& b) {
    for (int i = 0; i < 64; ++i)
        if (b.piece(i) == colored('k', !b.white())) return i;
    throw std::logic_error("Re assente");
}

// Raggio sulla sola posizione corrente. Nessuna scacchiera ipotetica.
int ray(int a, int z) {
    const int dx = file(z) - file(a), dy = rank(z) - rank(a);
    if (dx && dy && std::abs(dx) != std::abs(dy)) return 0;
    return (dx > 0) - (dx < 0) + 8 * ((dy > 0) - (dy < 0));
}

bool slider(char type, int step) {
    const int s = std::abs(step);
    return type == 'q' || type == (s == 1 || s == 8 ? 'r' : 'b');
}

bool covers(const Board& b, int a, char type, int z, bool white) {
    const int x = std::abs(file(a) - file(z)), y = rank(z) - rank(a);
    if (type == 'p') return x == 1 && y == (white ? 1 : -1);
    if (type == 'n') return x * std::abs(y) == 2;
    if (type == 'k') return std::max(x, std::abs(y)) == 1;
    const int s = ray(a, z);
    if (!s || !slider(type, s)) return false;
    for (int i = a + s; i != z; i += s)
        if (b.piece(i) != '.') return false;
    return true;
}

// Maggiorante geometrico. Tiene anche le scoperte, gli arrocchi e l'EP.
// Se il pezzo stesso ostruiva un raggio diretto del suo stesso tipo
// avrebbe già dato scacco. Le promozioni sono sempre ammesse al controllo.
bool possible(const Board& b, Move m, int k) {
    const char t = kind(b.piece(m.from));
    if (m.promotion || (t == 'k' && std::abs(m.to - m.from) == 2) ||
        (t == 'p' && b.piece(m.to) == '.' && file(m.from) != file(m.to))) return true;
    if (covers(b, m.to, t, k, b.white())) return true;
    const int s = ray(k, m.from);
    if (!s) return false;
    for (int i = k + s; i != m.from; i += s)
        if (b.piece(i) != '.') return false;
    for (int i = m.from + s; i >= 0 && i < 64 && ray(k, i) == s; i += s) {
        const char p = b.piece(i);
        if (p != '.') return mine(p, b.white()) && slider(kind(p), s);
    }
    return false;
}

struct Zone {
    std::vector<int> ring, heavy;
    Zone() = default;
    explicit Zone(const Board& b, int k) {
        for (int i = 0; i < 64; ++i) {
            if (covers(b, k, 'k', i, b.white())) ring.push_back(i);
            const char p = b.piece(i);
            if (mine(p, b.white()) && (kind(p) == 'q' || kind(p) == 'r')) heavy.push_back(i);
        }
    }

    // Sulla posizione già addebitata, conta gli appoggi nella corona,
    // le case libere coperte e le batterie create con donna o torre.
    int score(const Board& b, Move m) const {
        int points = 0;
        for (int z : ring) {
            const char t = kind(b.piece(m.to));
            const bool hit = covers(b, m.to, t, z, !b.white());
            if (hit) points += (b.piece(z) == '.' ? 3 : 2);
            for (int h : heavy) {
                if (h == m.from || !covers(b, h, kind(b.piece(h)), z, !b.white())) continue;
                if (hit) points += 6;
                // La partenza ha sgombrato il segmento tra h e z.
                if (ray(h, m.from) == ray(h, z) && ray(m.from, z) == ray(h, z)) points += 7;
            }
        }
        return points;
    }
};

struct Proof {
    Move m;
    std::vector<std::pair<Move, Proof>> d;
};

struct Candidate { Move m; int priority; bool quiet; };
using Moves = std::vector<Move>;
struct Limit {};
struct Search {
    Board board;
    int left, nodes = 0, order = 0;
    void enter(Move m, bool sorting = false) {
        if (nodes == left) throw Limit{};
        ++nodes;
        if (sorting) ++order;
        board.make(m);
    }

    bool defend(int depth, bool spare, Proof& proof) {
        auto moves = board.legal();
        const auto result = board.result(moves);
        if (result == Result::Mate) return true;
        if (result != Result::Ongoing || board.claimable() || depth == 1) return false;
        // Due partizioni stabili. Nessuna esclusione, basta una confutazione.
        auto first = std::stable_partition(moves.begin(), moves.end(),
            [&](Move m) { return board.isCapture(m) || m.promotion; });
        std::stable_partition(first, moves.end(),
            [&](Move m) { return kind(board.piece(m.from)) == 'k'; });
        for (Move d : moves) {
            enter(d);
            Proof child;
            const bool won = attack(depth - 1, spare, child);
            board.undo();
            if (!won) return false;
            proof.d.emplace_back(d, std::move(child));
        }
        return true;
    }

    bool attack(int depth, bool spare, Proof& proof) {
        const auto moves = board.legal();
        if (board.result(moves) != Result::Ongoing || board.claimable()) return false;
        const int k = king(board);
        const bool prepare = spare && depth > 1;
        const Zone zone = prepare ? Zone(board, k) : Zone{};
        std::vector<Candidate> list;
        for (Move m : moves) {
            const bool take = board.isCapture(m), forcing = take || m.promotion;
            const bool checkable = possible(board, m, k);
            if (!checkable && (depth == 1 || (!forcing && !prepare))) continue;
            bool check = false;
            int score = 0;
            if (checkable || !forcing) {
                enter(m, true);
                check = board.inCheck();
                if (check && board.legal().empty()) {
                    board.undo();
                    proof.m = m;
                    return true; // Precedenza assoluta al matto immediato.
                }
                if (!check && !forcing && prepare) score = zone.score(board, m);
                board.undo();
            }
            if (depth == 1) continue;
            if (check || forcing)
                list.push_back({m, 1000 + 4 * check + 2 * bool(m.promotion) + take, false});
            else if (score > 0) list.push_back({m, score, true});
        }
        std::stable_sort(list.begin(), list.end(), [](const auto& a, const auto& b) {
            return a.priority > b.priority;
        });
        int quiets = 0;
        for (auto c : list) {
            if (c.quiet && ++quiets > 6) break;
            enter(c.m);
            Proof next{c.m, {}};
            const bool won = defend(depth, spare && !c.quiet, next);
            board.undo();
            if (won) {
                proof = std::move(next);
                return true;
            }
        }
        return false;
    }
};

struct Output {
    int nodes, order;
    long long ns;
    bool limit = false, won = false;
    Proof proof;
};

Output run(const Board& b, Move a, bool prep, int cap = budget) {
    auto begin = Clock::now();
    Output out{};
    {
        Search s{b, cap};
        try {
            s.enter(a);
            out.won = s.attack(3, prep, out.proof);
        } catch (Limit) {
            out.limit = true;
        }
        out.nodes = s.nodes;
        out.order = s.order;
    }
    out.ns = std::chrono::duration_cast<std::chrono::nanoseconds>(Clock::now() - begin).count();
    return out;
}

void emit(const Proof& p) {
    std::cout << "{\"m\":\"" << p.m.uci() << "\",\"d\":[";
    bool first = true;
    for (const auto& [m, sub] : p.d) {
        if (!first) std::cout << ',';
        first = false;
        std::cout << "{\"m\":\"" << m.uci() << "\",\"p\":";
        emit(sub);
        std::cout << '}';
    }
    std::cout << "]}";
}

void emit(const Output& o) {
    std::cout << "{\"nodi\":" << o.nodes << ",\"ordinamento\":" << o.order
              << ",\"ns\":" << o.ns << ",\"limite\":" << (o.limit ? "true" : "false")
              << ",\"prova\":";
    if (o.won) emit(o.proof);
    else std::cout << "null";
    std::cout << '}';
}

Move find(Board& b, const std::string& uci) {
    for (Move m : b.legal()) if (m.uci() == uci) return m;
    throw std::runtime_error("Mossa illegale");
}

void testChecks(Board& b, int depth) {
    const int k = king(b);
    for (Move m : b.legal()) {
        const bool ok = possible(b, m, k);
        b.make(m);
        require(ok || !b.inCheck());
        if (depth > 1) testChecks(b, depth - 1);
        b.undo();
    }
}

void test() {
    Board b;
    testChecks(b, 3);
    for (auto fen : {"8/8/8/R3Pp1k/8/8/8/K7 w - f6 0 2", "5k2/8/8/8/8/8/8/4K2R w K - 0 1",
                     "4k3/8/8/8/8/8/2p5/K7 b - - 0 1", "4k3/8/8/8/8/4N3/8/K3R3 w - - 0 1",
                     "3k4/1P6/8/8/1B6/8/8/4K3 w - - 0 1", "R6r/2p5/1n1k4/8/4N3/8/2K5/8 b - - 0 2"}) {
        Board p(fen);
        testChecks(p, 3);
    }
    require(b.play("f2f3") && b.play("e7e5"));
    const auto key = b.historyKey();
    for (bool prep : {false, true}) {
        auto a = find(b, "g2g4");
        auto win = run(b, a, prep);
        require(win.won && win.proof.m.uci() == "d8h4" && win.proof.d.empty());
        require(win.nodes == 1 + win.order && win.order >= 1 && !win.limit);
        auto cut = run(b, a, prep, win.nodes - 1);
        require(cut.nodes == win.nodes - 1 && cut.limit && !cut.won);
        require(b.historyKey() == key);
    }
    Board repeated;
    for (auto u : {"g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1"}) require(repeated.play(u));
    auto draw = run(repeated, find(repeated, "f6g8"), true);
    require(!draw.won && draw.nodes == 1);
    for (bool prep : {false, true}) {
        Proof p;
        Search quiet{Board("7k/8/5K2/8/8/8/8/3Q4 w - - 0 1"), budget};
        require(quiet.attack(2, prep, p) == prep);
        Search mate{Board("7k/8/5KQ1/8/8/8/8/8 w - - 99 1"), budget};
        require(mate.attack(1, prep, p));
        Search fifty{Board("7k/8/5KQ1/8/8/8/8/8 w - - 100 1"), budget};
        require(!fifty.attack(1, prep, p));
    }
    std::cout << "OK verifica IA-01\n";
}
}  // namespace

int main(int argc, char** argv) try {
    if (argc == 2 && std::string(argv[1]) == "--test") { test(); return 0; }
    require(argc == 1);
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);
    std::string line;
    bool reverse = false;
    while (std::getline(std::cin, line)) {
        std::istringstream input(line);
        std::string a, m;
        int n = 0;
        require(bool(input >> n >> a) && n == budget);
        Board b;
        while (input >> m) require(b.play(m));
        require(b.result(b.legal()) == Result::Ongoing && !b.claimable());
        const Move move = find(b, a);
        Output f{}, p{};
        if (reverse) p = run(b, move, true);
        f = run(b, move, false);
        if (!reverse) p = run(b, move, true);
        reverse = !reverse;
        std::cout << "{\"F\":";
        emit(f);
        std::cout << ",\"P\":";
        emit(p);
        std::cout << "}\n";
    }
    require(std::cin.eof());
} catch (const std::exception& e) {
    std::cerr << e.what() << '\n';
    return 1;
}