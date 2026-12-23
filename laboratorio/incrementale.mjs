// Stessa politica di "costo", con riuso dei risultati a soglia invariata.
// Valido solo per alberi che crescono, senza rimozione di nodi o cambio di pesi.
import {Search} from './ricerche.mjs';

const zero={cost:0,leaf:null}, impossible={cost:Infinity,leaf:null};
function cross(a,t,up) {
  if(up?a.v>t:a.v<t) return zero;
  if(a.done || (up?t>=1:t<=0)) return impossible;
  if(!a.kids) {
    const z=(a.v-t)/Math.max(0.01,a.s);
    return {cost:1+z*z,leaf:a};
  }
  // Nessun cambiamento nel sottoalbero se il numero di nodi è invariato.
  if(a.saved && a.saved.size===a.size && a.saved.t===t && a.saved.up===up) return a.saved;
  const one=(a.depth%2===0)===up;
  let cost=one?Infinity:0,leaf=null,largest=0;
  for(const c of a.kids) {
    const r=cross(c,t,up);
    if(one){
      if(r.cost<cost){ cost=r.cost; leaf=r.leaf; }
    } else {
      if(!Number.isFinite(r.cost)){cost=Infinity;leaf=null;break;}
      cost+=r.cost;
      if(r.cost>largest){largest=r.cost;leaf=r.leaf;}
    }
  }
  return (a.saved={cost,leaf,up,t,size:a.size});
}
export class Incremental extends Search {
  select(method){
    if(method!=='costo' || this.root.done || !this.root.kids || this.iter%10===0)
      return super.select(method);
    let first=null,second=null;
    for(const c of this.root.kids) {
      if(!first || c.v>first.v){second=first;first=c;}
      else if(!second || c.v>second.v)second=c;
    }
    if(!second) return super.select('valore');
    let action=cross(first,second.v,false);
    for(const c of this.root.kids) if(c!==first){
      const r=cross(c,first.v,true);
      if(r.cost<action.cost)action=r;
    }
    return action.leaf || super.select('valore');
  }
  fork(){
    const other=super.fork();
    for(const n of other.order) n.saved=null;
    return Object.setPrototypeOf(other,Incremental.prototype);
  }
}
