// Variante controllata dell'algoritmo congelato in risposte.mjs.
// share=false conserva l'ordine del generatore per difese e repliche.
export function alternative(game,root,cap,options={}) {
  const share=options.share!==false, candidates=[];
  let used=0, killer=null;
  function visit(id,depth) {
    used++; // Conta anche l'invocazione che segnala la scadenza.
    const [v,s,end]=game.evaluate(id,depth);
    return {id,v,s,initial:v,pending:end||depth===3?[]:[...game.kids(id)],seen:[]};
  }
  function take(list,key) {
    // Solo identità delle mosse legali ottenute dal genitore già visitato.
    const i=key?list.findIndex(({move:m})=>m.from===key.from &&
      m.to===key.to && m.promotion===key.promotion):-1;
    return list.splice(i<0?0:i,1)[0];
  }
  function defend(a) {
    const r=visit(take(a.pending,killer),2);
    if(share && r.v<a.initial)killer=r.id.move;
    a.seen.push(r);
  }
  function update(a) {
    a.worst=a.seen.reduce((r,c)=>c.v<r.v?c:r);
    a.v=a.worst.v;
    a.open=a.pending.length || a.worst.pending.length ||
      a.seen.some(r=>r.pending.length && !r.seen.length);
  }
  function step(a) {
    const r=a.worst;
    if(a.pending.length && (!r.pending.length || r.seen.length)) defend(a);
    else {
      const d=r.pending.length?r:a.seen.find(c=>c.pending.length && !c.seen.length);
      const z=visit(take(d.pending,a.counter),3);
      if(share && z.v>d.v)a.counter=z.id.move;
      d.v=d.seen.length?Math.max(d.v,z.v):z.v;
      d.seen.push(z);
      if(z.v===1)d.pending.length=0;
    }
    update(a);
  }
  if(cap<1)return {move:null,used};
  try {
    const top=visit(root,0);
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
  } catch(error) {
    if(typeof options.timeout!=='symbol' || error!==options.timeout)throw error;
    // I punteggi cambiano solo dopo il ritorno di visit. L'eventuale mossa
    // estratta da pending ma non valutata non può cambiare la scelta.
  }
  const best=candidates.sort((a,b)=>b.v-a.v)[0];
  return {move:best?.id??null,used};
}
