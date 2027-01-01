// AUTO-13. Nessun campo identificativo del PGN entra nell'archivio di esempi.
#include "board.hpp"

#include <algorithm>
#include <array>
#include <atomic>
#include <bit>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <limits>
#include <sstream>
#include <stdexcept>
#include <string>
#include <string_view>
#include <thread>
#include <unordered_map>
#include <unordered_set>
#include <vector>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif

namespace {
namespace fs = std::filesystem;
using namespace std;
using chess::Board;
using chess::Move;
using chess::Result;
using u8 = uint8_t;
using u16 = uint16_t;
using u32 = uint32_t;
using u64 = uint64_t;
static_assert(endian::native == endian::little);
constexpr u64 splitSeed = 23013, sampleSeed = 23014;
constexpr size_t chunkSize = 8192;
constexpr array<string_view, 4> names{"train", "val", "test", "self"};
constexpr array<string_view, 4> results{"1-0", "1/2-1/2", "0-1", "altro"};
constexpr u64 offset = 14695981039346656037ull;
void check(bool ok, const char* message) {
    if (!ok) throw runtime_error(message);
}
struct Stop {};
void checkpoint(const fs::path& dir) {
    if (fs::exists(dir / "ARRESTA")) throw Stop{};
}
u64 fingerprint(string_view bytes, u64 h = offset) {
    for (unsigned char c : bytes) h = (h ^ c) * 1099511628211ull;
    return h;
}
u64 mix(u64 x) {
    x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ull;
    x = (x ^ (x >> 27)) * 0x94d049bb133111ebull;
    return x ^ (x >> 31);
}
u8 resultCode(string_view token) {
    for (u8 i = 0; i < 3; ++i) if (token == results[i]) return i;
    return 3;
}
u8 label(u8 result, bool white) { return white ? result : 2 - result; }
string_view trim(string_view s) {
    while (!s.empty() && s.front() <= ' ') s.remove_prefix(1);
    while (!s.empty() && s.back() <= ' ') s.remove_suffix(1);
    return s;
}

// Le 64 case occupano 32 byte. L'ultimo byte contiene diritti ed EP legale.
// Il lato al tratto diventa sempre bianco. Nessun contatore del PGN.
struct State {
    array<u8, 33> data{};
    int piece(int sq) const { return (data[sq / 2] >> ((sq % 2) * 4)) & 15; }
    void add(int sq, int p) { data[sq / 2] |= p << ((sq % 2) * 4); }
    int rights() const { return data[32] & 15; }
    int ep() const { return (data[32] >> 4) - 1; }
    bool operator==(const State&) const = default;
};
static_assert(sizeof(State) == 33);
struct StateHash {
    size_t operator()(const State& s) const {
        return fingerprint({reinterpret_cast<const char*>(s.data.data()), s.data.size()});
    }
};
using Set = unordered_set<State,StateHash>;
using Index = unordered_map<State,u8,StateHash>;
State encode(const Board& b) {
    State s;
    const bool invert = !b.white();
    int n = 0;
    for (int sq = 0; sq < 64; ++sq) {
        char c = b.piece(sq);
        if (c == '.') continue;
        int p = chess::position::pieceOffset[static_cast<unsigned char>(c)] / 64;
        s.add(invert ? sq ^ 56 : sq, 1 + (invert ? (p + 6) % 12 : p));
        ++n;
    }
    check(n <= 32, "Troppi pezzi");
    const int r = b.castlingRights();
    s.data[32] = (invert ? ((r & 3) << 2) | (r >> 2) : r) |
                 ((b.accumulator().epFile + 1) << 4);
    return s;
}
// Stesso gruppo di trasformazioni di replica/simmetrie.mjs. A parità di
// tratto canonico basta il riflesso orizzontale, o le otto isometrie senza
// pedoni. Il confronto delle orbite usa tutti i byte, anche a hash uguale.
State orbit(const State& s) {
    if (s.rights()) return s;
    bool pawns = s.ep() >= 0;
    State mirror;
    for (int i = 0; i < 64; ++i) {
        const int p = s.piece(i);
        mirror.add(i ^ 7, p);
        pawns |= p == 1 || p == 7;
    }
    if (s.ep() >= 0) mirror.data[32] = (8 - s.ep()) << 4;
    State best = mirror.data < s.data ? mirror : s;
    if (!pawns) for (int k = 2; k < 8; ++k) {
        State v;
        for (int i = 0; i < 64; ++i) {
            const int j = k & 4 ? (i & 7) * 8 + (i >> 3) : i;
            v.add(j ^ (k & 1 ? 7 : 0) ^ (k & 2 ? 56 : 0), s.piece(i));
        }
        if (v.data < best.data) best = v;
    }
    return best;
}
struct Record {
    array<u16, 38> x;
    u8 y, zero;
    u16 count;
};
static_assert(sizeof(Record) == 80);
struct Example { State s; u8 y; };
static_assert(sizeof(Example) == 34);
Record record(const Example& e, u16 count) {
    Record r{};
    r.x.fill(782);
    size_t k = 0;
    for (int i = 0; i < 64; ++i) if (int p = e.s.piece(i)) r.x[k++] = (p - 1) * 64 + i;
    sort(r.x.begin(), r.x.begin() + k);
    r.x[k++] = 768;
    for (int i = 0; i < 4; ++i) if (e.s.rights() & (1 << i)) r.x[k++] = 770 + i;
    if (e.s.ep() >= 0) r.x[k++] = 774 + e.s.ep();
    r.y = e.y;
    r.count = count;
    return r;
}
State unpack(const Record& r) {
    State s;
    for (u16 i : r.x) {
        if (i < 768) s.add(i % 64, i / 64 + 1);
        else if (i >= 770 && i < 774) s.data[32] |= 1 << (i - 770);
        else if (i >= 774 && i < 782) s.data[32] |= (i - 773) << 4;
    }
    check(r.y < 3 && !r.zero && r.count && record({s,r.y}, r.count).x == r.x, "Record invalido");
    return s;
}
Set readFen(const fs::path& path) {
    Set set;
    ifstream in(path, ios::binary);
    string line;
    while (getline(in, line)) if (!trim(line).empty()) set.insert(orbit(encode(Board(line))));
    check(in.eof() && !in.bad(), "Elenco FEN illeggibile");
    return set;
}

bool fileLetter(char c) { return c >= 'a' && c <= 'h'; }
bool digit(char c) { return c >= '0' && c <= '9'; }
bool rankDigit(char c) { return c >= '1' && c <= '8'; }
// Decodifica la SAN solo sulla lista delle mosse legali. Ambiguità,
// promozioni incomplete e catture incoerenti invalidano la partita.
bool parseMove(const Board& b, const vector<Move>& legal, string_view san, Move& chosen) {
    if (san == "O-O" || san == "O-O-O" || san == "0-0" || san == "0-0-0") {
        int base = b.white() ? 0 : 56;
        chosen = {base + 4, base + (san.size() == 3 ? 6 : 2)};
        return chess::position::kind(b.piece(chosen.from)) == 'k' &&
               find(legal.begin(),legal.end(),chosen) != legal.end();
    }
    char promotion = 0;
    if (san.size() >= 4 && san[san.size()-2] == '=') {
        if (string_view("QRBN").find(san.back()) == string_view::npos) return false;
        promotion = chess::position::kind(san.back());
        san.remove_suffix(2);
    }
    if (san.size() < 2 || !fileLetter(san[san.size()-2]) || !rankDigit(san.back())) return false;
    const int to = san[san.size()-2] - 'a' + (san.back() - '1') * 8;
    san.remove_suffix(2);
    char piece = 'p';
    if (!san.empty() && string_view("KQRBN").find(san.front()) != string_view::npos) {
        piece = chess::position::kind(san.front());
        san.remove_prefix(1);
    }
    const bool capture = san.ends_with("x");
    if (capture) san.remove_suffix(1);
    int file = -1, rank = -1;
    if (!san.empty() && fileLetter(san.front())) {
        file = san.front() - 'a';
        san.remove_prefix(1);
    }
    if (!san.empty() && rankDigit(san.front())) {
        rank = san.front() - '1';
        san.remove_prefix(1);
    }
    if (!san.empty() || (piece == 'p' && (rank >= 0 || (file >= 0) != capture))) return false;
    bool found = false;
    for (const Move& m : legal) {
        if (m.to != to || m.promotion != promotion || chess::position::kind(b.piece(m.from)) != piece) continue;
        if ((file >= 0 && (m.from & 7) != file) || (rank >= 0 && (m.from >> 3) != rank)) continue;
        if (piece == 'k' && abs(m.from - m.to) == 2) continue;
        if (capture != b.isCapture(m) || found) return false;
        chosen = m;
        found = true;
    }
    return found;
}

enum Status : u8 { valid, badResult, outOfTime, abnormal, setup, malformed,
                   illegalMove, inconsistent, shortGame, duplicate, noSamples, statusCount };
constexpr array<string_view,statusCount> labels{
    "valide", "risultato", "tempo", "termineTecnicoOAnomalo", "posizioneOVariante",
    "sintassi", "mossaIllegale", "terminaleIncoerente", "menoDiOttoSemimosse",
    "lineaDuplicata", "solePosizioniProtette"
};
struct Game {
    u8 result = 3;
    bool missingTermination = false;
    Status status = valid;
    vector<u16> sequence;
    vector<Example> samples;
};

Status parseGame(string_view pgn, Game& g) {
    string_view termination;
    bool custom = false, bad = false, haveResult = false, haveTermination = false;
    while (true) {
        pgn = trim(pgn);
        if (!pgn.starts_with("[")) break;
        size_t end = pgn.find('\n');
        auto line = trim(pgn.substr(0,end));
        pgn.remove_prefix(end == pgn.npos ? pgn.size() : end + 1);
        auto quote = line.find('"'), last = line.rfind('"');
        if (quote == line.npos || last <= quote || !line.ends_with("]")) { bad = true; continue; }
        auto key = trim(line.substr(1,quote-1));
        auto value = line.substr(quote+1,last-quote-1);
        if (key == "Result") {
            bad |= haveResult;
            haveResult = true;
            g.result = resultCode(value);
        } else if (key == "Termination") {
            bad |= haveTermination;
            haveTermination = true;
            termination = value;
        } else if (key == "FEN" || (key == "SetUp" && value != "0") ||
                   (key == "Variant" && value != "Standard")) custom = true;
    }
    g.missingTermination = !haveTermination;
    if (g.result == 3) return badResult;
    if (termination == "Time forfeit" || termination == "Time out") return outOfTime;
    if (termination != "Normal") return abnormal;
    if (custom) return setup;
    if (bad) return malformed;
    static const Board start;
    Board b = start;
    vector<Example> before;
    before.reserve(128);
    g.sequence.reserve(128);
    bool ended = false, mate = false;
    int variation = 0;
    while (!pgn.empty()) {
        auto c = pgn.front();
        if (c <= ' ') { pgn.remove_prefix(1); continue; }
        if (c == '{' || c == ';') {
            size_t end = pgn.find(c == '{' ? '}' : '\n');
            if (end == pgn.npos && c == '{') return malformed;
            pgn.remove_prefix(end == pgn.npos ? pgn.size() : end+1);
            continue;
        }
        if (c == '}' || (c == ')' && !variation)) return malformed;
        if (c == '(' || c == ')') {
            variation += c == '(' ? 1 : -1;
            pgn.remove_prefix(1);
            continue;
        }
        if (c == '$') {
            pgn.remove_prefix(1);
            if (pgn.empty() || !digit(pgn.front())) return malformed;
            while (!pgn.empty() && digit(pgn.front())) pgn.remove_prefix(1);
            continue;
        }
        size_t n = 0;
        while (n < pgn.size() && pgn[n] > ' ' && pgn[n] != '{' && pgn[n] != '}' &&
               pgn[n] != '(' && pgn[n] != ')' && pgn[n] != ';' && pgn[n] != '$') ++n;
        auto token = pgn.substr(0,n);
        pgn.remove_prefix(n);
        if (variation) continue;
        if (ended) return malformed;
        if (digit(token.front()) || token.front() == '.') {
            size_t i = 0;
            while (i < n && digit(token[i])) ++i;
            if (i < n && token[i] == '.') {
                while (i < n && token[i] == '.') ++i;
                token.remove_prefix(i);
                if (token.empty()) continue;
            }
        }
        if (resultCode(token) < 3 || token == "*") {
            if (resultCode(token) != g.result) return badResult;
            ended = true;
            continue;
        }
        while (token.ends_with("!") || token.ends_with("?")) token.remove_suffix(1);
        if (token.empty() || token == "e.p.") continue;
        if (mate) return inconsistent;
        mate = token.ends_with("#");
        bool checkMarker = mate || token.ends_with("+");
        while (token.ends_with("+") || token.ends_with("#")) token.remove_suffix(1);
        auto legal = b.legal();
        if (b.result(legal) != Result::Ongoing) return inconsistent;
        Move m;
        if (!parseMove(b, legal, token, m)) return illegalMove;
        before.push_back({encode(b),label(g.result,b.white())});
        int promo = m.promotion ? static_cast<int>(string_view("qrbn").find(m.promotion)) + 1 : 0;
        g.sequence.push_back(m.from | (m.to << 6) | (promo << 12));
        b.make(m);
        if (checkMarker && !b.inCheck()) return illegalMove;
    }
    if (variation) return malformed;
    if (!ended) return badResult;
    auto final = b.result(b.legal());
    if (mate && final != Result::Mate) return inconsistent;
    if (final != Result::Ongoing && g.result != (final == Result::Mate ? (b.white() ? 2 : 0) : 1))
        return inconsistent;
    if (before.size() < 8) return shortGame;
    const auto key = string_view(reinterpret_cast<const char*>(g.sequence.data()), g.sequence.size()*2);
    size_t phase = mix(fingerprint(key) ^ sampleSeed) % 8;
    for (size_t i = phase; i < before.size(); i += 8) g.samples.push_back(before[i]);
    return valid;
}

struct Group {
    u64 games = 0, rows = 0, unique = 0;
    array<u64,3> y{};
    void append(ofstream& stream, const vector<Example>& chosen) {
        if (chosen.empty()) return;
        check(chosen.size() <= numeric_limits<u16>::max(), "Partita troppo lunga");
        for (auto& e : chosen) {
            const auto v = record(e, static_cast<u16>(chosen.size()));
            stream.write(reinterpret_cast<const char*>(&v),sizeof v);
            ++rows;
            ++y[e.y];
        }
        ++games;
    }
    void json(ostream& out) const {
        out << "{\"partite\":" << games << ",\"righe\":" << rows << ",\"orbite\":" << unique
            << ",\"WDL\":[" << y[0] << ',' << y[1] << ',' << y[2] << "]}";
    }
};
struct Counts {
    array<u64,4> outcomes{};
    array<u64,statusCount> reasons{};
    u64 games = 0, missingTermination = 0, conflicts = 0, reassigned = 0;
    u64 plies = 0, legal = 0, duplicates = 0, sampled = 0, blocked = 0, overlaps = 0;
};
struct Output {
    fs::path path;
    ofstream out;
    void open(const fs::path& dir, string_view group) {
        path = dir / (string(group) + ".bin");
        out.exceptions(ios::badbit | ios::failbit);
        out.open(path.string()+".tmp",ios::binary | ios::trunc);
    }
    void publish() {
        out.close();
        fs::rename(path.string()+".tmp",path);
    }
};

// Tutti i byte del frammento sono verificati prima di riutilizzarlo.
// Ripresa deterministica anche se una scrittura si interrompe prima del rename.
template<class T> void add(string& s, const T& v) {
    static_assert(is_trivially_copyable_v<T>);
    s.append(reinterpret_cast<const char*>(&v),sizeof v);
}
template<class T> T take(string_view& s) {
    static_assert(is_trivially_copyable_v<T>);
    T v;
    check(s.size() >= sizeof v,"Registro troncato");
    memcpy(&v,s.data(),sizeof v);
    s.remove_prefix(sizeof v);
    return v;
}
string chunk(const vector<string>& games, fs::path file) {
    u64 source = offset;
    for (auto& pgn : games) source = fingerprint(pgn,source);
    constexpr u64 version = 0x414e444441540301ull;
    if (fs::exists(file)) {
        string data(fs::file_size(file),'\0');
        ifstream stream(file,ios::binary);
        check(bool(stream.read(data.data(), data.size())), "Registro illeggibile");
        string_view view(data);
        const auto expected = take<u64>(view);
        check(expected == fingerprint(view),"Registro dati corrotto");
        check(take<u64>(view)==version && take<u64>(view)==source &&
              take<u64>(view)==games.size(),"Sorgente o frammento cambiato");
        return string(view);
    }
    vector<Game> parsed(games.size());
    atomic<size_t> cursor{0};
    {
        vector<jthread> workers;
        for (int k = 0; k < 10; ++k) workers.emplace_back([&]{
            while (true) {
                size_t start = cursor.fetch_add(16);
                if (start >= games.size()) break;
                for (size_t j = start; j < min(start+16,games.size()); ++j)
                    parsed[j].status = parseGame(games[j],parsed[j]);
            }
        });
    }
    string data;
    add(data,version); add(data,source); add(data,u64(games.size()));
    const auto header = data.size();
    for (const auto& g : parsed) {
        add(data,g.result);
        add(data,u8(g.missingTermination));
        add(data,u8(g.status));
        if (g.status != valid) continue;
        add(data,u32(g.sequence.size()));
        data.append(reinterpret_cast<const char*>(g.sequence.data()),2*g.sequence.size());
        add(data,u32(g.samples.size()));
        data.append(reinterpret_cast<const char*>(g.samples.data()),sizeof(Example)*g.samples.size());
    }
    const auto checksum = fingerprint(data);
    ofstream out(file.string()+".tmp",ios::binary);
    out.write(reinterpret_cast<const char*>(&checksum),sizeof checksum);
    out.write(data.data(),data.size());
    out.close();
    check(bool(out),"Scrittura frammento fallita");
    fs::rename(file.string()+".tmp",file);
    return data.substr(header);
}
struct Corpus {
    Set blocked, study;
    Index index;
    unordered_map<string,u8> lines;
    array<Group,3> groups{};
    array<Output,3> bins;
    Counts counts;
    fs::path dir;
    size_t files = 0;
    Corpus(const fs::path& out, const fs::path& protectedFile, const fs::path& studyFile)
        : blocked(readFen(protectedFile)), dir(out) {
        if (!studyFile.empty()) study = readFen(studyFile);
        for (auto& s : study) check(!blocked.contains(s), "Studio e prova sovrapposti");
        for (int k = 0; k < 3; ++k) bins[k].open(dir,names[k]);
    }
    void assign(string_view moves, string_view examples) {
        u64 h = mix(fingerprint(moves)^splitSeed) % 100;
        u8 split = h < 90 ? 0 : h < 95 ? 1 : 2;
        struct Candidate { Example example; State key; u8 owner; };
        vector<Candidate> clean;
        bool available = false;
        while (!examples.empty()) {
            const Example e = take<Example>(examples);
            const State key = orbit(e.s);
            if (blocked.contains(key)) { ++counts.blocked; continue; }
            auto where = index.find(key);
            u8 owner = where != index.end() ? where->second : study.contains(key) ? 0 : split;
            clean.push_back({e,key,owner});
            available |= owner == split;
        }
        if (clean.empty()) { ++counts.reasons[noSamples]; return; }
        if (!available) {
            ++counts.reassigned;
            split = clean.front().owner;
        }
        vector<Example> chosen;
        for (const auto& c : clean) {
            if (c.owner != split) { ++counts.overlaps; continue; }
            auto [where,inserted] = index.emplace(c.key,split);
            check(where->second == split,"Contaminazione fra partizioni");
            check(!split || !study.contains(c.key),"Studio in val o test");
            groups[split].unique += inserted;
            chosen.push_back(c.example);
        }
        check(!chosen.empty(),"Partita priva di esempi");
        groups[split].append(bins[split].out,chosen);
        ++counts.reasons[valid];
    }
    void process(vector<string>& games) {
        if (games.empty()) return;
        checkpoint(dir);
        auto file = dir / ("frammento-" + to_string(files) + ".dat");
        string data = chunk(games,file);
        ++files;
        string_view bytes(data);
        for (size_t i = 0; i < games.size(); ++i) {
            ++counts.games;
            auto res = take<u8>(bytes);
            ++counts.outcomes.at(res);
            counts.missingTermination += take<u8>(bytes);
            u8 status = take<u8>(bytes);
            if (status != valid) { ++counts.reasons.at(status); continue; }
            ++counts.legal;
            u32 n = take<u32>(bytes);
            counts.plies += n;
            check(n*2ull <= bytes.size(),"Sequenza incompleta");
            string_view moves = bytes.substr(0,n*2ull);
            bytes.remove_prefix(moves.size());
            u32 m = take<u32>(bytes);
            check(m && m*sizeof(Example) <= bytes.size(),"Esempi incompleti");
            string_view examples = bytes.substr(0,m*sizeof(Example));
            bytes.remove_prefix(examples.size());
            counts.sampled += m;
            const auto [it,inserted] = lines.emplace(string(moves),res);
            if (!inserted) {
                ++counts.reasons[duplicate];
                counts.duplicates += m;
                counts.conflicts += it->second != res;
                continue;
            }
            assign(moves,examples);
        }
        check(bytes.empty(),"Frammento non consumato");
        games.clear();
        ofstream progress(dir / "avanzamento.tmp",ios::binary);
        progress << "{\"frammenti\":" << files << ",\"partite\":" << counts.games
                 << ",\"valide\":" << counts.reasons[valid] << "}\n";
        progress.close();
        check(bool(progress),"Avanzamento illeggibile");
        fs::rename(dir / "avanzamento.tmp",dir / "avanzamento.json");
        checkpoint(dir);
    }
    void run() {
        vector<string> games;
        string pgn,line;
        auto finish = [&]{
            if (pgn.empty()) return;
            games.push_back(std::move(pgn));
            pgn.clear();
            if (games.size() == chunkSize) process(games);
        };
        auto consume = [&](string_view row) {
            if (row.starts_with("\xef\xbb\xbf")) row.remove_prefix(3);
            auto text = trim(row);
            if (text.starts_with("[Event ") || text.starts_with("[Event\t")) finish();
            if (pgn.empty() && text.empty()) return;
            if (pgn.empty()) check(text.starts_with("[Event"),"Manca Event in testa al PGN");
            pgn.append(row);
            pgn.push_back('\n');
        };
        vector<char> buf(1<<20);
        size_t bytes = 0;
        while (size_t n = fread(buf.data(),1,buf.size(),stdin)) {
            bytes += n;
            const char* p = buf.data();
            const char* end = p+n;
            while (p < end) {
                auto lf = static_cast<const char*>(memchr(p,'\n',end-p));
                if (!lf) { line.append(p,end-p); break; }
                if (!line.empty()) {
                    line.append(p,lf-p);
                    consume(line);
                    line.clear();
                } else consume(string_view(p,lf-p));
                p = lf+1;
            }
        }
        check(feof(stdin) && !ferror(stdin),"Errore di lettura PGN");
        if (!line.empty()) consume(line);
        finish();
        process(games);
        check(files && counts.games, "Archivio vuoto");
        check(!fs::exists(dir / ("frammento-" + to_string(files) + ".dat")),"Archivio ridotto");
        u64 totalGames = 0, totalRows = 0;
        for (int k = 0; k < 3; ++k) {
            totalGames += groups[k].games;
            totalRows += groups[k].rows;
            bins[k].publish();
        }
        u64 s = 0;
        for (auto n : counts.reasons) s += n;
        check(s == counts.games && counts.reasons[valid] == totalGames, "Bilancio partite");
        check(totalRows + counts.duplicates + counts.blocked + counts.overlaps == counts.sampled,
              "Bilancio esempi");
        cout << "{\"partite\":" << counts.games << ",\"bytePGN\":" << bytes
             << ",\"frammenti\":" << files << ",\"risultati\":{";
        for (size_t i = 0; i < results.size(); ++i)
            cout << (i ? ",\"" : "\"") << results[i] << "\":" << counts.outcomes[i];
        cout << "},\"senzaTermination\":" << counts.missingTermination << ",\"scarti\":{";
        for (size_t i = 1; i < statusCount; ++i)
            cout << (i > 1 ? ",\"" : "\"") << labels[i] << "\":" << counts.reasons[i];
        cout << "},\"legaliDopoFiltri\":" << counts.legal
             << ",\"semimosseLegaliDopoFiltri\":" << counts.plies
             << ",\"duplicatiConEsitoDiverso\":" << counts.conflicts
             << ",\"partiteUniche\":" << lines.size()
             << ",\"partiteUsate\":" << totalGames
             << ",\"partiteRiassegnate\":" << counts.reassigned
             << ",\"campioniPrimaDellaDeduplica\":" << counts.sampled
             << ",\"campioniDuplicati\":" << counts.duplicates
             << ",\"campioniProtetti\":" << counts.blocked
             << ",\"campioniAltraPartizione\":" << counts.overlaps
             << ",\"righe\":" << totalRows
             << ",\"orbite\":" << index.size()
             << ",\"protette\":" << blocked.size() << ",\"studio\":" << study.size();
        for (int k = 0; k < 3; ++k) {
            cout << ",\"" << names[k] << "\":";
            groups[k].json(cout);
        }
        cout << "}\n";
    }
};

// Rilettura degli esempi effettivi. Le colonne y e count non intervengono
// nell'identità di una posizione. Anche il controllo di separazione fra
// partizioni riparte dai file finali e non dalla decisione di assegnazione.
void load(const fs::path& dir, int k, const Set& blocked, Index& index, Set& own) {
    auto path = dir / (string(names[k])+".bin");
    ifstream in(path,ios::binary);
    Record row;
    size_t i = 0;
    while (in.read(reinterpret_cast<char*>(&row),sizeof row)) {
        if (i++ % 65536 == 0) checkpoint(dir);
        auto key = orbit(unpack(row));
        check(!blocked.contains(key),"Radice protetta tra gli esempi");
        if (k == 3) {
            auto it = index.find(key);
            check(it == index.end() || it->second == 0,"Esperienza sovrapposta a val/test");
            own.insert(key);
        } else {
            auto entry = index.emplace(key,k).first;
            check(entry->second == k,"Campioni umani sovrapposti");
        }
    }
    check(in.eof() && !in.bad() && i*sizeof row == fs::file_size(path),"Esempi illeggibili");
}
struct Cross {
    u64 total = 0, roots = 0;
    array<u64,4> found{};
    void json(ostream& out) const {
        out << "{\"righe\":" << total << ",\"protette\":" << roots;
        for (size_t k = 0; k < 4; ++k)
            out << ",\"" << names[k] << "\":" << found[k];
        out << '}';
    }
};
void generated(const fs::path& dir, const Set& blocked, bool self) {
    Index index;
    Set own;
    for (int k = 0; k < (self ? 3 : 4); ++k) load(dir,k,blocked,index,own);
    const array<string_view,4> roles{"libro","radice","seguito","fine"};
    array<Cross,4> cross{};
    string line;
    u64 id = 0;
    u8 outcome = 3;
    int previous = 0;
    Output bin;
    Group part;
    if (self) bin.open(dir,"self");
    vector<Example> samples;
    auto finish = [&]{
        if (!id) return;
        check(previous > 0,"Partita senza mosse fuori libro");
        if (self) {
            part.append(bin.out,samples);
            samples.clear();
        }
    };
    while (getline(cin,line)) {
        string_view t = trim(line);
        if (t.empty()) continue;
        auto field = [&]{
            auto tab = t.find('\t');
            check(tab != t.npos,"Riga TSV troncata");
            auto f = t.substr(0,tab);
            t.remove_prefix(tab+1);
            return f;
        };
        auto number = field();
        check(!number.empty() && number.size() <= 9 && all_of(number.begin(),number.end(),digit),
              "ID esperienza invalido");
        u64 current = stoull(string(number));
        auto res = resultCode(field());
        auto role = field();
        check(res < 3 && current > 0,"Risultato o ID invalido");
        if (current != id) {
            checkpoint(dir);
            finish();
            check(current == id+1,"ID mancanti o duplicati");
            ++id;
            outcome = res;
            previous = 0;
        }
        check(outcome == res,"Esiti diversi nella stessa partita");
        int kind = role == "libro" ? 0 : role == "gioco" ? (previous ? 2 : 1) : role == "fine" ? 3 : -1;
        check(kind >= previous && previous != 3 && !(kind == 3 && previous == 0),"Ordine TSV invalido");
        previous = kind;
        Board b{string(t)};
        State s = encode(b), key = orbit(s);
        auto& stats = cross[kind];
        ++stats.total;
        auto it = index.find(key);
        if (it != index.end()) ++stats.found[it->second];
        if (!self && own.contains(key)) ++stats.found[3];
        bool protectedRoot = blocked.contains(key);
        stats.roots += protectedRoot;
        if (kind == 1) check(protectedRoot != self,"Radice inattesa");
        if (kind == 1 || kind == 2) {
            check(b.result(b.legal()) == Result::Ongoing,"Posizione terminale fra le decisioni");
            if (self && !protectedRoot && (it == index.end() || it->second == 0)) {
                samples.push_back({s,label(outcome,b.white())});
                own.insert(key);
            }
        }
    }
    check(cin.eof() && !cin.bad() && id, "TSV vuoto o incompleto");
    finish();
    checkpoint(dir);
    if (self) {
        part.unique = own.size();
        check(part.games == id,"Esperienza senza campioni disponibili");
        bin.publish();
    }
    cout << "{\"partite\":" << id << ",\"orbiteUmane\":" << index.size()
         << ",\"orbiteAutonome\":" << own.size();
    if (self) {
        cout << ",\"self\":";
        part.json(cout);
        cout << ",\"esclusiPerProtezione\":" << cross[1].roots+cross[2].roots
             << ",\"esclusiPerValidazione\":" << cross[1].found[1]+cross[2].found[1]
             << ",\"esclusiPerTest\":" << cross[1].found[2]+cross[2].found[2];
    }
    for (size_t i = 0; i < roles.size(); ++i) {
        cout << ",\"" << roles[i] << "\":";
        cross[i].json(cout);
    }
    cout << "}\n";
}
} // namespace

int main(int argc, char** argv) {
    try {
#ifdef _WIN32
        _setmode(_fileno(stdin), _O_BINARY);
        _setmode(_fileno(stdout), _O_BINARY);
#endif
        check(argc == 4 || argc == 5, "Uso dati umano|self|finale DIR protette.fen [studio.fen]");
        string_view mode = argv[1];
        fs::path dir(argv[2]);
        fs::create_directories(dir);
        checkpoint(dir);
        if (mode == "umano") {
            Corpus corpus(dir, argv[3], argc == 5 ? argv[4] : "");
            corpus.run();
        } else {
            check(argc == 4 && (mode == "self" || mode == "finale"), "Modalita non valida");
            generated(dir,readFen(argv[3]),mode == "self");
        }
        return 0;
    } catch (const Stop&) {
        return 75;
    } catch (const exception& e) {
        cerr << "Importazione interrotta. " << e.what() << '\n';
        return 1;
    }
}
