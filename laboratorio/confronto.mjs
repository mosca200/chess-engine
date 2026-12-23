import assert from 'node:assert/strict';
import {Incremental} from './incrementale.mjs';
import {TURN} from './finali.mjs';
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
export const names=['stimaIniziale','stimaFinale','estremoBasso','estremoAlto','dispersione',
  'logVisite','risposte','mediaRisposte','margineSecondaDifesa','risposteVicine',
  'varianzaRisposte','quotaApprofondite','conclusa'];
function descriptor(c,v0){
  const kids=c.kids||[],scores=kids.map(r=>r.v).sort((a,b)=>a-b);
  const mid=scores.length?mean(scores):c.v;
  return [v0,c.v,c.l,c.u,c.s,Math.log1p(c.size),scores.length,mid,
    scores.length>1?scores[1]-scores[0]:0,
    scores.filter(v=>v<=c.v+0.02).length,
    scores.length?mean(scores.map(v=>(v-mid)**2)):0,
    kids.length?kids.filter(r=>!!r.kids).length/kids.length:0,+c.done];
}
export function compare(game,id,cap=512,until=Infinity) {
  const opening=new Map();
  const proxy={kids:game.kids,evaluate(n,d,p){
    const val=game.evaluate(n,d,p);
    if(d===1)opening.set(n,val[0]);
    return val;
  }};
  const s=new Incremental(proxy,id);
  if(until===Infinity) s.run('costo',cap);
  else {
    // Un passo concluso oltre il termine può cambiare anche solo la seconda mossa.
    // In tal caso conserva la decisione precedente, senza modello.
    let saved=null;
    while(!s.root.done && performance.now()+0.025<until) {
      const leaf=s.select('costo');
      if(performance.now()+0.025>=until)break;
      s.expand(leaf);
      const current=s.move;
      if(performance.now()>until)
        return {a:saved??game.kids(id)[0],locked:true,skipped:true};
      saved=current;
    }
  }
  if(!s.root.kids || s.root.kids.length<2)
    return {a:s.move??game.kids(id)[0]??null,locked:true,skipped:true};
  const [a,b]=[...s.root.kids].sort((a,b)=>b.v-a.v);
  assert.equal(s.move,a.id);
  const fa=descriptor(a,opening.get(a.id)),fb=descriptor(b,opening.get(b.id));
  const x=fb.map((v,i)=>v-fa[i]);
  assert(x.length===names.length && x.every(Number.isFinite));
  return {x,a:a.id,b:b.id,locked:a.l===a.u || b.v===0.5};
}

// Entrambi i colori hanno lo stesso algoritmo e lo stesso tetto. La fase
// di raccolta considera solo l'esito osservato, mai il valore teorico di una mossa.
export function play(game,root,first,immediate=false) {
  const history=new Map([[root,1]]);
  let n=first, parent={id:root,parent:null};
  const line=[first];
  for(let ply=1;ply<=60;ply++){
    const [v,,done]=game.evaluate(n,ply,parent);
    if(done)return {score:v===0.5?0:1,plies:ply,line};
    if(ply===60)break;
    const black=!!(n&TURN);
    const view={kids:game.kids,evaluate(id,depth,ancestor){
      const [v,s,end]=game.evaluate(id,depth,ancestor);
      if(!end && history.has(id)) {
        let count=history.get(id)+1;
        for(let a=ancestor;a;a=a.parent)if(a.id===id) count++;
        if(count>=3)return [0.5,0,true];
      }
      return [black?1-v:v,s,end];
    }};
    const tree=new Incremental(view,n).run('costo',256);
    // In caso di vittoria certa a pari valore preferisci quella che si chiude subito.
    const now=immediate && tree.root.v===1?
      tree.root.kids.find(c=>c.v===1 && c.done && !c.kids):null;
    const next=now?.id??tree.move;
    assert(game.kids(n).includes(next));
    history.set(n,(history.get(n)||0)+1);
    parent={id:n,parent};
    n=next;
    line.push(n);
  }
  return {score:null,plies:60,line};
}
export function label(a,b,material){
  if(a.score===null || b.score===null)return null;
  if(a.score!==b.score)return b.score-a.score;
  if(material==='P' || a.score===0)return 0;
  return Math.sign(a.plies-b.plies);
}
