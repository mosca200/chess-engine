#include "search.hpp"
#include "engine/local.hpp"

#include <algorithm>
#include <array>
#include <iostream>
#include <span>
#include <sstream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {
using namespace chess;

struct Counters {
    std::uint64_t nodes = 0, qChecks = 0, wrongStandPat = 0, quietClaims = 0;
    int pairs = 0, ties = 0, retainedOverFirst = 0, positions = 0, candidates = 0;
};

struct Variant {
    SearchMode mode;
    Search& engine;
    int comparisons = 0, ties = 0;
    std::uint64_t nodes = 0, qnodes = 0, hits = 0, probes = 0, researches = 0;
    std::uint64_t evaluations = 0, questions = 0, interrupted = 0, open = 0, selectionNs = 0;
    int openMultiple = 0, lowered = 0;
    std::uint64_t questionsD4 = 0, nodesD4 = 0;
    int rivalsD4 = 0, changedFirst = 0, equalUpper = 0, maxUpper = 0, tiedBestD4 = 0;
    int successes = 0, failures = 0;
    bool reuse = false;
    int reordered = 0, tried = 0;

    std::string label() const {
        const char* method = mode == SearchMode::AlphaBeta ? "AlphaBeta"
                           : mode == SearchMode::PVS ? "PVS"
                           : mode == SearchMode::SogliaU3 ? "SogliaU3"
                           : mode == SearchMode::SogliaConferma ? "SogliaConferma" : "Soglia";
        return std::string("metodo=") + method + (engine.bytes() ? " tt=1" : " tt=0") +
            (reuse ? " riuso=1" : "");
    }

    // Un solo rapporto finale per radice. I rapporti intermedi sono cumulativi.
    void add(const Report& r) {
        nodes += r.nodes;
        qnodes += r.qnodes;
        hits += r.hits;
        probes += r.probes;
        researches += r.researches;
        evaluations += r.evaluations;
        questions += r.questions;
        interrupted += r.interruptedQuestions;
        open += r.openDecisions;
        selectionNs += r.selectionNs;
    }
};

struct Candidate {
    Move move;
    int score;  // Prospettiva della radice, prima del reclamo corrente.
    bool declared;
    Interval bounds{-Mate + 2, Mate - 1};
    int previousUpper = Infinity;
};

struct Answer {
    int score = 0;
    std::vector<Move> optimal;
    std::vector<Candidate> candidates;
    Move best;
};

// Regola iniziale della radice, indipendente dall'ordinamento del motore.
// La centralita' e' il doppio della distanza dai bordi piu' vicini sui due assi.
int initialPriority(const Board& b, Move m) {
    auto material = [](char p) {
        switch (p) {
            case 'P': case 'p': return 100;
            case 'N': case 'n': return 320;
            case 'B': case 'b': return 330;
            case 'R': case 'r': return 500;
            case 'Q': case 'q': return 900;
            default: return 0;
        }
    };
    auto center = [](int sq) {
        constexpr int axis[] = {0, 2, 4, 6, 6, 4, 2, 0};
        return axis[sq / 8] + axis[sq % 8];
    };
    int priority = center(m.to) - center(m.from);
    if (m.promotion) priority += 20000 + material(m.promotion);
    if (b.isCapture(m)) {
        const char victim = b.piece(m.to) == '.' ? 'p' : b.piece(m.to);
        priority += 1000 + 16 * material(victim) - material(b.piece(m.from));
    }
    return priority;
}

Move firstOptimal(const Board& b, const std::vector<Move>& optimal) {
    // Gli ottimi sono ancora in ordine di generazione. max_element prende il
    // primo a pari priorita', come un ordinamento stabile della radice.
    return *std::max_element(optimal.begin(), optimal.end(), [&](Move a, Move c) {
        return initialPriority(b, a) < initialPriority(b, c);
    });
}

// Valori sempre dal punto di vista del Bianco. Il Nero minimizza.
// Il controllo visita tutti i figli ammessi dalle regole di foglia. Nessuna
// finestra, tabella o euristica di ordinamento della ricerca sotto esame.
int minimax(Board& b, int depth, int ply, Counters& count, Answer* root = nullptr) {
    if (ply >= MaxPly) throw std::runtime_error("Oracolo oltre MaxPly");
    if (++count.nodes > 2'000'000) throw std::runtime_error("Oracolo oltre il budget di collaudo");
    const int sign = b.white() ? 1 : -1;
    const auto legal = b.legal();
    const Result end = b.result(legal);
    if (end != Result::Ongoing) return end == Result::Mate ? sign * (ply - Mate) : 0;

    const auto better = [white = b.white()](int a, int c) {
        return white ? std::max(a, c) : std::min(a, c);
    };
    const bool claim = b.claimable();
    const bool inCheck = b.inCheck();
    // Alla radice controlla anche la scelta effettiva in caso di rinuncia.
    int best = claim && !root ? 0 : -sign * Infinity;
    if (depth == 0 && !inCheck) best = better(best, sign * evaluate(b));
    for (Move mv : legal) {
        const bool expand = depth > 0 || inCheck || b.isCapture(mv) || mv.promotion;
        b.make(mv);
        // Il giocatore puo' reclamare dichiarando questa mossa, anche se
        // tranquilla alla frontiera. Resta libero di giocare per vincere.
        const bool declared = b.claimable();
        // Ogni tranquilla e' gia' sulla scacchiera. Verifica lo scacco
        // risultante e tutte le risposte senza usare il filtro del motore.
        const bool quietMate = !expand && b.inCheck() && b.legal().empty();
        int value = expand || quietMate ? minimax(b, std::max(0, depth - 1), ply + 1, count)
                                        : -sign * Infinity;
        if (declared) value = better(value, 0);
        if (!expand && declared && !claim) ++count.quietClaims;
        b.undo();
        const int next = better(best, value);
        if (root) {
            Candidate candidate{mv, sign * value, declared};
            if (declared) candidate.bounds.lower = 0;
            root->candidates.push_back(candidate);
            if (next != best) root->optimal.clear();
            if (next == value) root->optimal.push_back(mv);
        }
        best = next;
    }
    if (depth == 0 && inCheck) {
        ++count.qChecks;
        // Solo diagnostica a posteriori, mai un'opzione di gioco.
        if (evaluate(b) > sign * best) ++count.wrongStandPat;
    }
    if (root) {
        if (claim) best = better(best, 0);
        root->score = sign * best;
    }
    return best;
}

void check(bool valid, const std::string& msg) {
    if (!valid) throw std::runtime_error(msg);
}

std::string range(Interval i) {
    return "[" + std::to_string(i.lower) + "," + std::to_string(i.upper) + "]";
}

bool contains(Interval i, int score) {
    return i.lower <= score && score <= i.upper;
}

// Ricostruzione dalla sola traccia pubblica. Ogni livello prende una copia
// nuova delle candidate dell'oracolo, gia' in ordine di precedenza.
struct Proof {
    std::vector<Candidate> moves;
    int guess;
    bool lowered = false;
    bool sawRival = false;
    bool confirmed = false, firstRaised = false;
    int firstRivals = 0, gain = 0;

    // Anche per la vincitrice si usa l'estremo della singola candidata,
    // prima del reclamo corrente. Move comprende il pezzo di promozione.
    void remember(const Proof& d3) {
        for (auto& c : moves) {
            const auto prior = std::find_if(d3.moves.begin(), d3.moves.end(),
                [&](const Candidate& p) { return p.move == c.move; });
            check(prior != d3.moves.end(), "Manca la mossa a d3 " + c.move.uci());
            c.previousUpper = prior->bounds.upper;
        }
    }

    void accept(const Question& q, int depth, Variant& variant, const std::string& mode, const std::string& fen) {
        std::ostringstream line;
        line << "Domanda " << mode << " d=" << q.depth << " mossa=" << q.move.uci()
             << " t=" << q.threshold << " risposta=" << q.value
             << " prima=" << range(q.before) << " dopo=" << range(q.after)
             << " fase=" << static_cast<int>(q.kind) << " U3=" << q.previousUpper << " nodi=" << q.nodes;
        const auto it = std::find_if(moves.begin(), moves.end(), [&](const auto& c) { return c.move == q.move; });
        if (it != moves.end()) line << " minimax=" << it->score;
        const auto detail = line.str() + " FEN=" + fen;
        check(q.depth == depth && it != moves.end(), "Livello o mossa errati " + detail);
        check(q.nodes > 0 && q.previousUpper == it->previousUpper,
              "Visite o U3 errati, U3 atteso=" + std::to_string(it->previousUpper) + " " + detail);
        check(q.before == it->bounds && contains(q.before, it->score), "Limiti iniziali errati " + detail);
        check(q.before.lower < q.threshold && q.threshold <= q.before.upper, "Soglia fuori intervallo " + detail);

        const auto leader = std::max_element(moves.begin(), moves.end(), [](const auto& a, const auto& b) {
            return a.bounds.lower < b.bounds.lower;
        });
        int target = -Infinity;
        std::vector<std::vector<Candidate>::iterator> eligible;
        for (auto rival = moves.begin(); rival != moves.end(); ++rival) {
            target = std::max(target, rival->bounds.upper);
            if (rival != leader && rival->bounds.upper >= leader->bounds.lower + (rival > leader))
                eligible.push_back(rival);
        }
        check(!eligible.empty(), "Domanda a decisione conclusa " + detail);
        if (target < guess) lowered = true;
        target = std::min(target, guess);
        const bool reached = leader->bounds.lower >= target;
        const bool firstChoice = reached && !firstRivals;
        if (firstChoice) {
            firstRivals = static_cast<int>(eligible.size());
            // L e' monotono. Confronto col minimo iniziale, incluso il reclamo.
            firstRaised = leader->bounds.lower > (leader->declared ? 0 : Interval{}.lower);
        }
        const bool confirm = variant.mode == SearchMode::SogliaConferma && depth == 4 &&
            firstChoice && firstRivals >= 2 && firstRaised && !leader->bounds.exact();
        const auto expected = confirm ? QuestionKind::Confirmation
                            : reached ? QuestionKind::Rival : QuestionKind::Witness;
        check(q.kind == expected, "Fase errata " + detail);
        if (confirm) {
            check(!confirmed && !sawRival && it == leader, "Conferma errata o ripetuta " + detail);
            confirmed = true;
            target = leader->bounds.lower + 1;
            gain = q.after.lower - q.before.lower;
            if (q.value >= target) {
                check(gain > 0, "Conferma senza aumento " + detail);
                ++variant.successes;
            } else {
                check(!gain && q.after.exact(), "Conferma negativa senza chiusura " + detail);
                ++variant.failures;
            }
            line << " conferma=" << (gain ? "riuscita" : "fallita") << " deltaL=" << gain
                 << " rivali=" << firstRivals << " prima=" << eligible.front()->move.uci();
        } else if (reached) {
            // Senza U3 le priorita' sono tutte uguali. max_element sceglie
            // il primo massimo, conservando l'ordine iniziale anche a pari U.
            const auto first = *std::max_element(eligible.begin(), eligible.end(), [](auto a, auto b) {
                return a->previousUpper < b->previousUpper;
            });
            check(it == first, "Rivale attesa=" + first->move.uci() + " " + detail);
            target = leader->bounds.lower + (it > leader);
            if (depth == 4) {
                ++variant.rivalsD4;
                line << " primaRivale=" << !sawRival << " stabile=" << eligible.front()->move.uci();
                if (variant.mode == SearchMode::SogliaU3) {
                    if (!sawRival && it != eligible.front()) ++variant.changedFirst;
                    if (it->previousUpper == Mate - 1) ++variant.maxUpper;
                    const auto tied = std::count_if(eligible.begin(), eligible.end(), [&](auto c) {
                        return c->previousUpper == it->previousUpper;
                    });
                    if (tied > 1) ++variant.equalUpper;
                    line << " pariU=" << tied << " ammissibili";
                    for (auto c : eligible) line << " " << c->move.uci() << "=" << c->previousUpper;
                }
            }
            sawRival = true;
        } else {
            const auto witness = std::find_if(moves.begin(), moves.end(),
                [&](const auto& c) { return c.bounds.upper >= target; });
            check(!firstRivals && it == witness, "Ordine della ricerca iniziale errato " + detail);
        }
        check(q.threshold == target, "Soglia attesa=" + std::to_string(target) + " " + detail);

        // Il valore fail-soft deve fornire un limite nella direzione corretta.
        // Il solo segno della risposta non basta a giustificare il nuovo estremo.
        Interval next = it->bounds;
        if (q.value >= q.threshold) {
            check(q.value <= it->score, "Limite inferiore eccessivo " + detail);
            next.lower = q.value;
        } else {
            check(q.value >= it->score, "Limite superiore insufficiente " + detail);
            next.upper = q.value;
        }
        check(q.after == next && q.before != next && contains(next, it->score),
              "Aggiornamento errato " + detail);
        it->bounds = next;
        std::cout << line.str() << '\n';
    }

    void finish(const Report& r, bool claim, Variant& variant, const std::string& mode,
                const std::string& fen) const {
        const auto winner = std::find_if(moves.begin(), moves.end(), [&](const auto& c) { return c.move == r.best; });
        const auto detail = mode + " d=" + std::to_string(r.depth) + " mossa=" + r.best.uci() + " FEN=" + fen;
        check(winner != moves.end(), "Scelta illegale " + detail);
        Interval final = winner->bounds;
        if (claim) {
            final.lower = std::max(final.lower, 0);
            final.upper = std::max(final.upper, 0);
        }
        check(r.interval == final, "Limiti della decisione attesi=" + range(final)
              + " osservati=" + range(r.interval) + " " + detail);
        std::cout << "Prova " << mode << " d=" << r.depth
                  << " stima=" << (moves.size() == 1 ? "nessuna" : std::to_string(guess)) << " abbassata=" << lowered
                  << " mossa=" << r.best.uci() << " giocabile=" << range(winner->bounds)
                  << " minimaxMossa=" << winner->score << " dichiarabile=" << winner->declared
                  << " reclamo=" << claim << " finale=" << range(final) << " legali=" << moves.size()
                  << " FEN=" << fen << '\n';
        for (auto rival = moves.begin(); rival != moves.end(); ++rival) {
            check(contains(rival->bounds, rival->score),
                  "Limiti non validi " + rival->move.uci() + range(rival->bounds) + " " + detail);
            if (rival == winner) continue;
            const int needed = winner->bounds.lower + (rival > winner);
            check(rival->bounds.upper < needed,
                  "Rivale non esclusa " + rival->move.uci() + range(rival->bounds)
                  + " t=" + std::to_string(needed) + " " + detail);
            std::cout << "  Esclusa " << rival->move.uci() << " limiti=" << range(rival->bounds)
                      << " minimax=" << rival->score << " dichiarabile=" << rival->declared
                      << " precede=" << (rival < winner) << " richiesta=" << needed << '\n';
        }
        if (!final.exact() && moves.size() > 1) ++variant.openMultiple;
        if (lowered) ++variant.lowered;
    }
};

struct Control {
    std::vector<Question> trace;
    std::array<Report, 4> levels;
};

void compare(const std::string& name, Board b, std::span<Variant> variants, Counters& count, int depth = 3) {
    check(b.result(b.legal()) == Result::Ongoing, "Radice terminale " + name);
    ++count.positions;
    // L'albero esaustivo di apertura con tutti gli scambi e le evasioni
    // cresce rapidamente. Limitiamo la profondita' nominale, mai le foglie.
    if (name == "iniziale") depth = 2;
    if (name == "dopo-e4") depth = 1;
    std::vector<Answer> expected(depth + 1);
    for (int d = 1; d <= depth; ++d) {
        const auto start = count.nodes;
        std::cout << "Oracolo caso=" << name << " d=" << d << std::flush;
        minimax(b, d, 0, count, &expected[d]);
        auto& ref = expected[d];
        check(!ref.optimal.empty(), name + " senza ottimi");
        const Move first = firstOptimal(b, ref.optimal);
        const Move previous = expected[d - 1].best;
        const auto end = ref.optimal.end();
        ref.best = std::find(ref.optimal.begin(), end, previous) != end ? previous : first;
        std::stable_sort(ref.candidates.begin(), ref.candidates.end(), [&](const auto& a, const auto& c) {
            if ((a.move == previous) != (c.move == previous)) return a.move == previous;
            return initialPriority(b, a.move) > initialPriority(b, c.move);
        });
        count.candidates += static_cast<int>(ref.candidates.size());
        ++count.pairs;
        if (ref.optimal.size() > 1) ++count.ties;
        if (ref.best != first) ++count.retainedOverFirst;
        std::cout << " nodi=" << count.nodes - start << " mossa=" << ref.best.uci()
                  << " punteggio=" << ref.score << " ottimi=" << ref.optimal.size()
                  << " primaOttima=" << first.uci() << " precedenza=" << (ref.best != first) << std::endl;
    }
    if (name == "infilata-bianco" || name == "infilata-nero") {
        const auto first = expected[1].optimal.front().uci();
        check(expected[1].optimal.size() == 1 && first == (b.white() ? "a1e1" : "a8e8")
              && expected[1].score > 0, "Infilata non dimostrata a d=1");
    }
    if (name == "triplice-annunciata")
        check(expected[1].score == 0 && expected[1].optimal.size() == 1
              && expected[1].optimal.front().uci() == "h7h8", "Reclamo annunciato non isolato");
    if (name == "matto-a-150")
        check(expected[1].score == Mate - 1, "Matto prevale su reclamo e 75 mosse");
    if (name == "sottopromozione")
        check(expected[1].best.uci() == "c7c8r" && expected[1].score == 524 &&
              expected[2].best == expected[1].best && expected[2].score == Mate - 3,
              "Matto con sottopromozione a d=2");
    if (name == "finale-uci")
        for (int d : {3, 4, 5})
            check(expected[d].score == Mate - 5 && expected[d].best.uci() == "e6f6",
                  "Matto in tre e precedenza nel finale UCI");
    if (name == "cambio-q")
        check(expected[1].best.uci() == "c7c8q" && expected[1].score == 908 &&
              expected[2].best.uci() == "c6d5" && expected[2].score == 916,
              "Cambio di decisione a d=2 per i test di stop");
    if (name == "difesa-q")
        check(expected[1].best.uci() == "h7h6" && expected[1].optimal.size() == 1,
              "Il re deve evitare il matto tranquillo a d=1");
    if (name == "matto-q")
        check(expected[1].score == -Mate + 2 && expected[1].optimal.size() == 2,
              "Distanza del matto tranquillo a d=1");
    if (name == "spareggio") {
        check(expected[1].best.uci() == "b3c4" && expected[1].optimal.size() == 1 &&
              expected[2].optimal.size() == 2 && firstOptimal(b, expected[2].optimal).uci() == "a1f6" &&
              expected[2].best == expected[1].best && expected[3].best.uci() == "a1f6" &&
              expected[3].optimal.size() == 1, "Spareggio non discriminante");
    }

    const std::atomic_bool stop{false};
    const auto fen = b.fen();
    std::array<Control, 2> controls;
    for (auto& variant : variants) {
        const std::string mode = "caso=" + name + " " + variant.label();
        Limits limits;
        limits.depth = depth;
        limits.mode = variant.mode;
        limits.reuseDefense = variant.reuse;
        const bool u3 = limits.mode == SearchMode::SogliaU3;
        const bool confirm = limits.mode == SearchMode::SogliaConferma;
        const bool threshold = usesThreshold(limits.mode);
        auto& control = controls[variant.engine.bytes() != 0];
        int completed = 0;
        std::uint64_t questions = 0, open = 0, questionNodes = 0;
        Proof proof{expected[1].candidates, expected[1].candidates.size() > 1 ? evaluate(b) : 0};
        std::size_t announced = 0;
        // Controlla l'ordine e la reinizializzazione anche delle mosse che
        // la decisione escludera' senza doverle interrogare.
        auto onRoot = [&](int d, Move mv, Interval bounds, int prior) {
            const auto context = mode + " d=" + std::to_string(d) + " mossa=" + mv.uci() + " FEN=" + fen;
            check(threshold && d == completed + 1 && announced < proof.moves.size(),
                  "Candidata inattesa " + context);
            const auto& c = proof.moves[announced++];
            check(c.move == mv && c.bounds == bounds && c.previousUpper == prior,
                  "Atteso " + c.move.uci() + range(c.bounds) + " U3=" + std::to_string(c.previousUpper)
                  + " osservato " + range(bounds) + " U3=" + std::to_string(prior) + " " + context);
        };
        auto onQuestion = [&](const Question& q) {
            if (!threshold || completed >= depth || announced != proof.moves.size())
                throw std::runtime_error(mode + " domanda inattesa FEN=" + fen + " d=" + std::to_string(q.depth)
                    + " mossa=" + q.move.uci() + " t=" + std::to_string(q.threshold)
                    + " prima=" + range(q.before) + " dopo=" + range(q.after));
            if (depth == 4 && limits.mode == SearchMode::Soglia) control.trace.push_back(q);
            if ((u3 && (q.depth < 4 || !proof.sawRival)) || (confirm && !variant.reuse && !proof.confirmed)) {
                const auto context = mode + " d=" + std::to_string(q.depth) + " FEN=" + fen;
                check(questions < control.trace.size(), "Prefisso piu' lungo " + context);
                const auto& original = control.trace[questions];
                check(q.depth == original.depth, "Livelli diversi " + context);
                if (q.kind == QuestionKind::Confirmation) {
                    check(original.kind == QuestionKind::Rival && q.move != original.move,
                          "Conferma fuori dal punto di scelta " + context);
                } else if (u3 && q.depth == 4 && q.kind == QuestionKind::Rival) {
                    check(original.kind == QuestionKind::Rival, "Fasi diverse " + context);
                    std::cout << "Prima rivale " << mode << " originale=" << original.move.uci()
                              << " variante=" << q.move.uci() << " U3=" << q.previousUpper << '\n';
                    if (name == "u3-prima")
                        check(original.move.uci() == "c2d2" && q.move.uci() == "c2c3",
                              "Prima rivale non discriminante " + context);
                } else {
                    check(q.kind == original.kind && q.move == original.move && q.threshold == original.threshold &&
                          q.before == original.before && q.after == original.after &&
                          q.value == original.value && q.nodes == original.nodes,
                          "Prefisso diverso " + context + " mossa=" + q.move.uci());
                }
            }
            proof.accept(q, completed + 1, variant, mode, fen);
            questionNodes += q.nodes;
            ++questions;
        };
        Report last;
        auto validate = [&](const Report& r) {
            const int d = ++completed;
            check(d <= depth && r.depth == d && !r.plyLimit, mode + " iterazione incompleta");
            const auto& ref = expected[d];
            if (!contains(r.interval, ref.score) || (!threshold && !r.interval.exact()) || ref.best != r.best) {
                throw std::runtime_error(mode + " d=" + std::to_string(d) + " FEN=" + fen +
                    " atteso=" + std::to_string(ref.score) + " " + ref.best.uci() + " ottenuto=" +
                    range(r.interval) + " " + r.best.uci());
            }
            if (threshold) {
                check(announced == proof.moves.size(), mode + " candidate mancanti FEN=" + fen);
                announced = 0;
                proof.finish(r, b.claimable(), variant, mode, fen);
                check(r.nodes == questionNodes + d, mode + " visite per domanda incoerenti FEN=" + fen);
                if (depth == 4 && !variant.reuse) {
                    auto& original = control.levels[d - 1];
                    if (limits.mode == SearchMode::Soglia) original = r;
                    else if (d < 4 || (confirm && !proof.confirmed))
                        check(original.best == r.best && original.interval == r.interval &&
                              original.nodes == r.nodes && original.questions == r.questions,
                              mode + " differenza senza intervento FEN=" + fen);
                }
                if (d == 4) {
                    variant.questionsD4 += r.questions - last.questions;
                    variant.nodesD4 += r.nodes - last.nodes;
                    if (ref.optimal.size() > 1) ++variant.tiedBestD4;
                    if (confirm) {
                        if (name == "conferma-si")
                            check(proof.gain > 0 && ref.optimal.size() == 2 && r.best.uci() == "c2d3",
                                  mode + " conferma riuscita o spareggio assente");
                        if (name == "conferma-passato" || name == "difesa-conferma")
                            check(proof.gain > 0 && r.best == last.best && r.best.uci() == "c3c4" &&
                                  ref.optimal.size() == 1 && ref.score == 137,
                                  mode + " la spinta del passato non e' confermata");
                        if (name == "conferma-no" || name == "difesa-conferma-negativa")
                            check(proof.confirmed && !proof.gain && last.best.uci() == "c3c4" &&
                                  r.best.uci() == "c2d3" && ref.optimal.size() == 1 && ref.score == 130,
                                  mode + " conferma fallita senza cambio della favorita");
                        if (name == "unica-rivale")
                            check(proof.firstRivals == 1 && proof.firstRaised && !proof.confirmed,
                                  mode + " rivale unica non isolata");
                        if (name == "minimo-reclamo")
                            check(proof.firstRivals >= 2 && !proof.firstRaised && !proof.confirmed,
                                  mode + " minimo iniziale non isolato");
                        if (name == "decisione-chiusa")
                            check(!proof.firstRivals && r.interval.exact() && !proof.confirmed,
                                  mode + " chiusura prima delle rivali assente");
                    }
                }
                if (!r.interval.exact()) ++open;
                if (d < depth) {
                    Proof next{expected[d + 1].candidates, r.interval.lower};
                    if (u3 && d == 3) {
                        next.remember(proof);
                        if (name == "u3-reclamo") {
                            const auto& best = next.moves.front();
                            check(best.move == r.best && best.previousUpper < 0 && r.interval == Interval{0, 0},
                                  mode + " reclamo corrente non discriminante");
                        }
                    }
                    proof = std::move(next);
                }
            }
            check(r.questions == questions && !r.interruptedQuestions && r.openDecisions == open,
                  mode + " conteggio domande o decisioni errato FEN=" + fen);
            check(variant.engine.bytes() || !r.hits, mode + " accesso inatteso alla TT");
            check(variant.mode == SearchMode::PVS || !r.probes, mode + " sondaggio inatteso");
            check(r.researches <= r.probes && r.qnodes <= r.nodes && r.hits <= r.nodes &&
                  r.questions <= r.nodes && r.nodes > last.nodes && r.evaluations >= last.evaluations,
                  mode + " contatori incoerenti FEN=" + fen);
            last = r;
            ++variant.comparisons;
            if (ref.optimal.size() > 1) ++variant.ties;
            std::cout << "Cumulativo " << mode << " d=" << d << " mossa=" << r.best.uci();
            if (r.interval.exact()) std::cout << " punteggio=" << r.interval.lower;
            std::cout << " limiti=" << range(r.interval) << " nodi=" << r.nodes << " qnodes=" << r.qnodes
                      << " hits=" << r.hits << " probes=" << r.probes << " researches=" << r.researches
                      << " valutazioni=" << r.evaluations << " domande=" << r.questions
                      << " interrotte=" << r.interruptedQuestions << " aperte=" << r.openDecisions << '\n';
        };
        Search::DefenseObserver onDefense;
        if (variant.reuse) onDefense = [&](const DefenseTrace& e) {
            check(completed == 3 && e.ply >= 1 && e.ply <= 3,
                  "Difesa fuori d4 o in quiescenza " + mode);
            if (e.before > e.after) ++variant.reordered;
            if (e.attemptNodes) ++variant.tried;
        };
        const auto result = variant.engine.run(b, limits, stop, validate, onQuestion, onRoot, onDefense);
        check(completed == depth && result.depth == depth && result.interval == last.interval &&
              result.best == last.best && result.questions == questions && result.openDecisions == open &&
              !result.interruptedQuestions && result.nodes == last.nodes, mode + " esito finale incoerente FEN=" + fen);
        variant.add(result);
    }
}

void priorityTests(Search& tt, Search& plain) {
    Counters count;
    std::array<Variant, 4> variants{{
        {SearchMode::Soglia, plain}, {SearchMode::Soglia, tt},
        {SearchMode::SogliaU3, plain}, {SearchMode::SogliaU3, tt}
    }};
    auto test = [&](const std::string& name, const std::string& fen) {
        compare(name, Board(fen), variants, count, 4);
    };
    test("u3-prima", "7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1");
    test("u3-parita", "8/8/5k2/8/8/2P5/3K4/8 w - - 0 1");
    test("u3-ordine", "8/8/4k3/8/4P3/3K4/8/8 w - - 0 1");
    test("u3-promozioni", "8/k1P5/2K5/8/8/8/8/8 w - - 0 1");
    // Il Bianco puo' reclamare subito, ma entrambe le mosse azzerano
    // il contatore. Il limite prima del reclamo e' negativo anche a d3.
    test("u3-reclamo", "8/8/1n6/1n6/8/8/P7/K1k5 w - - 100 51");
    for (const auto& v : variants) {
        std::cout << "Controllo d4 " << v.label() << " confrontiD1D4=" << v.comparisons
                  << " domandeD1D4=" << v.questions << " domandeD4=" << v.questionsD4
                  << " nodiD4=" << v.nodesD4 << " rivaliD4=" << v.rivalsD4
                  << " paritaSceltaD4=" << v.tiedBestD4;
        if (v.mode == SearchMode::SogliaU3)
            std::cout << " cambiPrimaRivale=" << v.changedFirst << " pariU=" << v.equalUpper
                      << " U3massimo=" << v.maxUpper;
        std::cout << '\n';
        check(v.comparisons == 4 * count.positions && v.tiedBestD4,
              v.label() + " copertura incompleta a d4");
        if (v.mode == SearchMode::SogliaU3)
            check(v.changedFirst && v.equalUpper && v.maxUpper, v.label() + " copertura U3 incompleta");
    }
    std::cout << "Minimax T03-01 radici=" << count.positions << " coppie=" << count.pairs
              << " confronti=" << variants.size() * count.pairs << " nodiMinimax=" << count.nodes
              << " differenze=0\n";
}

void confirmationTests(Search& tt, Search& plain) {
    Counters count;
    std::array<Variant, 4> variants{{
        {SearchMode::Soglia, plain}, {SearchMode::Soglia, tt},
        {SearchMode::SogliaConferma, plain}, {SearchMode::SogliaConferma, tt}
    }};
    auto test = [&](const std::string& name, const std::string& fen) {
        compare(name, Board(fen), variants, count, 4);
    };
    test("conferma-si", "7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1");
    // A d4 c3c4 passa da 123 a 137 cp e supera d2d3, che resta a 130.
    // Con il re in c2 la conferma fallisce e a d4 prevale c2d3.
    test("conferma-passato", "8/8/5k2/8/8/2P5/3K4/8 w - - 0 1");
    test("conferma-no", "8/8/5k2/8/8/2P5/2K5/8 w - - 0 1");
    test("unica-rivale", "7k/8/6P1/8/8/5K2/8/8 b - - 0 51");
    test("minimo-reclamo", "7k/8/8/8/8/8/P7/K7 b - - 99 51");
    test("decisione-chiusa", "7k/8/5KQ1/8/8/8/8/8 w - - 0 1");
    for (const auto& v : variants) {
        check(v.comparisons == 4 * count.positions && v.tiedBestD4, "Copertura " + v.label());
        if (v.mode == SearchMode::SogliaConferma)
            check(v.successes == 2 && v.failures == 1, "Conferme inattese " + v.label());
        std::cout << "Conferma d4 " << v.label() << " confrontiD1D4=" << v.comparisons
                  << " domandeD1D4=" << v.questions << " domandeD4=" << v.questionsD4
                  << " nodiD4=" << v.nodesD4 << " riuscite=" << v.successes
                  << " fallite=" << v.failures << " paritaSceltaD4=" << v.tiedBestD4 << '\n';
    }
    std::cout << "Minimax T03-02 radici=" << count.positions << " coppie=" << count.pairs
              << " confronti=" << variants.size() * count.pairs << " nodiMinimax=" << count.nodes
              << " differenze=0\n";
}

void defenseTests(Search& tt, Search& plain) {
    Counters count;
    std::array<Variant, 4> variants{{
        {SearchMode::PVS, plain}, {SearchMode::PVS, tt},
        {SearchMode::SogliaConferma, plain}, {SearchMode::SogliaConferma, tt}
    }};
    for (auto& v : variants) v.reuse = true;
    auto test = [&](const std::string& name, const std::string& fen) {
        compare("difesa-" + name, Board(fen), variants, count, 4);
    };
    test("tranquilla", "7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1");
    test("stessa-candidata", "7k/8/8/3p4/4P3/8/2K5/8 b - - 0 1");
    test("conferma", "8/8/5k2/8/8/2P5/3K4/8 w - - 0 1");
    test("conferma-negativa", "8/8/5k2/8/8/2P5/2K5/8 w - - 0 1");
    test("promozione", "8/k1P5/2K5/8/8/8/8/8 w - - 0 1");
    test("en-passant", "k7/8/8/3pP3/4K3/8/8/8 w - d6 0 2");
    test("reclamo", "7k/8/8/8/8/8/P7/K7 b - - 99 51");
    test("terminale", "7k/8/5KQ1/8/8/8/8/8 w - - 0 1");
    test("rivale", "7r/3k2p1/8/8/8/8/1P6/R3K3 w Q - 1 2");
    test("sondaggio", "7r/4k1p1/8/8/8/8/1P6/R3K3 w Q - 1 2");
    test("cattura", "4k3/6pr/8/8/8/8/1P6/R3K3 w Q - 1 2");
    std::uint64_t answers = 0, d4 = 0;
    for (const auto& v : variants) {
        check(v.comparisons == count.pairs && v.ties && v.tried && v.reordered >= v.tried,
              "Copertura riuso " + v.label());
        if (v.mode == SearchMode::PVS) check(v.probes && v.researches, "Copertura PVS " + v.label());
        else check(v.questionsD4 && v.successes && v.failures, "Copertura conferme " + v.label());
        answers += v.questions;
        d4 += v.questionsD4;
        std::cout << "Difese " << v.label() << " confronti=" << v.comparisons
                  << " domande=" << v.questions << " domandeD4=" << v.questionsD4
                  << " cambiOrdine=" << v.reordered << " tentativi=" << v.tried << '\n';
    }
    std::cout << "Minimax T03-04 radici=" << count.positions << " coppie=" << count.pairs
              << " confronti=" << variants.size() * count.pairs << " nodiMinimax=" << count.nodes
              << " risposte=" << answers << " risposteD4=" << d4 << " differenze=0\n";
}

// Prova la singola foglia anche quando nessuna scelta della radice
// costringerebbe il risolutore a raggiungerla con finestra aperta.
void quietMateTests(Search& tt, Search& plain) {
    Counters count;
    const std::atomic_bool stop{false};
    const Search::DefenseObserver observer;
    int leaves = 0;
    auto leaf = [&](const std::string& name, const char* fen, const char* move,
                    Result end = Result::Mate, const std::string& defense = "") {
        Board b(fen);
        const auto key = b.key(), history = b.historyKey();
        const auto legal = b.legal();
        auto restored = [&] {
            check(b.fen() == fen && b.key() == key && b.historyKey() == history &&
                  b.legal() == legal && b.repetitions() == 1, "Ripristino foglia " + name);
        };
        check(!b.inCheck() && b.play(move), "Mossa di prova " + name);
        const auto replies = b.legal();
        check(b.result(replies) == end, "Esito di prova " + name);
        if (!defense.empty())
            check(b.inCheck() && replies.size() == 1 && replies.front().uci() == defense,
                  "Difesa unica " + name);
        b.undo();
        restored();
        const int expected = (b.white() ? 1 : -1) * minimax(b, 0, 0, count);
        restored();
        check((expected == Mate - 1) == (end == Result::Mate), "Matto non isolato " + name);
        if (name == "reclamo") check(expected == 0, "Patta dichiarabile in quiescenza");
        for (bool profile : {false, true}) {
            detail::Table table(4096);
            table.beginSearch();
            Limits limits;
            Report report;
            detail::Budget budget{limits, stop, report};
            detail::Meter meter(ProfileMode::Summary);
            detail::Local local(table, budget, true, false, observer, profile ? &meter : nullptr);
            Move ignored;
            const int score = local.full(b, 0, ignored);
            restored();
            check(report.halt == Halt::None && score == expected, "Foglia " + name +
                  " atteso=" + std::to_string(expected) + " ottenuto=" + std::to_string(score));
            if (profile)
                check(report.nodes == report.qnodes && meter.level.qWork.generations + report.hits == report.nodes,
                      "Visite profilate " + name);
        }
        ++leaves;
        std::cout << "Foglia " << name << " mossa=" << move << " minimax=" << expected << '\n';
    };
    leaf("donna-150", "7k/8/5KQ1/8/8/8/8/8 w - - 149 76", "g6g7");
    leaf("torre", "7k/5K2/8/8/8/8/8/R7 w - - 0 1", "a1h1");
    leaf("alfiere", "k1N5/2K5/8/8/2B5/8/8/8 w - - 0 1", "c4d5");
    leaf("cavallo", "7k/5K1n/8/8/5N2/8/8/8 w - - 0 1", "f4g6");
    leaf("pedone", "7k/5K1p/6P1/8/8/8/8/8 w - - 0 1", "g6g7");
    leaf("spinta-doppia", "8/8/7p/5K1k/7b/8/6P1/8 w - - 0 1", "g2g4");
    leaf("scoperta", "k7/2K5/N7/8/8/8/8/R7 w - - 0 1", "a6c5");
    leaf("scoperta-re", "k7/3N4/K7/8/8/8/8/R7 w - - 0 1", "a6b6");
    leaf("arrocco-corto", "8/8/8/8/8/3P1k1P/3P3P/2N1K2R w K - 0 1", "e1g1");
    leaf("arrocco-lungo", "r3k1n1/1p3p2/1p1K1p2/8/8/8/8/8 b q - 0 1", "e8c8");
    leaf("cattura", "7k/5K2/8/8/8/8/8/R6r w - - 0 1", "a1h1");
    leaf("promozione", "7k/4P3/6K1/8/8/8/8/8 w - - 0 1", "e7e8r");
    leaf("interposizione", "5n1k/5K2/8/8/8/8/8/R7 w - - 0 1", "a1h1", Result::Ongoing, "f8h7");
    leaf("difesa-en-passant", "8/8/7p/5K1k/7p/8/6P1/8 w - - 0 1", "g2g4", Result::Ongoing, "h4g3");
    leaf("stallo", "7k/8/8/5KQ1/8/8/8/8 w - - 0 1", "g5g6", Result::Stalemate);
    leaf("reclamo", "7k/8/8/8/8/8/8/R3K3 b - - 99 51", "h8h7", Result::Ongoing);

    std::array<Variant, 10> variants{{
        {SearchMode::AlphaBeta, plain}, {SearchMode::AlphaBeta, tt},
        {SearchMode::PVS, plain}, {SearchMode::PVS, tt},
        {SearchMode::Soglia, plain}, {SearchMode::Soglia, tt},
        {SearchMode::SogliaU3, plain}, {SearchMode::SogliaU3, tt},
        {SearchMode::SogliaConferma, plain}, {SearchMode::SogliaConferma, tt}
    }};
    const Board escape("8/5K1k/8/8/8/8/8/3Q4 b - - 0 1");
    compare("cambio-q", Board("8/2P5/2K5/k7/8/8/8/8 w - - 0 1"), variants, count, 4);
    compare("difesa-q", escape, variants, count, 4);
    compare("matto-q", Board("8/5K1k/8/8/6Q1/8/8/8 b - - 0 1"), variants, count, 4);
    for (auto& v : variants) {
        check(v.comparisons == 12, "Confronti incompleti " + v.label());
        if (usesThreshold(v.mode)) continue;
        Limits limits{.depth = 1, .mode = v.mode};
        const auto first = v.engine.run(escape, limits, stop);
        limits.depth = 2;
        limits.nodes = first.nodes + 2;
        const auto partial = v.engine.run(escape, limits, stop);
        check(partial.halt == Halt::Nodes && partial.nodes == limits.nodes && partial.depth == 1 &&
              partial.best == first.best && partial.interval == first.interval, "Iterazione parziale " + v.label());
    }
    Counters ending;
    compare("finale-uci", Board("7k/8/4K3/8/8/8/8/1Q6 w - - 0 1"),
            std::span<Variant>(variants).first(6), ending, 5);
    std::cout << "Minimax finale UCI d1-d5, confronti=" << 6 * ending.pairs << " differenze=0\n";
    std::cout << "Minimax P02-08 foglie=" << leaves << " coppie=" << count.pairs
              << " confronti=" << variants.size() * count.pairs << " differenze=0\n";
}

void runTests() {
    Search tt, plain(0);
    Counters count;
    std::array<Variant, 6> variants{{
        {SearchMode::AlphaBeta, plain}, {SearchMode::AlphaBeta, tt},
        {SearchMode::PVS, plain}, {SearchMode::PVS, tt},
        {SearchMode::Soglia, plain}, {SearchMode::Soglia, tt}
    }};
    auto test = [&](const std::string& name, Board b) { compare(name, b, variants, count); };
    test("iniziale", Board());
    Board opening;
    check(opening.play("e2e4"), "e2e4");
    test("dopo-e4", opening);
    test("infilata-bianco", Board("4q3/8/8/4k3/8/8/8/R6K w - - 0 1"));
    test("infilata-nero", Board("r6k/8/8/8/4K3/8/8/4Q3 b - - 0 1"));
    test("unica-evasione", Board("7k/7R/6K1/8/8/8/8/8 b - - 0 1"));
    test("sottopromozione", Board("8/k1P5/2K5/8/8/8/8/8 w - - 0 1"));
    test("en-passant", Board("k7/8/8/3pP3/4K3/8/8/8 w - d6 0 2"));
    test("inchiodatura", Board("k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 2"));
    test("arrocco-corto", Board("4k2r/6p1/8/8/8/8/1P6/R3K3 b Qk - 0 1"));
    test("ricattura", Board("7k/8/3p1b2/4p3/3P4/8/8/K3R3 w - - 0 1"));
    test("50-annunciata", Board("7k/8/8/8/8/8/8/R3K3 b - - 99 51"));
    test("50-attuale", Board("7k/8/8/8/8/8/8/R3K3 b - - 100 51"));
    test("reclamo-q", Board("7k/8/8/8/8/8/8/R3K3 w - - 98 50"));
    test("matto-a-150", Board("7k/8/5KQ1/8/8/8/8/8 w - - 149 76"));
    Board cycle("7k/8/8/8/8/8/8/R3K3 w - - 0 1");
    for (auto mv : {"a1b1", "h8h7", "b1a1", "h7h8", "a1b1", "h8h7", "b1a1"})
        check(cycle.play(mv), "Ciclo di ripetizione");
    test("triplice-annunciata", cycle);
    test("stesso-fen-senza-storia", Board(cycle.fen()));
    check(cycle.play("h7h8") && cycle.claimable(), "Terza ripetizione");
    test("triplice-rinunciabile", cycle);
    for (auto mv : {"a1b1", "h8h7", "b1a1", "h7h8", "a1b1", "h8h7", "b1a1"})
        check(cycle.play(mv), "Ciclo fino alla quinta ripetizione");
    test("verso-quintupla", cycle);
    check(count.qChecks && count.wrongStandPat && count.quietClaims,
          "Copertura insufficiente di evasioni e reclami");
    check(count.positions == 18 && count.pairs == 51 && count.ties == 14, "Campione minimax cambiato");
    std::cout << "Campione originale coppie=" << count.pairs << " parita=" << count.ties
              << " confronti=" << variants.size() * count.pairs << " differenze=0\n";
    test("spareggio", Board("8/7k/8/8/8/1K6/8/Q7 w - - 0 1"));
    check(count.pairs == 54 && count.ties == 15 && count.retainedOverFirst == 2, "Copertura spareggi cambiata");
    int exact = 0, threshold = 0;
    std::uint64_t questions = 0, open = 0;
    for (const auto& v : variants) {
        check(v.comparisons == count.pairs && v.ties == count.ties, v.label() + " copertura incompleta");
        if (v.mode == SearchMode::PVS)
            check(v.probes && v.researches, v.label() + " mancano sondaggi o seconde ricerche");
        if (v.mode == SearchMode::Soglia) {
            check(v.openMultiple && v.lowered && v.questions,
                  v.label() + " manca una decisione aperta con rivali o una soglia troppo alta");
            threshold += v.comparisons;
            questions += v.questions;
            open += v.open;
        } else {
            exact += v.comparisons;
        }
        std::cout << "Totale " << v.label() << " confronti=" << v.comparisons << " parita=" << v.ties
                  << " nodi=" << v.nodes << " qnodes=" << v.qnodes << " hits=" << v.hits
                  << " probes=" << v.probes << " researches=" << v.researches
                  << " valutazioni=" << v.evaluations << " domande=" << v.questions
                  << " interrotte=" << v.interrupted << " aperte=" << v.open
                  << " aperteConRivali=" << v.openMultiple << " soglieAbbassate=" << v.lowered
                  << " selectionNs=" << v.selectionNs << '\n';
    }
    check(exact == 216 && threshold == 108, "Configurazioni mancanti");
    std::cout << "Minimax radici=" << count.positions << " profondita=1,2,3 coppie=" << count.pairs
              << " candidate=" << count.candidates << " confronti=" << exact + threshold
              << " riferimenti=" << exact << " soglia=" << threshold << " domande=" << questions
              << " aperte=" << open << " differenze=0 parita=" << count.ties
              << " precedenze=" << count.retainedOverFirst << " nodiMinimax=" << count.nodes
              << " scacchiQ=" << count.qChecks << " standPatErratiEvitati=" << count.wrongStandPat
              << " reclamiTranquilliQ=" << count.quietClaims << '\n';
    priorityTests(tt, plain);
    confirmationTests(tt, plain);
    defenseTests(tt, plain);
    quietMateTests(tt, plain);
}
}  // namespace

int main() {
    try {
        runTests();
        return 0;
    } catch (const std::exception& e) {
        std::cerr << "ERRORE minimax: " << e.what() << '\n';
        return 1;
    }
}
