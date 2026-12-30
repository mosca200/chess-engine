#include "engine/evaluation.hpp"
#include "engine/network.hpp"

#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>

namespace {
using chess::Board;
namespace fs = std::filesystem;
int seen = 0;

void check(bool valid, const char* message) {
    if (!valid) throw std::runtime_error(message);
}

template<class T> void rejects(T f) {
    try { f(); }
    catch (const std::logic_error&) { return; }
    throw std::runtime_error("Input non valido accettato");
}

// Scrittura e lettura reali del formato di interscambio, in una directory nuova.
struct Scratch {
    fs::path dir = fs::temp_directory_path() /
        ("andrea-test-net-" + std::to_string(std::chrono::steady_clock::now().time_since_epoch().count()));
    std::string file = (dir / "sintetico.bin").string();

    Scratch() { check(fs::create_directory(dir), "Temporanea"); }
    void write(const std::string& data) const {
        std::ofstream out(file, std::ios::binary);
        out << data;
        out.close();
        check(bool(out), "Scrittura fixture");
    }
    ~Scratch() {
        std::error_code ec;
        fs::remove(file, ec);
        fs::remove(dir, ec);
    }
};

int input(int row, int i) {
    return row == 782 ? 500 : ((row * 317 + i * 251 + row * i * 37) % 211) - 105;
}

int output(int i) { return 17 * i - 65; }

std::string example() {
    std::string s = "ANDNET01";
    auto add = [&](int v) {
        const auto n = static_cast<std::uint16_t>(v);
        s.push_back(char(n & 255));
        s.push_back(char(n >> 8));
    };
    for (int j = 0; j < 783; ++j)
        for (int i = 0; i < 8; ++i) add(input(j, i));
    for (int i = 0; i < 8; ++i) add(output(i));
    add(7);
    return s;
}

void format() {
    const Scratch s;
    const auto path = s.file.c_str();
    const auto model = example();
    s.write(model);
    rejects([&] { chess::loadNetwork(path); }); // Mancano i pesi di partenza.
    s.write("Andrea-P03-01-v1\n5 3 3 17 -2 4 200\n");
    chess::loadWeights(path);
    rejects([&] { chess::loadWeights(path); });
    for (auto bad : {model.substr(1), model + "!", "?" + model.substr(1)}) {
        s.write(bad);
        rejects([&] { chess::loadNetwork(path); });
    }
    for (int k : {9, 8 + 783 * 16 + 1, 8 + 783 * 16 + 17}) {
        auto bad = model;
        bad[k] = 127;
        s.write(bad);
        rejects([&] { chess::loadNetwork(path); });
    }
    s.write(model);
    {
        const Board start; // Accumulatore vuoto prima del caricamento.
        chess::detail::Network probe(path);
        probe.bias = 0;
        probe.output.fill(0);
        for (auto& row : probe.states) {
            row.fill(0);
            row[0] = 512;
        }
        for (int sign : {-1, 1}) {
            probe.output[0] = sign;
            check(probe.correction(start) == sign, "Mezzo cp");
            probe.output[0] = 256 * sign;
            check(probe.correction(start) == sign * 96, "Saturazione");
        }
    }
    chess::loadNetwork(path);
    rejects([&] { chess::loadNetwork(path); });
    rejects([] { Board b("rnbqkbnr/pppppppp/8/8/8/P7/PPPPPPPP/RNBQKBNR w KQkq - 0 1"); });
}

void verify(Board& b) {
    const auto f = chess::whiteFeatures(b);
    int score = f.fixed;
    constexpr int weights[] = {5, 3, 3, 17, -2, 4};
    for (int i = 0; i < 6; ++i) score += f.terms[i] * weights[i];
    score += f.terms[6] * 2;

    // Oracolo indipendente di ingressi e somme, ricostruito senza tabelle.
    std::array<int, 8> hidden{};
    auto add = [&](int j) {
        for (int i = 0; i < 8; ++i) hidden[i] += input(j, i);
    };
    for (int sq = 0; sq < 64; ++sq)
        if (b.piece(sq) != '.') add(64 * std::string_view("PNBRQKpnbrqk").find(b.piece(sq)) + sq);
    for (int i = 0; i < 8; ++i)
        check(b.accumulator().sum.hidden[i] == hidden[i], "Accumulatore incrementale");
    std::string placement, side, rights, ep;
    std::istringstream(b.fen()) >> placement >> side >> rights >> ep;
    add(side == "w" ? 768 : 769);
    if (rights != "-")
        for (char c : rights) add(770 + std::string_view("KQkq").find(c));
    if (ep != "-") {
        for (auto m : b.legal()) {
            if (m.uci().substr(2) == ep && b.isCapture(m) && b.piece(m.to) == '.') {
                add(774 + ep.front() - 'a');
                break;
            }
        }
    }
    add(782);
    double v = 7;
    for (int i = 0; i < 8; ++i) v += std::clamp(hidden[i] / 1024.0, 0.0, 1.0) * output(i);
    score += std::clamp<int>(std::lround(v), -96, 96);
    check(chess::evaluate(b) == (b.white() ? score : -score), "Valutazione con rete");
    ++seen;
}

void tree(Board& b, int depth) {
    verify(b);
    if (!depth) return;
    auto legal = b.legal();
    if (b.result(legal) != chess::Result::Ongoing) return;
    for (auto m : legal) {
        const auto key = b.historyKey();
        b.make(m);
        tree(b, depth - 1);
        b.undo();
        check(key == b.historyKey(), "Ripristino storia");
        verify(b);
    }
}
}  // namespace

int main() try {
    format();
    Board start;
    tree(start, 3);
    for (auto fen : {"k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 2", // EP illegale
                     "k3r3/8/8/2PpP3/8/8/8/4K3 w - d6 0 2",
                     "7k/8/8/8/1Pp5/8/8/7K b - b3 0 2",
                     "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1",
                     "1r5k/P7/8/8/8/8/8/7K w - - 0 1",
                     "7k/8/8/8/8/8/p7/1R5K b - - 0 1"}) {
        Board b(fen);
        tree(b, 2);
    }
    std::cout << "OK rete AUTO-01, controlli con ripristini=" << seen << '\n';
} catch (const std::exception& e) {
    std::cerr << "ERRORE rete AUTO-01 " << e.what() << '\n';
    return 1;
}
