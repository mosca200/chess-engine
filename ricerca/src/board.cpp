#include "board.hpp"

#include <algorithm>
#include <charconv>
#include <limits>
#include <sstream>
#include <stdexcept>
#include <string_view>

namespace chess {
namespace {

constexpr int file(int sq) { return sq % 8; }
constexpr int rank(int sq) { return sq / 8; }
constexpr char kind(char c) { return c >= 'A' && c <= 'Z' ? char(c - 'A' + 'a') : c; }
constexpr char colored(char lower, bool white) { return white ? char(lower - 'a' + 'A') : lower; }
constexpr bool mine(char c, bool white) { return c != '.' && (c <= 'Z') == white; }

std::string square(int sq) {
    return {char('a' + file(sq)), char('1' + rank(sq))};
}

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
constexpr std::string_view rights = "KQkq";

constexpr int lostRights(int sq) {
    switch (sq) {
        case 0:  return 2;
        case 4:  return 3;
        case 7:  return 1;
        case 56: return 8;
        case 60: return 12;
        case 63: return 4;
        default: return 0;
    }
}

// Funzione di mescolamento SplitMix64 per valori Zobrist riproducibili.
constexpr std::uint64_t mix(std::uint64_t v) {
    v += 0x9e3779b97f4a7c15ULL;
    v = (v ^ (v >> 30)) * 0xbf58476d1ce4e5b9ULL;
    v = (v ^ (v >> 27)) * 0x94d049bb133111ebULL;
    return v ^ (v >> 31);
}

constexpr std::uint64_t pieceKey(int sq, char c) {
    return c == '.' ? 0 : mix(64 * c + sq);
}

[[noreturn]] void invalid() {
    throw std::invalid_argument("FEN non valida");
}

template<class T>
void parseNumber(const std::string& field, T& out) {
    const auto end = field.data() + field.size();
    const auto [ptr, ec] = std::from_chars(field.data(), end, out);
    if (ec != std::errc{} || ptr != end || field.front() == '-') invalid();
}

}  // namespace

std::string Move::uci() const {
    if (from < 0 || to < 0) return "0000";
    auto text = square(from) + square(to);
    if (promotion) text += promotion;
    return text;
}

Board::Board() : Board("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1") {}

Board::Board(const std::string& fen) {
    std::istringstream input(fen);
    std::string board, side, castles, ep, half, full, extra;
    if (!(input >> board >> side >> castles >> ep >> half >> full) || input >> extra) invalid();
    state_.cells.fill('.');
    int x = 0, y = 7;
    bool digit = false;
    for (char c : board) {
        if (c == '/') {
            if (x != 8 || y == 0) invalid();
            --y;
            x = 0;
        } else if (c >= '1' && c <= '8') {
            x += c - '0';
            if (digit || x > 8) invalid();
        } else {
            if (x >= 8 || std::string_view("PNBRQKpnbrqk").find(c) == std::string_view::npos)
                invalid();
            if (kind(c) == 'p' && (y == 0 || y == 7)) invalid();
            const int sq = y * 8 + x++;
            if (kind(c) == 'k') {
                int& king = state_.king[c == 'K'];
                if (king != -1) invalid();
                king = sq;
            }
            put(sq, c);
        }
        digit = c >= '1' && c <= '8';
    }
    if (x != 8 || y != 0 || state_.king[0] < 0 || state_.king[1] < 0) invalid();
    if (side != "w" && side != "b") invalid();
    state_.white = side == "w";
    if (attacked(state_.king[!white()], white())) invalid();

    if (castles != "-") {
        for (char c : castles) {
            const auto idx = rights.find(c);
            if (idx == rights.npos || (state_.rights & (1 << idx))) invalid();
            const bool w = idx < 2;
            const int home = w ? 0 : 56;
            if (state_.king[w] != home + 4 || piece(home + (idx % 2 ? 0 : 7)) != colored('r', w))
                invalid();
            state_.rights |= 1 << idx;
        }
    }
    if (ep != "-") {
        if (ep.size() != 2 || ep[0] < 'a' || ep[0] > 'h' || ep[1] != (white() ? '6' : '3'))
            invalid();
        const int to = state_.ep = 8 * (ep[1] - '1') + ep[0] - 'a';
        const int push = white() ? 8 : -8;
        if (piece(to) != '.' || piece(to + push) != '.' || piece(to - push) != colored('p', !white()))
            invalid();
    }
    parseNumber(half, state_.halfmove);
    if (state_.ep != -1 && state_.halfmove != 0) invalid();
    parseNumber(full, state_.fullmove);
    if (!state_.fullmove) invalid();
    updateKeys(true);
}

std::string Board::fen() const {
    std::string s;
    for (int y = 7; y >= 0; --y) {
        int empty = 0;
        for (int x = 0; x < 8; ++x) {
            const char c = piece(y * 8 + x);
            if (c == '.') {
                ++empty;
                continue;
            }
            if (empty) s += char('0' + empty);
            empty = 0;
            s += c;
        }
        if (empty) s += char('0' + empty);
        if (y) s += '/';
    }
    s += white() ? " w " : " b ";
    if (!state_.rights) s += '-';
    for (int i = 0; i < 4; ++i)
        if (state_.rights & (1 << i)) s += rights[i];
    s += ' ';
    s += state_.ep == -1 ? "-" : square(state_.ep);
    s += ' ';
    s += std::to_string(state_.halfmove);
    s += ' ';
    s += std::to_string(state_.fullmove);
    return s;
}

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

bool Board::isCapture(Move move) const {
    return piece(move.to) != '.' || (move.to == state_.ep && kind(piece(move.from)) == 'p');
}

// Prova di legalita' per mosse ordinarie. Non tocca contatori, chiavi o storia.
// In promozione conta solo l'occupazione della casa. In EP spariscono due ostacoli.
bool Board::safe(int from, int to) {
    auto& cells = state_.cells;
    const char moving = cells[from], taken = cells[to];
    const bool ep = to == state_.ep && kind(moving) == 'p';
    const int captured = to + (white() ? -8 : 8);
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

bool Board::hasLegalEp() {
    if (state_.ep < 0) return false;
    const int behind = white() ? 6 : 4;
    for (int d : {behind, behind + 1}) {
        const int from = step[state_.ep][d];
        if (from >= 0 && piece(from) == colored('p', white()) && safe(from, state_.ep)) return true;
    }
    return false;
}

std::vector<Move> Board::legal() {
    std::vector<Move> moves;
    moves.reserve(48);
    const bool w = white();
    for (int from = 0; from < 64; ++from) {
        const char moving = piece(from);
        if (!mine(moving, w)) continue;
        const char type = kind(moving);
        if (type == 'p') {
            auto addPawn = [&](int to) {
                if (!safe(from, to)) return;
                if (rank(to) == (w ? 7 : 0)) {
                    for (char c : {'q', 'r', 'b', 'n'}) moves.push_back({from, to, c});
                } else {
                    moves.push_back({from, to});
                }
            };
            const int push = w ? 8 : -8;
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
                if (to >= 0 && !mine(piece(to), w) && safe(from, to)) moves.push_back({from, to});

            const int flags = (state_.rights >> (w ? 0 : 2)) & 3;
            if (type != 'k' || !flags || inCheck()) continue;
            const auto free = [&](int sq) { return piece(sq) == '.' && !attacked(sq, !w); };
            if ((flags & 1) && free(from + 1) && free(from + 2)) moves.push_back({from, from + 2});
            if ((flags & 2) && free(from - 1) && free(from - 2) && piece(from - 3) == '.')
                moves.push_back({from, from - 2});
        } else {
            const int end = type == 'r' ? 4 : 8;
            for (int d = type == 'b' ? 4 : 0; d < end; ++d) {
                for (int to = step[from][d]; to >= 0; to = step[to][d]) {
                    if (mine(piece(to), w)) break;
                    if (safe(from, to)) moves.push_back({from, to});
                    if (piece(to) != '.') break;
                }
            }
        }
    }
    return moves;
}

bool Board::play(const std::string& uci) {
    const auto list = legal();
    if (result(list) != Result::Ongoing) return false;
    for (Move move : list) {
        if (move.uci() == uci) {
            make(move);
            return true;
        }
    }
    return false;
}

void Board::put(int sq, char p) {
    state_.placement ^= pieceKey(sq, piece(sq)) ^ pieceKey(sq, p);
    state_.cells[sq] = p;
}

void Board::updateKeys(bool resetHistory) {
    // FEN conserva ogni doppia spinta. L'identita' per ripetizione solo la
    // possibilita' effettiva di catturare, tenendo conto anche delle inchiodature.
    state_.key = state_.placement ^ mix(state_.rights) ^ (white() ? mix(16) : 0);
    if (hasLegalEp()) state_.key ^= mix(32 + file(state_.ep));
    if (resetHistory) {
        state_.reversibleStart = past_.size();
        state_.history = 0;
    }
    // Somma, non XOR. Due occorrenze della stessa posizione non si cancellano.
    state_.history += mix(state_.key);
}

std::uint64_t Board::historyKey() const {
    return mix(state_.history) ^ mix(state_.halfmove) ^ key();
}

void Board::make(Move move) {
    past_.push_back(state_);
    const auto [from, to, promotion] = move;
    const bool w = white();
    const char moving = piece(from);
    const bool pawn = kind(moving) == 'p';
    const bool resetClock = pawn || piece(to) != '.';
    if (pawn && to == state_.ep) put(to + (w ? -8 : 8), '.');
    if (kind(moving) == 'k') {
        state_.king[w] = to;
        if (to == from + 2 || to == from - 2) {
            const int rook = to > from ? from + 3 : from - 4;
            put((from + to) / 2, piece(rook));
            put(rook, '.');
        }
    }
    put(from, '.');
    put(to, promotion ? colored(promotion, w) : moving);
    state_.ep = pawn && (to == from + 16 || to == from - 16) ? (from + to) / 2 : -1;
    state_.rights &= ~(lostRights(from) | lostRights(to));
    if (resetClock) state_.halfmove = 0;
    else if (state_.halfmove < std::numeric_limits<int>::max()) ++state_.halfmove;
    if (!w && state_.fullmove < std::numeric_limits<std::uint64_t>::max()) ++state_.fullmove;
    state_.white = !w;
    updateKeys(resetClock || past_.back().rights != state_.rights);
}

void Board::undo() {
    if (past_.empty()) throw std::logic_error("undo senza mosse");
    state_ = past_.back();
    past_.pop_back();
}

int Board::repetitions() const {
    int count = 1;
    for (std::size_t i = past_.size(); i >= state_.reversibleStart + 2; i -= 2)
        if (past_[i - 2].key == key()) ++count;
    return count;
}

bool Board::deadMaterial(int excluded) const {
    // Criterio sufficiente. Due cavalli contro re non escludono un matto
    // cooperativo, anche se non possono forzarlo. Non analizziamo le fortezze.
    int knights = 0, bishops = 0;
    for (int sq = 0; sq < 64; ++sq) {
        if (sq == excluded) continue;
        switch (kind(piece(sq))) {
            case 'k': case '.': break;
            case 'n': ++knights; break;
            case 'b': bishops |= 1 << ((rank(sq) + file(sq)) % 2); break;
            default: return false;
        }
    }
    return knights == 0 ? bishops != 3 : knights == 1 && !bishops;
}

Result Board::result(bool hasLegalMoves) const {
    // Compatibilita' con chi non conserva la lista delle mosse.
    if (!hasLegalMoves) return result(std::vector<Move>{});
    Board copy = *this;
    return result(copy.legal());
}

Result Board::result(const std::vector<Move>& moves) const {
    if (moves.empty()) return inCheck() ? Result::Mate : Result::Stalemate;
    if (deadMaterial()) return Result::Dead;
    // Una sola semimossa: ogni alternativa deve lasciare materiale morto.
    // Per le catture basta omettere la vittima: l'alfiere mantiene il colore
    // delle case, l'en passant lascia un pedone e si puo' promuovere a donna.
    if (std::all_of(moves.begin(), moves.end(), [&](Move move) {
            return isCapture(move) && !move.promotion && deadMaterial(move.to);
        })) return Result::Dead;
    if (repetitions() >= 5) return Result::Fivefold;
    if (halfmove() >= 150) return Result::SeventyFive;
    return Result::Ongoing;
}

}  // namespace chess
