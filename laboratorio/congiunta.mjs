import {Search} from './ricerche.mjs';

// Come in Incremental, ogni espansione modifica size lungo l'intero cammino.
// Due cache separate evitano che il punto medio invalidi il caso unilaterale.
const zero={cost:0,leaf:null}, impossible={cost:Infinity,leaf:null};
function cross(a,t,up,slot) {
  if(up?a.v>t:a.v<t) return zero;
  if(a.done || (up?t>=1:t<=0)) return impossible;
  if(!a.kids) {
    const z=(a.v-t)/Math.max(0.01,a.s);
    return {cost:1+z*z,leaf:a};
  }
  const cached=a[slot];
  if(cached && cached.size===a.size && cached.t===t && cached.up===up) return cached;
  const one=(a.depth%2===0)===up;
  let cost=one?Infinity:0,leaf=null,largest=0;
  for(const child of a.kids) {
    const r=cross(child,t,up,slot);
    if(one) {
      if(r.cost<cost){cost=r.cost;leaf=r.leaf;}
    } else {
      if(!Number.isFinite(r.cost)){cost=Infinity;leaf=null;break;}
      cost+=r.cost;
      if(r.cost>largest){largest=r.cost;leaf=r.leaf;}
    }
  }
  return (a[slot]={cost,leaf,up,t,size:a.size});
}

export class Joint extends Search {
  constructor(game,id,combined=true) {
    super(game,id);
    this.combined=combined;
  }
  select(method) {
    if(method!=='costo' || this.root.done || !this.root.kids || this.iter%10===0)
      return super.select(method);
    let first=null,second=null;
    for(const c of this.root.kids) {
      if(!first || c.v>first.v){second=first;first=c;}
      else if(!second || c.v>second.v)second=c;
    }
    if(!second) return super.select('valore');

    // Controllo invariato, inclusi ordine e gestione dei pareggi.
    let {cost,leaf}=cross(first,second.v,false,'single');
    for(const r of this.root.kids) if(r!==first) {
      const up=cross(r,first.v,true,'single');
      if(up.cost<cost){cost=up.cost;leaf=up.leaf;}
    }
    // Per ogni rivale, cerca anche un ribaltamento in cui cambiano entrambi
    // i lati. Ogni lato costa almeno 1. A parità prevale il piano precedente.
    if(this.combined && !first.done && cost>2) {
      for(const r of this.root.kids) {
        if(r===first || r.done) continue;
        const t=(first.v+r.v)/2;
        if(t<=r.v || t>=first.v) continue;
        const up=cross(r,t,true,'middle');
        if(up.cost+1>=cost) continue;
        const down=cross(first,t,false,'middle');
        const both=up.cost+down.cost;
        if(both<cost) {
          cost=both;
          // Entrambi necessari, verifica il requisito più costoso per primo.
          leaf=down.cost>=up.cost?down.leaf:up.leaf;
        }
      }
    }
    return leaf || super.select('valore');
  }
  fork() {
    const other=super.fork();
    for(const n of other.order){n.single=null;n.middle=null;}
    other.combined=this.combined;
    return Object.setPrototypeOf(other,Joint.prototype);
  }
}
