#include "wdl.hpp"
#include "board.hpp"

#include <algorithm>
#include <array>
#include <bit>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <fstream>
#include <iomanip>
#include <limits>
#include <memory>
#include <stdexcept>
#include <string>

namespace chess::wdl {
namespace {
constexpr int inputs = 782, width = 32, outputs = 3;
constexpr int turn = 768, rights = 770, ep = 774;
constexpr int params = (inputs + 1) * width + (width + 1) * outputs;
constexpr int size = 8 + 3 * 4 + params * 4 + 8;
using Hidden = std::array<float, width>;

static_assert(std::endian::native == std::endian::little);
static_assert(sizeof(float) == 4 && std::numeric_limits<float>::is_iec559);

std::uint64_t checksum(const unsigned char* data, int length) {
    std::uint64_t value = 14695981039346656037ULL;
    for (int i = 0; i < length; ++i)
        value = (value ^ data[i]) * 1099511628211ULL;
    return value;
}

struct Model {
    alignas(32) std::array<Hidden, inputs> rows;
    Hidden bias;
    std::array<std::array<float, outputs>, width> head;
    std::array<float, outputs> intercept;

    explicit Model(const char* path) {
        std::ifstream in(path, std::ios::binary);
        if (!in) throw std::invalid_argument("file WDL non leggibile");
        std::array<unsigned char, size + 1> bytes;
        in.read(reinterpret_cast<char*>(bytes.data()), bytes.size());
        if (in.bad() || in.gcount() != size || std::memcmp(bytes.data(), "ANDWDL01", 8))
            throw std::invalid_argument("formato WDL non valido");
        std::uint64_t expected;
        std::memcpy(&expected, bytes.data() + size - 8, 8);
        if (expected != checksum(bytes.data(), size - 8))
            throw std::invalid_argument("checksum WDL errato");

        auto cursor = bytes.data() + 8;
        for (std::uint32_t dim : {inputs, width, outputs}) {
            std::uint32_t actual;
            std::memcpy(&actual, cursor, 4);
            cursor += 4;
            if (actual != dim) throw std::invalid_argument("dimensione WDL non valida");
        }
        // Un limite ampio che impedisce overflow anche per input ostili.
        auto read = [&](auto& row) {
            for (float& x : row) {
                std::memcpy(&x, cursor, 4);
                cursor += 4;
                if (!std::isfinite(x) || std::abs(x) > 1e6f)
                    throw std::invalid_argument("coefficiente WDL non valido");
            }
        };
        for (auto& row : rows) read(row);
        read(bias);
        for (auto& row : head) read(row);
        read(intercept);
        if (cursor != bytes.data() + size - 8) throw std::logic_error("layout WDL");
    }

    Probabilities run(const Board& pos) const {
        // Iterazione sulle case canoniche. Lo stesso ordine di somma
        // preserva l'identità numerica dopo l'inversione di colori e traverse.
        Hidden x = bias;
        auto add = [&](int index) {
            for (int i = 0; i < width; ++i) x[i] += rows[index][i];
        };
        const int flip = pos.white() ? 0 : 56;
        for (int sq = 0; sq < 64; ++sq) {
            char p = pos.piece(sq ^ flip);
            if (p == '.') continue;
            if (flip) p ^= 32;  // Scambia maiuscole e minuscole ASCII.
            add(position::pieceOffset[static_cast<unsigned char>(p)] + sq);
        }
        add(turn);  // Dopo la trasformazione il tratto è sempre bianco.
        for (int i = 0; i < 4; ++i)
            if (pos.castlingRights() & (1 << (i ^ (flip ? 2 : 0)))) add(rights + i);
        const int file = pos.accumulator().epFile;  // Validato da Board::hasLegalEp.
        if (file >= 0) add(ep + file);

        std::array<double, outputs> logits{intercept[0], intercept[1], intercept[2]};
        for (int i = 0; i < width; ++i) {
            const double a = std::max(0.f, x[i]);
            for (int j = 0; j < outputs; ++j) logits[j] += a * head[i][j];
        }
        const double max = *std::max_element(logits.begin(), logits.end());
        for (double& z : logits) z = std::exp(z - max);
        const double sum = logits[0] + logits[1] + logits[2];
        return {logits[0]/sum, logits[1]/sum, logits[2]/sum};
    }
};

std::unique_ptr<const Model> model;
}  // namespace

int Probabilities::score() const {
    // 2 * (vittoria + patta / 2) - 1 = vittoria - sconfitta.
    return static_cast<int>(std::lround(1000. * (win - loss)));
}

bool active() { return model != nullptr; }

void load(const char* path) {
    if (active() || position::placements) throw std::logic_error("modello WDL incompatibile");
    model = std::make_unique<Model>(path);
}

Probabilities predict(const Board& pos) {
    if (!active()) throw std::logic_error("WDL non caricata");
    return model->run(pos);
}

void batch(std::istream& in, std::ostream& out) {
    out << std::setprecision(std::numeric_limits<double>::max_digits10);
    std::string fen;
    while (std::getline(in, fen)) {
        const auto p = predict(Board(fen));
        out << p.win << ' ' << p.draw << ' ' << p.loss << ' ' << p.score() << '\n';
    }
    out.flush();
    if (!in.eof() || !out) throw std::runtime_error("errore nel lotto WDL");
}
}  // namespace chess::wdl
