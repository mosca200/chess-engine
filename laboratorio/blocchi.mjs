// Seconda ipotesi esplorativa. La scelta globale avviene solo fra blocchi.
// La radice e i suoi figli si valutano come nel controllo. Dalla prima risposta
// in poi ogni nuova foglia include un minimax locale di h semimosse.
// I nodi interni dei blocchi non vengono salvati. Il loro lavoro viene conteggiato,
// anche quando si rivisitano. Con "prune" si applicano tagli solo dentro il blocco.
import {Search} from './ricerche.mjs';

export function blockSearch(game,id,method,h,prune,cap=Infinity,until=Infinity) {
  const stop=Symbol();
  let used=0,move=null,groups=0,stored=0;
  function tick() {
    if(used===cap || (until!==Infinity && (used&15)===0 && performance.now()>=until)) throw stop;
    used++;
  }
  function probe(n,ply,parent,left,alpha,beta) {
    tick();
    const [v,,done]=game.evaluate(n,ply,parent);
    if(!left || done) return v;
    return subtree(n,ply,parent,left,alpha,beta);
  }
  function subtree(n,ply,parent,left,alpha,beta){
    const a={id:n,parent}, max=ply%2===0;
    let score=max?-Infinity:Infinity;
    for(const c of game.kids(n)){
      const v=probe(c,ply+1,a,left-1,alpha,beta);
      if(max) {if(v>score)score=v;if(score>alpha)alpha=score;}
      else {if(v<score)score=v;if(score<beta)beta=score;}
      if(prune && alpha>=beta)break;
    }
    return score;
  }
  const proxy={kids:game.kids,evaluate(n,ply,parent) {
    tick();
    const base=game.evaluate(n,ply,parent);
    if(ply<2 || !h || base[2])return base;
    // L'incertezza euristica della posizione di ingresso resta uguale.
    return [subtree(n,ply,parent,h,-Infinity,Infinity),base[1],false];
  }};
  try {
    const s=new Search(proxy,id);
    while(!s.root.done && used<cap){
      if(until!==Infinity && performance.now()>=until)break;
      const a=s.select(method);
      if(until!==Infinity && performance.now()>=until)break;
      s.expand(a);
      const next=s.move;
      if(until!==Infinity && performance.now()>=until)break;
      move=next;groups++;stored=s.used;
    }
  } catch(e) {if(e!==stop)throw e;}
  return {move,used,groups,stored};
}
