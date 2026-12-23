// Confronto di decisioni a profondità comune. Stesso valutatore, quiescenza,
// limiti di costo e memoria per percorso. I limiti hanno valore solo per
// la funzione minimax troncata a una specifica profondità e con quella storia.
// Non sono limiti sul valore di una partita completa.
export const SCALE=10000;
export const score=x=>Math.round(x*SCALE);
export const methods=['ab','pvs','soglia','priorita'];

export function decide(game,root,kind,options={}) {
  if(!methods.includes(kind))throw Error('metodo sconosciuto');
  const stop=Symbol(),end=options.ms==null?Infinity:performance.now()+options.ms;
  const cap=options.cap??Infinity,limit=options.depth??100,memory=new Map();
  const race=kind==='soglia'||kind==='priorita';
  let used=0,qVisits=0,hits=0,probes=0,depth=0,move=null,first=null,top=-1;
  let previous=null,interval=null,decisions=0,open=0,solved=false;
  const timeline=options.trace?[]:null;
  function tick(){if(end!==Infinity && performance.now()>=end)throw stop;}
  function ev(n,d,q){
    tick();
    if(used===cap)throw stop;
    used++;
    if(q)qVisits++;
    const e=game.evaluate(n,d),v=score(e[0]);
    tick();
    if(d===1 && v>top){top=v;first=n;}
    return [v,e[2]];
  }
  function kids(n){
    tick();
    const arr=game.kids(n);
    tick();
    return arr;
  }
  // Finestra [alpha,beta], fail-soft. Lo stand pat è escluso in scacco.
  // PVS usa la stessa procedura, restringe la finestra sui figli successivi.
  function visit(n,d,left,a,b,q=false){
    const [staticValue,terminal]=ev(n,d,q);
    if(terminal)return staticValue;
    let item=memory.get(n);
    if(item?.left===left) {
      if(item.lo>=b || item.lo===item.hi){hits++;return item.lo;}
      if(item.hi<=a){hits++;return item.hi;}
    } else {
      item={left,lo:0,hi:SCALE,pv:item?.pv??null};
      memory.set(n,item);
    }
    const alpha=a,beta=b,max=d%2===0,quiet=left===0,stand=quiet&&!n.check;
    let v=stand?staticValue:max?-1:SCALE+1,best=null,seen=0;
    if(stand){if(max)a=Math.max(a,v);else b=Math.min(b,v);}
    if(a<b){
      const arr=kids(n),preferred=item.pv;
      for(let i=preferred?-1:0;i<arr.length;i++){
        const c=i<0?preferred:arr[i];
        if((i>=0 && c===preferred)||(stand&&!c.move?.captured&&!c.move?.promotion))continue;
        const descend=(lo,hi)=>visit(c,d+1,quiet?0:left-1,lo,hi,quiet);
        let x;
        if(kind==='pvs'&&!quiet&&seen>0&&b-a>1){
          x=max?descend(a,a+1):descend(b-1,b);
          if(x>a&&x<b)x=descend(a,b);
        } else x=descend(a,b);
        seen++;
        if(max?x>v:x<v){v=x;best=c;}
        if(max)a=Math.max(a,v);else b=Math.min(b,v);
        if(a>=b)break;
      }
    }
    tick();
    if(v<0||v>SCALE)throw Error('nodo non terminale senza risposta');
    if(best)item.pv=best;
    if(v<=alpha)item.hi=Math.min(item.hi,v);
    else if(v>=beta)item.lo=Math.max(item.lo,v);
    else item.lo=item.hi=v;
    if(item.lo>item.hi)throw Error('limiti incompatibili');
    return v;
  }
  // Confronti classici. Una ricerca interrotta non modifica la scelta conclusa.
  function reference(candidates,h) {
    let v=-1,who=null;
    for(const c of candidates) {
      let x;
      if(kind==='pvs'&&who){
        x=visit(c.n,1,h-1,v,v+1);
        if(x>v&&x<SCALE+1)x=visit(c.n,1,h-1,v,SCALE+1);
      }else x=visit(c.n,1,h-1,v,SCALE+1);
      if(x>v){v=x;who=c;}
    }
    return {who,lo:v,hi:v};
  }
  // Spareggio identico per tutti. La PV precedente precede l'ordine iniziale.
  // Una rivale che precede A prevale anche in caso di parità. Altrimenti
  // deve superare il limite inferiore di A di almeno un'unità.
  function threshold(arr,h,guess){
    let target=Math.max(1,Math.min(SCALE,guess));
    for(;;){
      tick();
      let leader=arr[0],maxUpper=leader.hi;
      for(const c of arr){
        if(c.lo>leader.lo)leader=c;
        maxUpper=Math.max(maxUpper,c.hi);
      }
      // Prima cerca un testimone per la stima precedente. Se tutti la
      // smentiscono, scendi al massimo dei limiti superiori ancora possibili.
      if(maxUpper<target)target=maxUpper;
      const anchored=leader.lo>=target;
      let next=null,beta=0,priority=-Infinity;
      for(const c of arr) {
        if(anchored && c===leader)continue;
        const t=anchored?leader.lo+Number(c.index>leader.index):target;
        if(c.hi<t)continue;
        if(c.lo>=t)throw Error('verifica ridondante');
        // La variante sceglie fra le verifiche utili usando evidenza e costo
        // dell'iterazione precedente. Tali stime non restringono mai i limiti.
        const p=kind==='priorita'&&c.prior?
          (c.prior.estimate-t)/750-0.25*Math.log1p(c.prior.cost):0;
        if(!next||p>priority){next=c;beta=t;priority=p;}
      }
      if(!next){
        if(!anchored)throw Error('nessun testimone');
        return {who:leader,lo:leader.lo,hi:leader.hi};
      }
      const start=used;
      probes++;
      const v=visit(next.n,1,h-1,beta-1,beta);
      tick();
      const width=next.hi-next.lo;
      if(v>=beta)next.lo=v;
      else next.hi=v;
      if(next.lo>next.hi||next.hi-next.lo>=width)throw Error('mancata convergenza');
      next.cost+=used-start;
      next.estimate=v;
      if(options.onProbe)options.onProbe({h,n:next.n,beta,v,lo:next.lo,hi:next.hi});
    }
  }
  try{
    while(used<cap&&depth<limit) {
      const [v,terminal]=ev(root,0,false);
      if(terminal){solved=true;break;}
      const arr=kids(root);
      if(!arr.length)throw Error('radice senza mosse');
      const nodes=move?[move,...arr.filter(n=>n!==move)]:arr;
      const candidates=nodes.map((n,index)=>({n,index,lo:0,hi:SCALE,cost:0,
        estimate:null,prior:previous?.get(n)}));
      const d=depth+1;
      const out=race?threshold(candidates,d,interval?.[0]??v):reference(candidates,d);
      tick();
      const nextBook=new Map();
      if(race)for(const c of candidates)if(c.cost)nextBook.set(c.n,{estimate:c.estimate,cost:c.cost});
      tick();
      move=out.who.n;interval=[out.lo,out.hi];depth=d;
      previous=nextBook;
      decisions++;
      open+=+(out.lo<out.hi);
      if(timeline)timeline.push({move,depth,used,interval,probes});
      if(!options.force && (arr.length===1 || out.lo===SCALE || out.hi===0))break;
    }
  } catch(e){if(e!==stop)throw e;}
  const fallback=!move&&!solved;
  if(fallback)move=first??game.kids(root)[0]??null;
  return {move,depth,used,interval,qVisits,hits,probes,fallback,decisions,open,timeline};
}
