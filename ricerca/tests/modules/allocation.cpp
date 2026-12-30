#include "engine/allocation.hpp"
#include "search.hpp"
#include "uci/session.hpp"
#include <iostream>
#include <sstream>
#include <stdexcept>

using namespace chess;

static void check(bool ok, int line) {
    if (!ok) throw std::runtime_error("Controllo AUTO-03 " + std::to_string(line));
}
#define VERIFY(x) check((x), __LINE__)

int main() {
    AllocationModel m;
    const Predictions longOnly{0,100,0,0,0,0};
    VERIFY(m.decide(longOnly,Quota-1)==0);
    VERIFY(m.decide(longOnly,Quota)==2);
    VERIFY(m.decide({1,1,0,0,0,0},Quota)==1);
    VERIFY(m.decide({0,0,0,0,0,0},Quota)==0);
    m.price=64;
    VERIFY(m.decide({1,0,0,0,20,0},0)==0);
    VERIFY(m.decide({1,0,0,0,20,0},Quota)==1);
    for (auto credit : {Quota-1, Quota, 100*Quota}) {
        Limits l;
        l.nodes=Quota;
        Allocation h(nullptr,credit,false);
        Report r;
        r.nodes=65535; r.depth=1; r.best={1,2};
        h.complete(r,l);
        VERIFY(!h.depth && l.nodes==Quota);
        r.nodes=65536; r.depth=2; r.best={3,4};
        h.complete(r,l);
        VERIFY(h.depth==2 && h.choice==(credit<Quota?1:2));
        VERIFY(l.nodes==(credit<Quota?Quota:2*Quota));
        r.depth=3; r.nodes=100000;
        h.complete(r,l);
        VERIFY(h.depth==2 && h.levels.size()==2);
    }
    for (auto n : {Quota-1, Quota, Quota+1}) {
        Allocation h(nullptr,Quota,false);
        Limits l;
        l.nodes=Quota;
        Report r;
        r.depth=1; r.nodes=n;
        h.complete(r,l);
        VERIFY(h.depth==(n<Quota?1:0) && h.choice==1 && l.nodes==Quota);
    }
    Search engine;
    std::atomic_bool stop{false};
    Board pos;
    VERIFY(pos.play("e2e4"));
    auto run=[&](Allocation* a,std::uint64_t nodes){
        return engine.run(pos, Limits{.nodes=nodes,.mode=SearchMode::PVS,.allocation=a},stop);
    };
    m.last=longOnly;
    for (auto credit : {Quota-1,Quota}) {
        for (auto ignore : {false,true}) {
            Allocation a(&m,credit,ignore);
            auto actual=run(&a,Quota);
            VERIFY(a.depth && a.levels.back().nodes>=65536 && a.levels.back().nodes<Quota);
            const auto budget=ignore?Quota:credit<Quota?a.levels.back().nodes:2*Quota;
            auto ref=run(nullptr,budget);
            VERIFY(actual.nodes==budget && ref.best==actual.best && actual.depth==ref.depth);
            VERIFY(ref.hits==actual.hits && ref.probes==actual.probes && ref.qnodes==actual.qnodes);
            VERIFY(ref.interval==actual.interval && ref.researches==actual.researches);
        }
    }
    std::istringstream input("setoption name SearchMode value PVS\ncredito -1\ngo nodes 262144\nquit\n");
    std::ostringstream answer;
    uci::allocate(input,answer,nullptr,false);
    VERIFY(answer.str().find("bestmove 0000")!=std::string::npos);
    std::cout << "AUTO-03 limiti di credito, unico punto, prefissi, TT e contatori conformi\n";
}
