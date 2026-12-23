// I valori sono sempre dalla prospettiva del giocatore alla radice.
// In memoria restano solo suggerimenti di mossa, mai punteggi o esiti.
const tactical=m=>!!(m.captured || m.promotion);
const key=m=>(m.from<<7 | m.to) + (m.promotion?m.promotion.charCodeAt(0)*16384:0);

export function classic(game,root,cap,options={}) {
  const stop=Symbol(),quiet=options.quiet!==false;
  const preferred=new Map(), killers=[];
  let used=0,depth=0,move=null,pending=null;
  let firstLegal=null,staticMove=null,staticScore=-Infinity;

  function visit(id,ply,left,alpha,beta) {
    if(used>=cap) throw stop;
    used++;
    const [v,,done]=game.evaluate(id,ply);
    if(ply===1 && v>staticScore){staticScore=v;staticMove=id;}
    if(done || (left===0 && !quiet)) return v;

    const max=(ply&1)===0, q=left===0;
    const stand=q && !id.check;
    let score=max?-Infinity:Infinity,chosen=null;
    if(stand) {
      score=v;
      if(max) alpha=Math.max(alpha,v);
      else beta=Math.min(beta,v);
      if(alpha>=beta) return score;
    }

    // L'ordine di partenza di game.kids è già per promozioni e catture.
    // Non modificare la lista condivisa con le altre ricerche.
    const children=game.kids(id);
    if(ply===0) firstLegal=children[0]??null;
    const moves=stand?children.filter(c=>tactical(c.move)):children.slice();
    const hash=id.hash??id, pv=preferred.get(hash), pair=killers[ply];
    if(pv!==undefined || pair) {
      const priority=c=>{
        const k=key(c.move);
        if(k===pv) return 4;
        if(tactical(c.move)) return 3;
        if(k===pair?.[0]) return 2;
        return k===pair?.[1]?1:0;
      };
      moves.sort((a,b)=>priority(b)-priority(a));
    }
    for(const child of moves) {
      const value=visit(child,ply+1,q?0:left-1,alpha,beta);
      if(max?value>score:value<score){score=value;chosen=child;}
      if(max) alpha=Math.max(alpha,score);
      else beta=Math.min(beta,score);
      if(alpha>=beta) {
        if(!q && !tactical(child.move)) {
          const k=key(child.move);
          if(k!==pair?.[0]) killers[ply]=[k,pair?.[0]];
        }
        break;
      }
    }
    if(chosen) preferred.set(hash,key(chosen.move));
    if(ply===0) pending=chosen;
    return score;
  }

  try {
    while(used<cap && depth<100) {
      pending=null;
      const score=visit(root,0,depth+1,-Infinity,Infinity);
      if(!pending) break;
      move=pending;
      depth++;
      if(score===1 || score===0) break;
    }
  } catch(e) {
    if(e!==stop && !(typeof options.timeout==='symbol' && e===options.timeout)) throw e;
  }
  return {move:move??staticMove??firstLegal,used,depth};
}
