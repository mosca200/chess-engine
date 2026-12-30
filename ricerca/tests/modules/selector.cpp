#include "engine/selector.hpp"
#include "search.hpp"
#include <iostream>
#include <stdexcept>

using namespace chess;

void verify(bool ok, int line) {
    if (!ok) throw std::runtime_error("Controllo AUTO-02 " + std::to_string(line));
}

#define check(...) verify((__VA_ARGS__), __LINE__)
int main() {
    Search engine;
    std::atomic_bool stop{false};
    Board pos;
    auto run = [&](Priority* p, std::uint64_t nodes) {
        return engine.run(pos, Limits{.nodes=nodes, .mode=SearchMode::PVS, .priority=p}, stop);
    };
    check(engine.bytes() == 120 * 1024 * 1024);
    for (auto n : {0, 1, 65535, 65536, 262144}) {
        Priority p(0);
        auto ref = run(nullptr, n);
        auto r = run(&p, n);
        check(r.nodes == static_cast<unsigned>(n) && ref.best == r.best && ref.depth == r.depth &&
              ref.interval == r.interval && ref.hits == r.hits && ref.evaluations == r.evaluations &&
              ref.researches == r.researches && ref.probes == r.probes && ref.qnodes == r.qnodes);
        if (n <= 65536) check(p.point.depth == 0 && p.action == 0);
    }
    int checkpoints = 0, pairs = 0;
    for (auto m : {"e2e4","e7e5","g1f3","b8c6","f1c4","g8f6",
                   "8/8/8/4k3/8/8/3P4/3K4 w - - 0 1",
                   "8/7p/6k1/8/8/1K6/P7/8 b - - 0 1",
                   "8/7p/6k1/8/2P5/1K6/P7/8 w - - 0 1"}) {
        if (std::string(m).size() == 4) check(pos.play(m));
        else pos = Board(m);
        Priority p(1), q(2), t(3);
        run(&p, 262144);
        run(&q, 262144);
        run(&t, 262144);
        if (!p.point.depth) { check(!q.point.depth && !t.point.depth); continue; }
        ++checkpoints;
        check(p.branches.size() == pos.legal().size() && p.offers.size() == 3);
        for (auto other : {&q, &t}) {
            check(p.point.nodes == other->point.nodes && p.point.best == other->point.best &&
                p.point.interval == other->point.interval && p.point.qnodes == other->point.qnodes &&
                p.point.probes == other->point.probes && p.point.hits == other->point.hits);
            for (int i=0; i<3; ++i) check(p.offers[i].x == other->offers[i].x);
        }
        Priority end(1);
        auto exact = run(&end, p.point.nodes);
        check(!end.point.depth && exact.best == p.point.best);
        for (auto a : {&p, &q, &t}) {
            if (!a->pairEnd) continue;
            ++pairs;
            Priority shortOne(a->action), enough(a->action);
            auto before = run(&shortOne, a->pairEnd - 1);
            auto after = run(&enough, a->pairEnd);
            check(!shortOne.pairEnd && before.best == p.point.best && enough.pairEnd == a->pairEnd);
            check(after.best == (a->rivalBound > a->firstValue ? a->offers[a->action-1].move : p.point.best));
            check(before.nodes + 1 == after.nodes && after.nodes == a->pairEnd);
            break;
        }
    }
    std::cerr << "contatori prefissi=" << checkpoints << " coppie=" << pairs << std::endl;
    check(checkpoints && pairs);
    Priority proof(1);
    proof.point.depth = 6;
    proof.point.best = {3,4};
    proof.offers.push_back({{5,6},{},0});
    proof.action = 1;
    proof.observe({3,4},7,-Infinity,-13,15,100000,PvsStep::None);
    Report r = proof.point;
    proof.finish(r);
    check(r.best == proof.point.best);
    proof.observe({5,6},7,-13,-12,8,100008,PvsStep::Probe);
    proof.finish(r);
    check(r.best == Move{5,6} && r.interval.lower == -12 && !r.interval.exact());
    r.depth = 7;
    r.best = {1,2};
    proof.finish(r);
    check(r.best == Move{1,2});
    std::cout << "AUTO-02 prefissi " << checkpoints << " confini di coppia " << pairs << '\n';
}
