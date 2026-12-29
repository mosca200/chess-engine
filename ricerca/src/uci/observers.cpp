#include "output.hpp"

namespace chess::uci {
namespace {

// La diagnostica storica pubblica le domande solo a questi due livelli.
bool traceLevel(int depth) {
    return depth == 3 || depth == 4;
}

void writeWork(std::ostream& json, const Work& w) {
    json << "{\"generations\":" << w.generations << ",\"legalMoves\":" << w.legalMoves
         << ",\"orders\":" << w.orders << ",\"orderedMoves\":" << w.orderedMoves
         << ",\"evaluations\":" << w.evaluations << ",\"generationNs\":" << w.generationNs
         << ",\"orderNs\":" << w.orderNs << ",\"evaluationNs\":" << w.evaluationNs << '}';
}

std::string profileLine(const Profile& p) {
    std::ostringstream json;
    json << "{\"depth\":" << p.depth << ",\"ordinary\":" << p.ordinary << ",\"entries\":" << p.entries
         << ",\"recursive\":" << p.recursive << ",\"ordinaryTT\":" << p.ordinaryTT << ",\"qTT\":" << p.qTT
         << ",\"standPat\":" << p.standPat << ",\"checks\":" << p.checks << ",\"evasions\":" << p.evasions
         << ",\"captures\":" << p.captures << ",\"promotions\":" << p.promotions << ",\"ordinaryWork\":";
    writeWork(json, p.ordinaryWork);
    json << ",\"qWork\":";
    writeWork(json, p.qWork);
    json << ",\"histogram\":[";
    bool first = true;
    for (const auto& [cost, count] : p.histogram) {
        if (!first) json << ',';
        first = false;
        json << '[' << cost << ',' << count << ']';
    }
    json << ']';
    if (p.example) {
        const auto& e = *p.example;
        json << ",\"example\":{\"path\":[";
        for (std::size_t i = 0; i < e.path.size(); ++i) {
            if (i) json << ',';
            json << '"' << e.path[i].uci() << '"';
        }
        json << "],\"cost\":" << e.cost << ",\"expanded\":" << e.cost - 1
             << ",\"maxPly\":" << e.maxPly << '}';
    }
    json << '}';
    return json.str();
}

}  // namespace

// Una sola riga dopo la ricerca, esclusivamente nel banco --p02-03.
// Il protocollo ordinario e il bestmove continuano a usare il Report.
void Output::evidence(const RootEvidence& trace, const Report& report) {
    const char* halt = report.halt == Halt::Nodes ? "nodes"
                     : report.halt == Halt::Stop ? "stop"
                     : report.halt == Halt::Deadline ? "deadline"
                     : report.halt == Halt::Safety ? "safety" : "none";
    std::ostringstream json;
    json << "{\"depth\":" << trace.depth << ",\"halt\":\"" << halt
         << "\",\"choice\":\"" << trace.alternative(report).uci() << "\",\"calls\":[";
    bool first = true;
    for (const auto& c : trace.calls) {
        const char* step = c.step == PvsStep::Probe ? "probe"
                         : c.step == PvsStep::Research ? "research" : "full";
        if (!first) json << ',';
        first = false;
        json << "[\"" << c.move.uci() << "\",\"" << step << "\"," << c.window.alpha
             << ',' << c.window.beta << ',' << c.before << ',' << c.nodes << ',';
        if (c.value) json << *c.value;
        else json << "null";
        json << ']';
    }
    json << "]}";
    send("info string p0203 ", json.str());
}

Observers Output::observers(SearchMode mode, bool trace, ProfileMode profile) {
    Observers out;
    out.level = [this, mode](const Report& r) { iteration(r, mode); };
    if (profile != ProfileMode::Off)
        out.profile = [this](const Profile& p) { send("info string profile ", profileLine(p)); };
    if (!trace) return out;
    out.initial = [this](int depth, Move move, Interval bounds, int u3) {
        if (traceLevel(depth))
            send("info string candidate ", depth, " ", move.uci(), " ", bounds.lower,
                 " ", bounds.upper, " ", u3);
    };
    out.question = [this](const Question& q) {
        if (traceLevel(q.depth))
            send("info string question ", q.depth, " ", q.move.uci(), " ", q.threshold,
                 " ", q.value, " ", static_cast<int>(q.kind), " ", q.previousUpper, " ", q.nodes);
    };
    out.defense = [this](const DefenseTrace& e) {
        send("info string defense ", e.parent, " ", e.start, " ", e.nodes, " ", e.ply,
             " ", e.alpha, " ", e.beta, " ", e.value, " ", e.candidate.uci(), " ", e.source.uci(),
             " ", e.reply.uci(), " ", e.tt.uci(), " ", e.cutoff.uci(), " ", static_cast<int>(e.exit),
             " ", e.before, " ", e.after, " ", e.capture, " ", e.cutCapture,
             " ", e.attemptStart, " ", e.attemptNodes, " ", e.attemptScore);
    };
    return out;
}

}  // namespace chess::uci
