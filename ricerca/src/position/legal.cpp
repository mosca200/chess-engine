#include "board.hpp"
#include "castling.hpp"

namespace chess {
using namespace position;
namespace {

using Steps = std::array<int, 8>;
constexpr auto stepTable(Steps dx, Steps dy) {
    std::array<Steps, 64> table{};
    for (int sq = 0; sq < 64; ++sq) {
        for (int i = 0; i < 8; ++i) {
            const int x = file(sq) + dx[i], y = rank(sq) + dy[i];
            table[sq][i] = x >= 0 && x < 8 && y >= 0 && y < 8 ? 8 * y + x : -1;
        }
    }
    return table;
}

// Prime quattro direzioni ortogonali, poi diagonali verso l'alto e il basso.
constexpr auto step = stepTable({1, -1, 0, 0, -1, 1, -1, 1}, {0, 0, 1, -1, 1, 1, -1, -1});
constexpr auto knight = stepTable({1, 2, 2, 1, -1, -2, -2, -1}, {2, 1, -1, -2, -2, -1, 1, 2});

}  // namespace

bool Board::attacked(int sq, bool byWhite) const {
    const char n = colored('n', byWhite);
    for (int from : knight[sq])
        if (from >= 0 && piece(from) == n) return true;

    const char k = colored('k', byWhite), p = colored('p', byWhite);
    const char q = colored('q', byWhite), r = colored('r', byWhite), b = colored('b', byWhite);
    for (int d = 0; d < 8; ++d) {
        int from = step[sq][d];
        if (from < 0) continue;
        if (piece(from) == k || (d >= 4 && (d >= 6) == byWhite && piece(from) == p)) return true;
        while (from >= 0 && piece(from) == '.') from = step[from][d];
        if (from >= 0 && (piece(from) == q || piece(from) == (d < 4 ? r : b))) return true;
    }
    return false;
}

bool Board::inCheck() const {
    return attacked(state_.king[white()], !white());
}

// Prova di legalita' per mosse ordinarie. Non tocca contatori, chiavi o storia.
// In promozione conta solo l'occupazione della casa. In EP spariscono due ostacoli.
bool Board::safe(int from, int to) {
    auto& cells = state_.cells;
    const char moving = cells[from], taken = cells[to];
    const bool ep = enPassant(from, to);
    const int captured = to - pawnStep(white());
    cells[from] = '.';
    cells[to] = moving;
    if (ep) cells[captured] = '.';
    const int king = kind(moving) == 'k' ? to : state_.king[white()];
    const bool allowed = !attacked(king, !white());
    if (ep) cells[captured] = colored('p', !white());
    cells[to] = taken;
    cells[from] = moving;
    return allowed;
}

bool Board::hasLegalEp(int target) {
    const int behind = white() ? 6 : 4;
    for (int d : {behind, behind + 1}) {
        const int from = step[target][d];
        if (from >= 0 && piece(from) == colored('p', white()) && safe(from, target)) return true;
    }
    return false;
}

std::vector<Move> Board::legal() {
    std::vector<Move> moves;
    moves.reserve(48);
    const bool w = white();
    const bool checked = inCheck();
    std::array<bool, 64> pinned{};
    if (!checked) {
        // Una mossa ordinaria lascia occupata la destinazione. Solo la
        // partenza puo' liberare un raggio fra il re e un attaccante.
        const auto nextOccupied = [&](int sq, int d) {
            do {
                sq = step[sq][d];
            } while (sq >= 0 && piece(sq) == '.');
            return sq;
        };
        for (int d = 0; d < 8; ++d) {
            const int first = nextOccupied(state_.king[w], d);
            if (first < 0 || !mine(piece(first), w)) continue;
            const int second = nextOccupied(first, d);
            if (second < 0) continue;
            const char attacker = piece(second);
            if (attacker == colored('q', !w) || attacker == colored(d < 4 ? 'r' : 'b', !w))
                pinned[first] = true;
        }
    }

    for (int from = 0; from < 64; ++from) {
        const char moving = piece(from);
        if (!mine(moving, w)) continue;
        const char type = kind(moving);
        // Un pezzo inchiodato puo' ancora muoversi sulla linea o catturare.
        const bool verify = checked || type == 'k' || pinned[from];
        if (type == 'p') {
            auto addPawn = [&](int to) {
                // In en passant si libera anche la casa del pedone catturato.
                if ((verify || to == state_.ep) && !safe(from, to)) return;
                if (rank(to) == (w ? 7 : 0)) {
                    for (char c : {'q', 'r', 'b', 'n'}) moves.push_back({from, to, c});
                } else {
                    moves.push_back({from, to});
                }
            };
            const int push = pawnStep(w);
            if (piece(from + push) == '.') {
                addPawn(from + push);
                if (rank(from) == (w ? 1 : 6) && piece(from + 2 * push) == '.')
                    addPawn(from + 2 * push);
            }
            const int forward = w ? 4 : 6;
            for (int d : {forward, forward + 1}) {
                const int to = step[from][d];
                if (to >= 0 && (mine(piece(to), !w) || to == state_.ep)) addPawn(to);
            }
        } else if (type == 'n' || type == 'k') {
            for (int to : (type == 'n' ? knight : step)[from])
                if (to >= 0 && !mine(piece(to), w) && (!verify || safe(from, to)))
                    moves.push_back({from, to});

            if (type != 'k' || !(state_.rights & lostRights[from]) || checked) continue;
            const auto free = [&](int sq) { return piece(sq) == '.' && !attacked(sq, !w); };
            for (const bool shortSide : {true, false}) {
                const Castle& c = castle(w, shortSide);
                if ((state_.rights & c.flag) && free(c.transit()) && free(c.destination) &&
                    (shortSide || piece(c.rook + 1) == '.'))
                    moves.push_back({from, c.destination});
            }
        } else {
            const int end = type == 'r' ? 4 : 8;
            for (int d = type == 'b' ? 4 : 0; d < end; ++d) {
                for (int to = step[from][d]; to >= 0; to = step[to][d]) {
                    if (mine(piece(to), w)) break;
                    if (!verify || safe(from, to)) moves.push_back({from, to});
                    if (piece(to) != '.') break;
                }
            }
        }
    }
    return moves;
}

}  // namespace chess
