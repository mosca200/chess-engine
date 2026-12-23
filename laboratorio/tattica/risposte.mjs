// Minimax selettivo a tre semimosse. A ogni candidata si concede prima
// una difesa. Poi competono tre rami aperti alla volta, un passo per ramo.
export function answerSearch(game,root,cap) {
  let used=0, killer=null;
  const visit=(id,depth)=>{
    used++;
    const [v,s,end]=game.evaluate(id,depth);
    return {id,v,s,initial:v,pending:end||depth===3?[]:[...game.kids(id)],seen:[]};
  };
  // Le copie delle liste sono locali. Fra sorelle passa solo l'identità
  // di una mossa legale, mai il valore ottenuto su un'altra scacchiera.
  function take(list,key) {
    const i=key?list.findIndex(({move:m})=>m.from===key.from &&
      m.to===key.to && m.promotion===key.promotion):-1;
    return list.splice(i<0?0:i,1)[0];
  }
  function defend(a) {
    const r=visit(take(a.pending,killer),2);
    if(r.v<a.initial)killer=r.id.move;
    a.seen.push(r);
  }
  function update(a) {
    a.worst=a.seen.reduce((r,c)=>c.v<r.v?c:r);
    a.v=a.worst.v;
    // Al terzo livello un massimo già avviato può solo crescere.
    // Una difesa ancora statica invece può scendere alla prima visita.
    a.open=a.pending.length || a.worst.pending.length ||
      a.seen.some(r=>r.pending.length && !r.seen.length);
  }
  function step(a) {
    const r=a.worst;
    // Dai subito una possibilità di replica alla difesa più severa.
    // Poi allarga il fronte delle difese prima di completare le repliche.
    if(a.pending.length && (!r.pending.length || r.seen.length)) defend(a);
    else {
      const d=r.pending.length?r:a.seen.find(c=>c.pending.length && !c.seen.length);
      const z=visit(take(d.pending,a.counter),3);
      if(z.v>d.v)a.counter=z.id.move;
      d.v=d.seen.length?Math.max(d.v,z.v):z.v;
      d.seen.push(z);
      if(z.v===1)d.pending.length=0;
    }
    update(a);
  }
  if(cap<1)return {move:null,used};
  const top=visit(root,0), candidates=[];
  for(const id of top.pending) {
    if(used>=cap)break;
    candidates.push(visit(id,1));
  }
  for(const a of candidates) {
    if(used>=cap)break;
    if(a.pending.length){defend(a);update(a);}
  }
  const priority=a=>a.v+a.s/Math.sqrt(a.seen.length);
  while(used<cap) {
    const group=candidates.filter(a=>a.open).sort((a,b)=>priority(b)-priority(a)).slice(0,3);
    if(!group.length)break;
    for(const a of group)if(used<cap)step(a);
  }
  const best=candidates.sort((a,b)=>b.v-a.v)[0];
  return {move:best?.id??null,used};
}
