#pragma once

#include "board.hpp"

#include <atomic>
#include <chrono>
#include <functional>
#include <limits>

namespace chess {

using Clock = std::chrono::steady_clock;
constexpr int Mate = 30000;
constexpr int MaxPly = 256;
constexpr int MaxDepth = 128;
constexpr int Infinity = 32000;
constexpr std::size_t TableBytes = 120ULL << 20;

enum class SearchMode { AlphaBeta, PVS, Soglia, SogliaU3, SogliaConferma };
constexpr bool usesThreshold(SearchMode mode) {
    return mode == SearchMode::Soglia || mode == SearchMode::SogliaU3 ||
           mode == SearchMode::SogliaConferma;
}
enum class PvsStep { None, Probe, Research };
enum class QuestionKind { Witness = 0, Rival = 1, Confirmation = 2 };

// Da una radice giocabile si puo' dare matto alla prima semimossa,
// subirlo al piu' presto alla seconda. I limiti sono inclusivi.
struct Interval {
    int lower = -Mate + 2, upper = Mate - 1;
    bool exact() const { return lower == upper; }
    bool operator==(const Interval&) const = default;
};

struct Question {
    int depth;
    Move move;
    int threshold, value;  // Risposta fail-soft vista dalla radice.
    Interval before, after;
    QuestionKind kind;
    int previousUpper;  // Infinity fuori da SogliaU3 a d4.
    std::uint64_t nodes;
};

// Solo per la diagnostica. Un record per figlio ordinario completato a d4.
// parent e start sono numeri di visita, univoci anche in caso di trasposizione.
enum class ReplyExit { Searched, Table, Terminal, Claim };
struct DefenseTrace {
    std::uint64_t parent, start, nodes;
    int ply, alpha, beta, value;
    Move candidate, source, reply, tt, cutoff;
    ReplyExit exit = ReplyExit::Searched;
    int before = 0, after = 0;  // Posti da 1. Zero se manca una difesa legale.
    bool capture = false, cutCapture = false;
    std::uint64_t attemptStart = 0, attemptNodes = 0;
    int attemptScore = 0;
};

enum class ProfileMode { Off, Summary, Detail };
enum class Halt { None, Nodes, Deadline, Stop, Safety };

struct Priority;
struct Allocation;
struct Limits {
    int depth = MaxDepth;
    std::uint64_t nodes = std::numeric_limits<std::uint64_t>::max();
    SearchMode mode = SearchMode::AlphaBeta;
    Clock::time_point start = Clock::now();
    Clock::time_point deadline = Clock::time_point::max();
    bool reuseDefense = false;
    ProfileMode profile = ProfileMode::Off;
    Clock::time_point (*clock)(std::uint64_t nodes) = nullptr;  // Per le prove di scadenza.
    Priority* priority = nullptr;
    Allocation* allocation = nullptr;
};

struct Report {
    Move best;
    Interval interval;
    int depth = 0;  // Ultima iterazione completa, 0 se manca.
    Result terminal = Result::Ongoing;
    std::uint64_t nodes = 0, qnodes = 0, hits = 0;
    std::uint64_t evaluations = 0;
    std::uint64_t probes = 0, researches = 0;
    std::uint64_t questions = 0, interruptedQuestions = 0, openDecisions = 0;
    std::uint64_t selectionNs = 0;
    PvsStep interrupted = PvsStep::None;  // Fase PVS entrata e non conclusa.
    long long ms = 0;
    bool plyLimit = false;
    Halt halt = Halt::None;
};

enum class Bound : std::uint8_t { Exact, Lower, Upper };
struct Window {
    int alpha, beta;
    Bound type(int score) const {
        return score >= beta ? Bound::Lower : score <= alpha ? Bound::Upper : Bound::Exact;
    }
    bool operator==(const Window&) const = default;
};

}  // namespace chess
