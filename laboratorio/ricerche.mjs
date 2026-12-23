// Confronto di politiche su alberi espliciti. La valutazione è sempre vista dalla radice MAX.
// Unità di budget: una visita con valutazione (incluse terminali e visite ripetute).
function node(game,id,parent) {
  const depth=parent?parent.depth+1:0;
  const [v,s,done]=game.evaluate(id,depth,parent);
  return {id,parent,depth,v,s,done,l:Math.max(0,v-s),u:Math.min(1,v+s),kids:null,size:1};
}
function backup(a) {
  for(;a;a=a.parent) {
    const op=a.depth%2?Math.min:Math.max;
    let v=a.depth%2?Infinity:-Infinity,l=v,u=v,size=1,done=true;
    for(const c of a.kids) {
      v=op(v,c.v); l=op(l,c.l); u=op(u,c.u);
      done=done && c.done; size+=c.size;
    }
    a.v=v; a.l=l; a.u=u; a.size=size; a.done=done;
  }
}
function best(a,key='v',except=null,open=false) {
  let top=null;
  for(const c of a.kids) {
    if(c===except || (open && c.done)) continue;
    if(!top || (a.depth%2 ? c[key]<top[key] : c[key]>top[key])) top=c;
  }
  return top;
}
function descend(a,key) {
  while(a && !a.done && a.kids) a=best(a,key,null,true);
  return a&&!a.done?a:null;
}
function duel(root,lower) {
  const first=best(root), rival=best(root,'u',first,true);
  const a=lower?descend(first,'l'):descend(rival,'u');
  return a || (lower?descend(rival,'u'):descend(first,'l'));
}

// Costo euristico per superare una soglia (ispirato ai conspiracy numbers).
// Se basta un figlio si usa il minimo. Se servono tutti, si somma il costo
// e si indaga prima il requisito più costoso, che potrebbe far fallire il piano.
function cross(a,t,up,weighted) {
  if(up?a.v>t:a.v<t) return {cost:0,leaf:null};
  if(a.done || (up?t>=1:t<=0)) return {cost:Infinity,leaf:null};
  if(!a.kids) {
    const z=(a.v-t)/Math.max(0.01,a.s);
    return {cost:weighted?1+z*z:1,leaf:a};
  }
  const one=(a.depth%2===0)===up;
  let cost=one?Infinity:0,leaf=null,largest=0;
  for(const c of a.kids) {
    const r=cross(c,t,up,weighted);
    if(one){
      if(r.cost<cost){ cost=r.cost; leaf=r.leaf; }
    } else {
      if(!Number.isFinite(r.cost)) return r;
      cost+=r.cost;
      if(r.cost>largest){largest=r.cost;leaf=r.leaf;}
    }
  }
  return {cost,leaf};
}
function costChoice(root,weighted) {
  const first=best(root), second=best(root,'v',first);
  if(!second) return descend(first,'v');
  let action=cross(first,second.v,false,weighted);
  for(const r of root.kids) if(r!==first){
    const c=cross(r,first.v,true,weighted);
    if(c.cost<action.cost) action=c;
  }
  return action.leaf || descend(root,'v');
}

export class Search {
  constructor(game,id) {
    this.game=game;
    this.root=node(game,id,null);
    this.order=[this.root];
    this.head=0;
    this.iter=0;
  }
  get used(){return this.order.length;}
  get move(){return this.root.kids?best(this.root).id:null;}
  oldest() {
    while(this.head<this.used && (this.order[this.head].kids || this.order[this.head].done)) this.head++;
    return this.order[this.head];
  }
  select(method) {
    if(this.root.done) return null;
    if(!this.root.kids) return this.root;
    if(method==='ampiezza' || (method!=='valore' && this.iter%10===0)) return this.oldest();
    switch(method){
      case 'valore': case 'valore10': return descend(this.root,'v');
      case 'duello': {
        // Le esplorazioni in ampiezza non consumano il turno della rivale.
        const prior=this.iter-1-Math.floor((this.iter-1)/10);
        return duel(this.root,prior%2===0);
      }
      case 'conteggio': return costChoice(this.root,false);
      case 'costo': return costChoice(this.root,true);
      default: throw new Error('Metodo sconosciuto: '+method);
    }
  }
  expand(a) {
    a.kids=[];
    for(const id of this.game.kids(a.id)) {
      const c=node(this.game,id,a);
      a.kids.push(c);
      this.order.push(c);
    }
    if(!a.kids.length) throw Error('Nodo aperto privo di figli');
    backup(a);
    this.iter++;
  }
  run(method,cap) {
    while(this.used<cap && !this.root.done){
      const a=this.select(method);
      if(!a || a.kids || a.done) throw Error('Selezione senza progresso');
      if(this.used+this.game.kids(a.id).length>cap) break;
      this.expand(a);
    }
    return this;
  }
  timed(method,until) {
    // Conserva l'ultima decisione conclusa entro il termine.
    let move=this.move;
    while(!this.root.done && performance.now()<until) {
      const a=this.select(method);
      if(performance.now()>=until) break;
      this.expand(a);
      const next=this.move;
      if(performance.now()>=until) break;
      move=next;
    }
    return {move,used:this.used};
  }
  fork(){
    const other=Object.create(Search.prototype);
    const copy=new Map();
    for(const a of this.order) copy.set(a,{...a,parent:copy.get(a.parent)??null,kids:null});
    for(const a of this.order) if(a.kids) copy.get(a).kids=a.kids.map(c=>copy.get(c));
    return Object.assign(other,{game:this.game,root:copy.get(this.root),
      order:Array.from(copy.values()),head:this.head,iter:this.iter});
  }
}

// Alpha-beta a profondità crescente. La tabella suggerisce l'ordine delle mosse.
// Nessun riuso di punteggi. Se scade il budget vale l'ultima iterazione completa.
export function alphabeta(game,id,cap,until=Infinity) {
  const stop=Symbol(), previous=new Map();
  let used=0, move=null, value=null, depth=0;
  function visit(id,parent,ply,left,alpha,beta) {
    if(used===cap || (until!==Infinity && (used&15)===0 && performance.now()>=until)) throw stop;
    used++;
    const [v,,done]=game.evaluate(id,ply,parent);
    if(done || !left) return v;
    const kids=game.kids(id), preferred=previous.get(id), a={id,parent};
    const max=ply%2===0;
    let chosen=null, score=max?-Infinity:Infinity;
    for(let i=preferred===undefined?0:-1;i<kids.length;i++){
      const m=i<0?preferred:kids[i];
      if(i>=0 && m===preferred) continue;
      const r=visit(m,a,ply+1,left-1,alpha,beta);
      if(max?r>score:r<score){score=r;chosen=m;}
      if(max) alpha=Math.max(alpha,score); else beta=Math.min(beta,score);
      if(alpha>=beta) break;
    }
    previous.set(id,chosen);
    return score;
  }
  try{
    while(used<cap && depth<100){
      const score=visit(id,null,0,depth+1,-Infinity,Infinity);
      if(until!==Infinity && performance.now()>=until) break;
      value=score;
      move=previous.get(id);
      depth++;
    }
  }catch(e){if(e!==stop)throw e;}
  return {move,value,used,depth};
}
