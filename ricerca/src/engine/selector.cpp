#include "selector.hpp"

#include <algorithm>
#include <fstream>
#include <sstream>
#include <stdexcept>

namespace chess {
Advisor::Advisor(const std::string& path) {
    std::ifstream in(path);
    std::string label;
    auto read = [&](I limit) {
        I n;
        if (!(in >> n) || n < -limit || n > limit) throw std::invalid_argument("Parametro AUTO-02");
        return n;
    };
    if (!(in >> label) || label != "ANDREA02" || read(24) != 24 || read(12) != 12)
        throw std::invalid_argument("Formato AUTO-02");
    threshold = read(1LL << 43);
    if (threshold < 0) throw std::invalid_argument("Soglia AUTO-02");
    for (auto& h : units) {
        h.bias = read(8192 * (1 + 24 * 128));
        for (auto& w : h.w) w = static_cast<int>(read(8192));
        h.v = read(8192);
    }
    bias = read(1LL << 26);
    if (in >> label) throw std::invalid_argument("Coda AUTO-02");
}

Advisor::I Advisor::score(const Signals& x) const {
    I y = bias;
    for (const auto& h : units) {
        I s = h.bias;
        for (unsigned j = 0; j < x.size(); ++j) s += h.w[j] * x[j];
        y += h.v * std::max<I>(0, s);
    }
    return y;
}

void Advisor::batch(std::istream& in, std::ostream& out) const {
    std::string line;
    while (std::getline(in, line)) {
        std::istringstream row(line);
        Signals x;
        for (int& v : x)
            if (!(row >> v) || v < -128 || v > 128) throw std::invalid_argument("Segnale AUTO-02");
        if (row >> line) throw std::invalid_argument("Troppi segnali AUTO-02");
        out << score(x) << '\n';
    }
}

namespace {
int ratio(std::uint64_t a, std::uint64_t b) {
    return static_cast<int>(std::min<std::uint64_t>(128, a * 128 / std::max<std::uint64_t>(1, b)));
}
int clip(int x) { return std::clamp(x, -128, 128); }
}

// Costi e limiti di TUTTE le mosse al primo livello idoneo. Nessun accesso
// all'azione fino a qui. Il seme esplorativo usa la chiave della posizione.
void Priority::complete(const Board& pos, const Report& r, const Limits& limits) {
    if (point.depth) return;
    if (r.nodes < minimum || r.nodes >= limits.nodes ||
        r.depth >= std::min(MaxDepth, limits.depth)) {
        levels.push_back(r);
        branches.clear();
        return;
    }
    point = r;
    const auto favourite = std::find_if(branches.begin(), branches.end(),
        [&](auto b){ return b.move == r.best; });
    if (favourite == branches.end() || !favourite->exact)
        throw std::logic_error("Prefisso PVS privo di favorita esatta");
    const auto best = *favourite;
    auto rivals = branches;
    rivals.erase(rivals.begin() + (favourite - branches.begin()));
    int changes = 0, volatileCp = 0;
    Move last = r.best;
    int score = best.value;
    for (auto it = levels.rbegin(); it != levels.rend(); ++it) {
        changes += last != it->best;
        volatileCp += std::abs(score - it->interval.lower);
        last = it->best;
        score = it->interval.lower;
    }
    const auto prev = levels.empty() ? r : levels.back();
    const auto expense = r.nodes - (levels.empty() ? 0 : prev.nodes);
    const auto remaining = limits.nodes - r.nodes;
    auto age = [&](Move m) {
        for (auto it = levels.rbegin(); it != levels.rend(); ++it)
            if (m == it->best) return r.depth - it->depth;
        return MaxDepth + 1;
    };
    auto add = [&](auto it) {
        const auto b = *it;
        const int a = static_cast<int>(offers.size()) + 1;
        const auto freq = std::count_if(levels.begin(), levels.end(),
            [&](const auto& l){ return l.best == b.move; });
        Signals x{clip(12 * r.depth), clip(3 * static_cast<int>(branches.size())),
            ratio(r.nodes, limits.nodes), ratio(expense, r.nodes), ratio(remaining, 4 * expense),
            ratio(r.qnodes, r.nodes), ratio(r.hits, r.nodes), ratio(r.researches, r.probes),
            clip(best.value / 4), clip(std::abs(best.value) / 4), clip(best.value - prev.interval.lower),
            clip(volatileCp / r.depth), ratio(changes, r.depth), 128 * (prev.best == r.best),
            ratio(best.nodes, expense), ratio(b.nodes, expense), ratio(b.nodes, best.nodes),
            clip(best.value - b.value), 128 * b.exact, clip(128 - 24 * age(b.move)),
            ratio(freq, r.depth), 128 * (a == 1), 128 * (a == 2), 128 * (a == 3)};
        const auto s = advisor ? advisor->score(x) : 0;
        offers.push_back({b.move, x, s});
        rivals.erase(it);
    };
    if (!rivals.empty()) {
        // Il piu' alto limite disponibile, a parita' il piu' costoso.
        add(std::max_element(rivals.begin(), rivals.end(), [](auto a, auto b) {
            return a.value != b.value ? a.value < b.value : a.nodes < b.nodes;
        }));
    }
    if (rivals.size() >= 2) {
        // Ultima preferenza diversa, altrimenti costo massimo.
        add(std::min_element(rivals.begin(), rivals.end(), [&](auto a, auto b) {
            const int i = age(a.move), j = age(b.move);
            return i != j ? i < j : a.nodes > b.nodes;
        }));
    }
    if (!rivals.empty()) {
        auto z = pos.key() + 12003ULL + 0x9e3779b97f4a7c15ULL;
        z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL;
        z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL;
        add(rivals.begin() + ((z ^ (z >> 31)) % rivals.size()));
    }
    if (advisor) {
        auto highest = advisor->threshold;
        for (unsigned i = 0; i < offers.size(); ++i)
            if (offers[i].score > highest) {
                highest = offers[i].score;
                advice = static_cast<int>(i + 1);
            }
    } else if (fixed > 0 && fixed <= static_cast<int>(offers.size())) advice = fixed;
    action = ignore ? 0 : advice;
}

void Priority::promote(std::vector<Move>& moves, int d) const {
    if (!action || d != point.depth + 1) return;
    auto at = std::find(moves.begin() + 1, moves.end(), offers[action - 1].move);
    if (moves.front() != point.best || at == moves.end()) throw std::logic_error("Rivale assente");
    std::rotate(moves.begin() + 1, at, at + 1);
}

void Priority::observe(Move m, int d, int alpha, int value, Count cost, Count total, PvsStep step) {
    if (!point.depth) {
        // Un probe positivo sara' sostituito dalla ricerca a finestra piena.
        if (step != PvsStep::Probe || value <= alpha)
            branches.push_back({m, value, value > alpha, cost});
        return;
    }
    if (d != point.depth + 1 || !action || pairEnd) return;
    if (!firstEnd && step == PvsStep::None && m == point.best) {
        firstEnd = total;
        firstValue = value;
    } else if (firstEnd && step == PvsStep::Probe && m == offers[action - 1].move && alpha == firstValue) {
        pairEnd = total;
        rivalBound = value;
    } else throw std::logic_error("Confronto PVS incoerente");
}

// Solo un fail-high concluso prova la superiorita' stretta sulla favorita.
// Il livello globale completo ha sempre precedenza. Non promuovere il
// limite della coppia a punteggio esatto della radice.
void Priority::finish(Report& r) {
    if (!point.depth) branches.clear();
    if (pairEnd && rivalBound > firstValue && r.depth == point.depth) {
        used = true;
        r.best = offers[action - 1].move;
        r.interval = {rivalBound, Mate - 1};
    }
}

std::string Priority::trace() const {
    std::ostringstream s;
    s << "{\"d\":" << point.depth << ",\"n\":" << point.nodes << ",\"rami\":[";
    bool sep = false;
    for (auto b : branches) {
        if (sep) s << ',';
        s << "[\"" << b.move.uci() << "\"," << b.value << ',' << b.exact << ',' << b.nodes << ']';
        sep = true;
    }
    s << "],\"proposte\":[";
    sep = false;
    for (const auto& o : offers) {
        if (sep) s << ',';
        s << "{\"m\":\"" << o.move.uci() << "\",\"s\":" << o.score << ",\"x\":[";
        for (unsigned i = 0; i < o.x.size(); ++i) s << (i ? "," : "") << o.x[i];
        s << "]}";
        sep = true;
    }
    s << "],\"consiglio\":" << advice << ",\"a\":" << action << ",\"finePrima\":" << firstEnd
      << ",\"prima\":" << firstValue << ",\"fineCoppia\":" << pairEnd << ",\"limite\":" << rivalBound
      << ",\"usata\":" << used << '}';
    return s.str();
}
} // namespace chess
