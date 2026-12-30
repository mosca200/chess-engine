#include "allocation.hpp"

#include <algorithm>
#include <fstream>
#include <sstream>
#include <stdexcept>

namespace chess {
namespace {
constexpr std::int64_t S = 1LL << 26;
int clip(int x) { return std::clamp(x,-128,128); }
int ratio(std::uint64_t a, std::uint64_t b) {
    return static_cast<int>(std::min<std::uint64_t>(128,128*a/std::max<std::uint64_t>(1,b)));
}
template<class T> void array(std::ostream& out, const T& v) {
    out << '[';
    for (unsigned j=0; j<v.size(); ++j) out << (j?",":"") << v[j];
    out << ']';
}
}

AllocationModel::AllocationModel(const std::string& path) {
    std::ifstream in(path);
    auto read = [&](I limit) {
        I value;
        if (!(in >> value) || value < -limit || value > limit)
            throw std::invalid_argument("Parametro AUTO-03");
        return value;
    };
    std::string label;
    if (!(in >> label) || label!="ANDREA03" || read(20)!=20 || read(16)!=16 || read(6)!=6)
        throw std::invalid_argument("Formato AUTO-03");
    price = static_cast<int>(read(64));
    if (price<1 || (price & (price-1))) throw std::invalid_argument("Prezzo AUTO-03");
    for (auto& h:layer) {
        h.bias=read(8192*(1+20*128));
        for (auto& w:h.w) w=static_cast<int>(read(8192));
        for (auto& v:h.v) v=read(8192);
    }
    for (auto& b:last) b=read(S);
    if (in >> label) throw std::invalid_argument("Coda AUTO-03");
}

Predictions AllocationModel::predict(const Inputs& x) const {
    Predictions y=last;
    for (const auto& h:layer) {
        I s=h.bias;
        for (unsigned i=0; i<x.size(); ++i) s+=x[i]*h.w[i];
        if (s>0) for (unsigned j=0; j<y.size(); ++j) y[j]+=s*h.v[j];
    }
    return y;
}

int AllocationModel::decide(const Predictions& s, std::uint64_t credit) const {
    const I effective=std::max(1,price >> std::min<std::uint64_t>(3,credit/Quota));
    I best=0;
    int a=0;
    for (int j=0; j<(credit>=Quota?2:1); ++j) {
        const I u=1024*std::clamp<I>(s[j],-S,S)+8*std::clamp<I>(s[j+2],0,S)
                 -effective*std::clamp<I>(s[j+4],0,2*S);
        if (u>best) { best=u; a=j+1; }
    }
    return a;
}

void AllocationModel::batch(std::istream& in, std::ostream& out) const {
    std::string line;
    while (std::getline(in,line)) {
        std::istringstream row(line);
        I credit;
        if (!(row>>credit) || credit<0) throw std::invalid_argument("Credito AUTO-03");
        Inputs x;
        for (auto& v:x)
            if (!(row>>v) || v < -128 || v > 128) throw std::invalid_argument("Segnale AUTO-03");
        if (row>>line) throw std::invalid_argument("Troppi segnali AUTO-03");
        const auto s=predict(x);
        for (auto y:s) out << y << ' ';
        out << decide(s,credit) << '\n';
    }
}

Inputs Allocation::inputs() const {
    const auto& p=levels.back();
    const auto& prev=depth>1?levels[depth-2]:p;
    const auto& old=depth>2?levels[depth-3]:prev;
    const auto before=depth>1?prev.nodes:0;
    const auto expense=p.nodes-before;
    const auto earlier=before-(depth>2?old.nodes:0);
    int changes=0, sum=0, freq=0, streak=0, high=p.value, low=p.value;
    for (int i=0; i<depth; ++i) {
        const auto& b=levels[i];
        high=std::max(high,b.value);
        low=std::min(low,b.value);
        freq+=b.best==p.best;
        streak=b.best==p.best?streak+1:0;
        if (i) {
            changes+=b.best!=levels[i-1].best;
            sum+=std::abs(b.value-levels[i-1].value);
        }
    }
    return {clip(depth*12),ratio(p.nodes,Quota),ratio(expense,Quota),ratio(expense,p.nodes),
        ratio(before,Quota),ratio(expense,8*earlier),ratio(Quota-p.nodes,4*expense),
        ratio((Quota-p.nodes)*earlier,expense*expense),ratio((2*Quota-p.nodes)*earlier,expense*expense),
        clip(p.value/4),clip(std::abs(p.value)/4),clip(p.value-prev.value),clip(std::abs(p.value-prev.value)),
        clip(p.value-old.value),clip(high-low),clip(sum/depth),ratio(freq,depth),ratio(changes,depth),
        clip(24*streak),128*(depth>1 && p.best==prev.best)};
}

void Allocation::complete(const Report& r, Limits& limits) {
    if (depth) return;
    levels.push_back({r.best,r.interval.lower,r.nodes});
    if (r.nodes<65536 || r.nodes>=Quota || r.depth>=MaxDepth) return;
    depth=r.depth;
    if (depth>1) simple=r.best==levels[depth-2].best?0:(credit>=Quota?2:1);
    x=inputs();
    advice=simple;
    if (model) {
        scores=model->predict(x);
        advice=model->decide(scores,credit);
    }
    choice=ignore?1:advice;
    if (choice==2 && credit<Quota) throw std::logic_error("Anticipo non consentito");
    // Budget contiene un riferimento a questi stessi Limits. Nessuna nuova
    // radice, nessun riavvio di TT, contatori o approfondimento iterativo.
    limits.nodes=choice==0?r.nodes:(choice==2?2*Quota:Quota);
}

std::string Allocation::trace() const {
    std::ostringstream s;
    s << "{\"d\":" << depth << ",\"n\":" << (depth?levels.back().nodes:0)
      << ",\"a\":" << choice << ",\"h\":" << simple << ",\"credito\":" << credit
      << ",\"consiglio\":" << advice << ",\"x\":";
    if (depth) array(s,x); else s << "null";
    s << ",\"s\":";
    if (depth && model) array(s,scores); else s << "null";
    s << '}';
    return s.str();
}
} // namespace chess
