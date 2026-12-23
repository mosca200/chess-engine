// Confronto finale a parità di funzione di quiescenza.
// Le chiamate aggiuntive, incluse quelle ripetute, rientrano nel tetto.
// AB può restringere la finestra. Per il selettore servono stime puntuali
// sulle foglie, per cui le chiamate partono a finestra completa.
import {alternative} from './risposte-varianti.mjs';

export function evaluateSearch(game,root,kind,cap=Infinity,ms=Infinity) {
  const end=ms===Infinity?Infinity:performance.now()+ms, stop=Symbol();
  const bestOrder=new Map();
  let used=0,depth=0,move=null,first=null,top=-Infinity;
  let qVisits=0,finished=0,pending=null;
  function tick() {
    if(end!==Infinity && performance.now()>=end) throw stop;
  }
  function visit(n,d,q=false){
    tick();
    if(used===cap)throw stop;
    used++;
    if(q)qVisits++;
    const v=game.evaluate(n,d);
    tick();
    if(d===1 && v[0]>top){first=n;top=v[0];}
    return v;
  }
  function ordered(n){
    tick();
    const arr=game.kids(n);
    tick();
    return arr;
  }
  function quiet(n,d,ev,lo,hi) {
    if(ev[2])return ev[0];
    const max=(d&1)===0;
    let v=max?-Infinity:Infinity;
    if(!n.check){
      v=ev[0];
      if(max) lo=Math.max(lo,v);else hi=Math.min(hi,v);
      if(lo>=hi)return v;
    }
    for(const c of ordered(n)){
      if(!(n.check||c.move.captured||c.move.promotion))continue;
      const r=quiet(c,d+1,visit(c,d+1,true),lo,hi);
      if(max){v=Math.max(v,r);lo=Math.max(lo,v);}
      else{v=Math.min(v,r);hi=Math.min(hi,v);}
      if(lo>=hi)break;
    }
    return v;
  }
  function search(n,d,left,lo,hi){
    const ev=visit(n,d);
    if(ev[2])return ev[0];
    if(!left)return kind==='ab'?ev[0]:quiet(n,d,ev,lo,hi);
    const max=(d&1)===0,arr=ordered(n),prior=bestOrder.get(n);
    let value=max?-Infinity:Infinity,best=null;
    for(let i=prior?-1:0;i<arr.length;i++){
      const c=i<0?prior:arr[i];
      if(i>=0 && c===prior)continue;
      const u=search(c,d+1,left-1,lo,hi);
      if(max?u>value:u<value){value=u;best=c;}
      if(max)lo=Math.max(lo,value);else hi=Math.min(hi,value);
      if(lo>=hi)break;
    }
    if(best)bestOrder.set(n,best);
    if(!d)pending=best;
    return value;
  }
  if(kind==='ab'||kind==='abQ'){
    try{
      while(used<cap && depth<100){
        pending=null;
        const v=search(root,0,depth+1,-Infinity,Infinity);
        tick();
        if(!pending)break;
        depth++;move=pending;
        if(v===1||v===0)break;
      }
    }catch(e){if(e!==stop)throw e;}
  } else {
    const wrapped={kids:ordered,evaluate(n,d){
      const ev=visit(n,d);
      const full=kind==='risposteQ'||(kind==='terzoQ'&&d===3);
      if(!full||d===0||ev[2]){if(d===1)finished++;return ev;}
      const value=quiet(n,d,ev,-Infinity,Infinity);
      tick();
      if(d===1)finished++;
      return [value,ev[1],false];
    }};
    const res=alternative(wrapped,root,Infinity,{timeout:stop});
    move=res.move;
  }
  const fallback=!move;
  if(!move)move=first??game.kids(root)[0];
  const incomplete=(kind==='ab'||kind==='abQ')?depth===0:finished<game.kids(root).length;
  return {move,used,qVisits,depth,fallback,incomplete};
}
