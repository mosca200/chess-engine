import assert from 'node:assert/strict';
import {Search,alphabeta} from './ricerche.mjs';
import {synthetic} from './alberi.mjs';
import {ridge,predict,names} from './modello.mjs';
import {endings,code} from './finali.mjs';
import {pawns} from './pedone.mjs';
import {Incremental} from './incrementale.mjs';
import {blockSearch} from './blocchi.mjs';

// Caso del primo prompt. La seconda difesa è la più pericolosa
// per l'estremo basso, anche se non lo è per il valore centrale.
for(const reveal of [0.15,0.8]){
  const branches=[[1,2],[3,4],[5,6],[7],[8],[9],[10],[],[],[],[]];
  const values=[0.6,0.68,0.53,0.68,0.72,0.53,0.60,0.68,reveal,0.53,0.60];
  const game={kids:i=>branches[i],evaluate:i=>[values[i],0.1,i>=7]};
  const s=new Search(game,0);
  s.expand(s.root);
  s.expand(s.order[1]);
  s.expand(s.order[2]);
  for(const [i,l,u] of [[3,0.58,0.73],[4,0.08,0.90],[5,0.51,0.55],[6,0.56,0.65]]){
    s.order[i].l=l; s.order[i].u=u;
  }
  for(const [i,l,u] of [[1,0.08,0.73],[2,0.51,0.55]]){
    s.order[i].l=l; s.order[i].u=u;
  }
  assert.equal(s.move,1);
  assert.equal(s.select('duello').id,4);
  const c=s.fork();
  c.run('duello',8);
  assert.equal(c.move,reveal===0.15?2:1);
  assert.equal(s.move,1);
  assert.equal(s.used,7);
}
// Convergenza, indipendenza della copia, budget ed equivalenza con minimax.
const methods=['ampiezza','valore','valore10','duello','conteggio','costo'];
for(let seed=1;seed<=1000;seed++){
  const t=synthetic(seed,['regolare','tattico','distorto'][seed%3],3,4);
  for(const m of methods) {
    const s=new Search(t.game,0).run(m,31);
    assert.equal(s.used,31);
    const copy=s.fork();
    copy.run(m,t.size);
    assert.equal(copy.root.v,t.exact);
    assert.equal(t.loss(copy.move),0);
    assert.equal(copy.used,t.size);
    assert(copy.root.done);
    assert.equal(s.used,31);
    assert.equal(s.move,new Search(t.game,0).run(m,31).move);
  }
  const a=alphabeta(t.game,0,500);
  assert(a.depth>=4);
  assert.equal(a.value,t.exact);
  assert.equal(t.loss(a.move),0);
  const ref=new Search(t.game,0), fast=new Incremental(t.game,0);
  while(!ref.root.done){
    const r=ref.select('costo'),f=fast.select('costo');
    assert.equal(r.id,f.id);
    ref.expand(r);fast.expand(f);
    assert.equal(ref.move,fast.move);
    if(ref.iter===7){
      const copy=fast.fork().run('costo',61);
      assert.equal(copy.move,new Search(t.game,0).run('costo',61).move);
    }
  }
  for(const prune of [true,false]){
    const z=blockSearch(t.game,0,'costo',2,prune,2000);
    assert.equal(t.loss(z.move),0);
  }
}
const rows=Array.from({length:200},(_,i)=>({x:names.map((_,j)=>j===0?i:0),y:i>=100?1:-1}));
const model=ridge(rows);
assert(predict(model,rows[0].x)<0 && predict(model,rows[199].x)>0);
assert(ridge(rows.map(({x})=>({x,y:0}))).w.every(v=>v===0));

// Matto, stallo e ricerca interrotta. a1=0, h8=63.
const Q=endings('Q'), R=endings('R'), P=pawns();
assert.equal(Q.mate(code(42,49,56,true)),0); // Kc6 Qb7 Ka8
assert.equal(Q.mate(code(42,41,56,true)),-1); // Kc6 Qb6 Ka8
assert.equal(R.mate(code(42,49,56,true)),-1); // Kc6 Rb7 Ka8
assert.equal(new Search(Q.game,Q.pool[0]).timed('duello',0).move,null);
assert.equal(alphabeta(Q.game,Q.pool[0],Infinity,0).move,null);
const short=new Search(R.game,R.pool[0]).run('costo',2);
assert.equal(short.used,1);
assert.equal(short.move,null);

// Il pedone in b7 promuove. Da c6 il re protegge b7, a8 nero
// sarebbe già sotto scacco, quindi scegliamo a6 e verifichiamo le quattro promozioni.
const p=code(42,49,40,false);
const promotions=Array.from(P.game.kids(p),c=>P.uci(p,c)).filter(s=>s.length===5);
assert.deepEqual(promotions,['b7b8q','b7b8r','b7b8b','b7b8n']);
const start=code(0,9,63,false);
assert(Array.from(P.game.kids(start),c=>P.uci(start,c)).includes('b2b4'));
const blocked=code(17,9,63,false);
assert(!Array.from(P.game.kids(blocked),c=>P.uci(blocked,c)).includes('b2b4'));
console.log('OK: cambio di favorita, copie indipendenti, budget, 1000 alberi completi, regressore e tre finali.');
