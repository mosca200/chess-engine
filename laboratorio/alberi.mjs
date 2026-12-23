// Alberi a profondità 5 e arità 4. Le foglie contengono le utilità reali.
// Tutti i metodi vedono le stesse valutazioni intermedie e lo stesso ordine dei figli.
export function random(seed) {
  let s=seed>>>0;
  return () => {
    s=(s+0x6D2B79F5)>>>0;
    let t=Math.imul(s^(s>>>15),1|s);
    t^=t+Math.imul(t^(t>>>7),61|t);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
export function shuffled(list,seed) {
  const arr=[...list], rng=random(seed);
  for(let i=arr.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
}
export function synthetic(seed,kind='regolare',arity=4,depth=5) {
  const rng=random(seed), vertices=[], truth=[];
  const logit=x=>1/(1+Math.exp(-x));
  function generate(ply,x,bias=0) {
    const id=vertices.length, kids=[];
    const terminal=ply===depth;
    const uncertainty=0.25+0.9*rng();
    // L'errore nel terzo scenario è condiviso dai discendenti della medesima radice.
    if(kind==='distorto' && ply===1) bias=(rng()-0.5)*2.5;
    const v=logit(x+(terminal?0:bias+0.6*(rng()-0.5)));
    const s=terminal?0:kind==='distorto'?0.04:0.045+0.14*uncertainty;
    vertices.push({v,s,terminal,kids});
    if(terminal) { truth[id]=v; return id; }
    for(let i=0;i<arity;i++){
      const delta=(rng()+rng()+rng()-1.5)*1.25*uncertainty;
      const shock=kind==='tattico' && rng()<0.10 ? (ply%2===0?2.5:-2.5):0;
      kids.push(generate(ply+1,x+delta+shock,bias));
    }
    truth[id]=(ply%2===0?Math.max:Math.min)(...kids.map(k=>truth[k]));
    return id;
  }
  generate(0,0);
  const game={
    kids:n=>vertices[n].kids,
    evaluate(n){ const {v,s,terminal}=vertices[n];return [v,s,terminal]; }
  };
  return {game,size:vertices.length,exact:truth[0],loss:m=>truth[0]-truth[m]};
}
