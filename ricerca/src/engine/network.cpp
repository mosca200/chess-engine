#include "network.hpp"

#include <algorithm>
#include <fstream>
#include <stdexcept>
#include <string_view>

namespace chess::detail {
using position::Hidden;
namespace {
constexpr int scale = 1024;
constexpr int bound = 768;
constexpr int turn = 768, rights = 770, ep = 774, offset = 782;
constexpr auto state(bool white, int mask, int epFile) {
    return ((!white * 16 + mask) * 9) + epFile + 1;
}

// 32 pezzi, turno, 4 diritti, un en passant e bias.
// Anche l'output prima della divisione rimane entro i 32 bit con segno.
static_assert((32 + 1 + 4 + 1 + 1) * bound <= 32767);
static_assert((8 * 256 + 128) * scale + scale / 2 <= 2147483647);
}  // namespace

Network::Network(const char* path) {
    std::ifstream file(path, std::ios::binary);
    if (!file) throw std::invalid_argument("file rete non leggibile");
    constexpr std::string_view header = "ANDNET01";
    constexpr int size = 8 + 2 * ((offset + 1) * 8 + 8 + 1);
    std::array<char, size + 1> bytes;
    file.read(bytes.data(), bytes.size());
    if (file.bad() || file.gcount() != size || std::string_view(bytes.data(), header.size()) != header)
        throw std::invalid_argument("formato rete non valido");
    int current = 8;
    auto read = [&](int limit) -> std::int16_t {
        const int lo = static_cast<unsigned char>(bytes[current++]);
        const int hi = static_cast<unsigned char>(bytes[current++]);
        const int value = lo + 256 * (hi < 128 ? hi : hi - 256);
        if (value < -limit || value > limit) throw std::invalid_argument("peso rete fuori intervallo");
        return static_cast<std::int16_t>(value);
    };
    for (auto& cell : cells)
        for (auto& w : cell.hidden) w = read(bound);
    std::array<Hidden, offset + 1 - turn> extra;
    for (auto& row : extra)
        for (auto& w : row) w = read(bound);
    for (auto& w : output) w = read(256);
    bias = read(128);
    for (bool white : {true, false})
        for (int mask = 0; mask < 16; ++mask)
            for (int f = -1; f < 8; ++f) {
                Hidden& row = states[state(white, mask, f)];
                for (int i = 0; i < 8; ++i) {
                    int s = extra[offset - turn][i] + extra[!white][i];
                    for (int bit = 0; bit < 4; ++bit)
                        if (mask & (1 << bit)) s += extra[rights - turn + bit][i];
                    if (f >= 0) s += extra[ep - turn + f][i];
                    row[i] = static_cast<std::int16_t>(s);
                }
            }
}

int Network::correction(const Board& board) const {
    const auto& acc = board.accumulator();
    const Hidden& row = states[state(board.white(), board.castlingRights(), acc.epFile)];
    int v = scale * bias;
    for (int i = 0; i < 8; ++i)
        v += std::clamp(acc.sum.hidden[i] + row[i], 0, scale) * output[i];
    // Troncamento verso zero dopo l'aggiunta di mezzo cp con lo stesso segno.
    const int cp = (v + (v < 0 ? -scale / 2 : scale / 2)) / scale;
    return std::clamp(cp, -96, 96);
}

}  // namespace chess::detail
