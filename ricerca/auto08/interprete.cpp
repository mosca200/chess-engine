// Una riga JSON compatta [albero,"FEN",credito] per richiesta, una lettera per risposta.
// Nessuna dipendenza dai motori. Il banco verifica legalità della storia e saldo.
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <map>
#include <set>
#include <sstream>
#include <stdexcept>
#include <string>

namespace {
using Intero = std::int64_t;
using Segnali = std::map<std::string, Intero>;
const std::map<std::string, std::set<Intero>> soglie{
    {"credito", {0, 131071, 262143, 524287}},
    {"semimosse", {20, 32, 48, 64, 80, 96, 128}},
    {"stasi", {0, 1, 3, 7}},
    {"pedoni", {6, 8, 10, 12, 14}},
    {"pezzi", {2, 4, 6, 8, 10, 12}},
    {"donne", {0, 1}},
    {"saldo", {-4, -2, -1, 0, 1, 3}},
    {"centro", {3, 5, 7, 9, 11}},
};

void richiedi(bool ok) {
    if (!ok) throw std::invalid_argument("Richiesta non valida");
}

Segnali estrai(const std::string& fen, Intero credito) {
    std::istringstream input(fen);
    std::string scacchiera, tratto, arrocco, ep;
    Intero stasi = -1, numero = 0;
    input >> scacchiera >> tratto >> arrocco >> ep >> stasi >> numero;
    richiedi(input && input.peek() == EOF && (tratto == "w" || tratto == "b"));
    richiedi(stasi >= 0 && stasi <= 1000000000 && numero >= 1 && numero <= 1000000000);
    int pedoni = 0, pezzi = 0, donne = 0, saldo = 0, centro = 0, r = 0, c = 0;
    const std::string simboli = "PNBRQKpnbrqk";
    constexpr int valore[] = {1, 3, 3, 5, 9, 0};
    for (char p : scacchiera) {
        if (p == '/') {
            richiedi(c == 8 && r < 7);
            ++r;
            c = 0;
        } else if (p >= '1' && p <= '8') {
            c += p - '0';
        } else {
            const auto indice = simboli.find(p);
            richiedi(indice != std::string::npos);
            const auto tipo = indice % 6;
            pedoni += tipo == 0;
            pezzi += tipo >= 1 && tipo <= 4;
            donne += tipo == 4;
            saldo += (indice < 6 ? 1 : -1) * valore[tipo];
            centro += r >= 2 && r <= 5 && c >= 2 && c <= 5;
            ++c;
        }
        richiedi(c <= 8);
    }
    richiedi(r == 7 && c == 8);
    return {{"credito", credito}, {"semimosse", 2 * (numero - 1) + (tratto == "b")},
            {"stasi", stasi}, {"pedoni", pedoni}, {"pezzi", pezzi}, {"donne", donne},
            {"saldo", tratto == "w" ? saldo : -saldo}, {"centro", centro}};
}

void simbolo(std::istream& s, char atteso) {
    richiedi(s.get() == atteso);
}

std::string stringa(std::istream& s) {
    std::string testo;
    richiedi(s.peek() == '"');
    s >> std::quoted(testo);
    richiedi(bool(s));
    return testo;
}

struct Albero {
    struct Nodo {
        std::string segnale;
        Intero soglia;
        int sinistra, destra;
    } nodi[3];
    std::set<std::string> usati;

    // Indici 0..2 per i nodi, caratteri ASCII per le foglie.
    int leggi(std::istream& s) {
        if (s.peek() == '"') {
            const auto valore = stringa(s);
            richiedi(valore == "A" || valore == "C" || valore == "S");
            return valore[0];
        }
        simbolo(s, '[');
        const int indice = static_cast<int>(usati.size());
        richiedi(indice < 3);
        auto& nodo = nodi[indice];
        nodo.segnale = stringa(s);
        richiedi(usati.insert(nodo.segnale).second);
        simbolo(s, ',');
        s >> nodo.soglia;
        richiedi(s && soglie.at(nodo.segnale).contains(nodo.soglia));
        simbolo(s, ',');
        nodo.sinistra = leggi(s);
        simbolo(s, ',');
        nodo.destra = leggi(s);
        simbolo(s, ']');
        return indice;
    }

    char decidi(int indice, const Segnali& valori) const {
        while (indice < 3) {
            const auto& nodo = nodi[indice];
            indice = valori.at(nodo.segnale) <= nodo.soglia ? nodo.sinistra : nodo.destra;
        }
        return static_cast<char>(indice);
    }
};

char interpreta(const std::string& riga) {
    std::istringstream s(riga);
    simbolo(s, '[');
    Albero albero;
    const int radice = albero.leggi(s);
    simbolo(s, ',');
    const auto fen = stringa(s);
    simbolo(s, ',');
    Intero credito = -1;
    s >> credito;
    richiedi(s && credito >= 0 && credito <= 9007199254740991LL);
    simbolo(s, ']');
    richiedi(s.peek() == EOF);
    return albero.decidi(radice, estrai(fen, credito));
}
} // namespace

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);
    std::string riga;
    while (std::getline(std::cin, riga)) {
        try {
            std::cout << interpreta(riga) << std::endl;
        } catch (const std::exception&) {
            std::cout << '!' << std::endl;
            return 1;
        }
    }
    return std::cin.eof() ? 0 : 1;
}
