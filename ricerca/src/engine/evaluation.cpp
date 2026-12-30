#include "evaluation.hpp"
#include "network.hpp"

#include <algorithm>
#include <bit>
#include <charconv>
#include <cstdint>
#include <fstream>
#include <memory>
#include <stdexcept>
#include <string_view>

namespace chess {
using detail::value;
using detail::center;
using position::kind;

namespace {
using F = WhiteFeatures;
using Weights = std::array<int, F::Count>;
constexpr Weights base{7, 4, 2, 14, -2, 4, 100};
Weights weights = base;

Weights readWeights(const char* path) {
    std::ifstream file(path, std::ios::binary);
    if (!file) throw std::invalid_argument("file pesi non leggibile");
    // Un solo formato canonico ASCII con LF. Anche l'ultima riga e' obbligatoria.
    char bytes[64];
    file.read(bytes, sizeof bytes);
    std::string_view input(bytes, static_cast<std::size_t>(file.gcount()));
    constexpr std::string_view header = "Andrea-P03-01-v1\n";
    if (file.bad() || !file.eof() || !input.starts_with(header))
        throw std::invalid_argument("file pesi incompatibile");
    input.remove_prefix(header.size());
    Weights result{};
    for (std::size_t i = 0; i < base.size(); ++i) {
        const auto n = input.find(i + 1 == base.size() ? '\n' : ' ');
        if (n == input.npos) throw std::invalid_argument("file pesi incompleto");
        const auto end = input.data() + n;
        const auto [ptr, error] = std::from_chars(input.data(), end, result[i]);
        if (error != std::errc{} || ptr != end || input.substr(0, n) != std::to_string(result[i]))
            throw std::invalid_argument("intero non valido nel file pesi");
        if (result[i] < std::min(0, 2 * base[i]) || result[i] > std::max(0, 2 * base[i]))
            throw std::invalid_argument("coefficiente fuori intervallo nel file pesi");
        input.remove_prefix(n + 1);
    }
    if (!input.empty()) throw std::invalid_argument("dati in eccesso nel file pesi");
    return result;
}

// Una casella per bit, da a1 a h8. Le colonne esterne non si toccano.
constexpr std::uint64_t adjacent(std::uint64_t pawns) {
    constexpr std::uint64_t a = 0x0101010101010101ULL;
    constexpr std::uint64_t h = a << 7;
    return ((pawns & ~a) >> 1) | ((pawns & ~h) << 1);
}

template<bool White>
int passedBonus(std::uint64_t own, std::uint64_t enemy) {
    // Sulla stessa colonna basta un pedone di qualunque colore davanti.
    // Sulle adiacenti contano soltanto i pedoni avversari.
    auto blockers = own | enemy | adjacent(enemy);
    const auto behind = [](std::uint64_t bits, int n) {
        return White ? bits >> n : bits << n;
    };
    blockers |= behind(blockers, 8);
    blockers |= behind(blockers, 16);
    blockers |= behind(blockers, 32);
    // L'ultimo spostamento esclude la traversa del bloccante stesso.
    auto passed = own & ~behind(blockers, 8);
    constexpr int bonus[] = {0, 0, 0, 5, 15, 30, 60, 0};
    int total = 0;
    while (passed) {
        const int rank = std::countr_zero(passed) / 8;
        total += bonus[White ? rank : 7 - rank];
        passed &= passed - 1;
    }
    return total;
}

bool loaded = false;
std::unique_ptr<const detail::Network> net;

// Stessa formula per le caratteristiche esportate e le righe della
// tabella incrementale. Il saldo dei passati non e' separabile per casa.
void addPiece(WhiteFeatures& f, int& nonPawn, int& kingCenter, int sq, char p) {
    const int sign = p <= 'Z' ? 1 : -1;
    const int rank = sign > 0 ? sq / 8 : 7 - sq / 8;
    const int points = value(p);
    f.fixed += sign * points;
    if (kind(p) != 'p') nonPawn += points;
    switch (kind(p)) {
        case 'p':
            f.fixed += sign * center(sq);
            f.terms[F::PawnRank] += sign * rank;
            break;
        case 'n': f.terms[F::KnightCenter] += sign * center(sq); break;
        case 'b': f.terms[F::BishopCenter] += sign * center(sq); break;
        case 'r': if (rank == 6) f.terms[F::RookSeventh] += sign; break;
        case 'k': kingCenter += sign * center(sq); break;
    }
}

int balance(const WhiteFeatures& f) {
    int score = f.fixed;
    for (int i = 0; i < F::Passed; ++i) score += f.terms[i] * weights[i];
    return score;
}

int passed(const std::uint64_t* pawns) {
    return passedBonus<true>(pawns[1], pawns[0]) - passedBonus<false>(pawns[0], pawns[1]);
}
}  // namespace

void loadWeights(const char* path) {
    if (loaded) throw std::logic_error("pesi gia' caricati");
    weights = readWeights(path);
    loaded = true;
}

void loadNetwork(const char* path) {
    if (!loaded || net) throw std::logic_error("la rete richiede un solo caricamento dopo i pesi");
    auto model = std::make_unique<detail::Network>(path);
    for (int i = 0; i < 768; ++i) {
        auto& row = model->cells[i];
        WhiteFeatures f;
        addPiece(f, row.nonPawn, row.kings, i % 64, position::pieces[i / 64]);
        row.balance = balance(f);
    }
    net = std::move(model);
    position::placements = &net->cells;
}

WhiteFeatures whiteFeatures(const Board& pos) {
    WhiteFeatures f;
    std::uint64_t pawns[2]{};
    int nonPawn = 0, kingCenter = 0;
    for (int sq = 0; sq < 64; ++sq) {
        const char p = pos.piece(sq);
        if (p == '.') continue;
        if (kind(p) == 'p') pawns[p == 'P'] |= std::uint64_t{1} << sq;
        addPiece(f, nonPawn, kingCenter, sq, p);
    }
    f.terms[F::Passed] = passed(pawns);
    f.terms[nonPawn <= 1800 ? F::KingLow : F::KingHigh] = kingCenter;
    return f;
}

int evaluate(const Board& pos) {
    int score;
    if (net) {
        const auto& acc = pos.accumulator();
        const auto& sum = acc.sum;
        score = sum.balance + sum.kings * weights[sum.nonPawn <= 1800 ? F::KingLow : F::KingHigh];
        score += passed(acc.pawns) * weights[F::Passed] / 100;
        score += net->correction(pos);
    } else {
        const auto f = whiteFeatures(pos);
        score = balance(f) + f.terms[F::Passed] * weights[F::Passed] / 100;
    }
    return std::clamp(pos.white() ? score : -score, -28000, 28000);
}

}  // namespace chess
