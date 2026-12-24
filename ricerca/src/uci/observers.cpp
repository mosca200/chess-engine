#include "output.hpp"

namespace chess::uci {
namespace {

// La diagnostica storica pubblica le domande solo a questi due livelli.
bool traceLevel(int depth) {
    return depth == 3 || depth == 4;
}

}  // namespace

Observers Output::observers(SearchMode mode, bool trace) {
    Observers out;
    out.level = [this, mode](const Report& r) { iteration(r, mode); };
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
