#include "board.hpp"
#include "castling.hpp"

#include <algorithm>
#include <charconv>
#include <sstream>
#include <stdexcept>
#include <string_view>

namespace chess {
using namespace position;
namespace {

std::string square(int sq) {
    return {char('a' + file(sq)), char('1' + rank(sq))};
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
    std::string board, side, castling, ep, half, full, extra;
    if (!(input >> board >> side >> castling >> ep >> half >> full) || input >> extra) invalid();
    // La rete Q10 ammette le posizioni raggiungibili, al massimo 32 pezzi.
    if (placements && std::count_if(board.begin(), board.end(), [](char c) {
        return pieces.find(c) != pieces.npos;
    }) > 32) invalid();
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

    if (castling != "-") {
        for (char c : castling) {
            const auto entry = std::find_if(castles.begin(), castles.end(),
                [c](const Castle& option) { return option.symbol == c; });
            if (entry == castles.end() || (state_.rights & entry->flag)) invalid();
            if (state_.king[entry->white] != entry->king ||
                piece(entry->rook) != colored('r', entry->white)) invalid();
            state_.rights |= entry->flag;
        }
    }
    if (ep != "-") {
        if (ep.size() != 2 || ep[0] < 'a' || ep[0] > 'h' || ep[1] != (white() ? '6' : '3'))
            invalid();
        const int to = state_.ep = 8 * (ep[1] - '1') + ep[0] - 'a';
        const int push = pawnStep(white());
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
    for (const Castle& c : castles)
        if (state_.rights & c.flag) s += c.symbol;
    s += ' ';
    s += state_.ep == -1 ? "-" : square(state_.ep);
    s += ' ';
    s += std::to_string(state_.halfmove);
    s += ' ';
    s += std::to_string(state_.fullmove);
    return s;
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

}  // namespace chess
