// Rilettura degli artefatti indipendente dalla scelta delle mosse.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {endings} from './finali.mjs';
import {pawns} from './pedone.mjs';
import {shuffled} from './alberi.mjs';

const read=name=>readFileSync(new URL('./risultati/'+name,import.meta.url));
function report(name) {
  const x=JSON.parse(read(name+'.json'));
  for(const [path,expected] of Object.entries(x.hash)){
    const source=readFileSync(new URL(path,import.meta.url));
    assert.equal(createHash('sha256').update(source).digest('hex'),expected,path+' è cambiato dal test');
  }
  return x;
}
const load=name=>gunzipSync(read(name+'.jsonl.gz')).toString().trim().split('\n').map(l=>JSON.parse(l));
const same=(a,b)=>assert(Math.abs(a-b)<0.00001);
const one=(t,id,u)=>{
  const move=[...t.game.kids(id)].find(c=>t.uci(id,c)===u);
  assert(move!==undefined,'mossa illegale '+u+' in '+t.fen(id));
  return t.judge(id,move);
};
const v=report('visite'), time=report('tempo'), extra=report('replica'),self=report('autoapprendimento');
const revised=report('immediata-autoapprendimento'),confirm=report('conferma');
const separate=report('indipendente');
let games=0, moves=0, clocks=0, initial=0,unfinished=0,checked=0;
for(const t of [endings('Q'),endings('R'),pawns()]){
  const k=t.stats.material, ids=shuffled(t.pool,103);
  assert.equal(new Set(ids.slice(0,5500)).size,5500);
  const original=load('mosse-'+k);
  for(const metric of v.chess.find(s=>s.k===k).output){
    const group=original.filter(x=>x.cap===metric.cap);
    assert.deepEqual(group.map(r=>r.id),ids.slice(2700,3700));
    let good=0;
    for(const r of group){
      const o=r[metric.m], j=one(t,r.id,o.move);
      assert.equal(r.fen,t.fen(r.id));
      assert.equal(o.optimal,j.optimal);
      assert.equal(o.delay,j.delay);
      assert.equal(o.draw,j.draw);
      assert(o.used<=metric.cap);
      good+=j.optimal;initial++;
    }
    same(100*good/group.length,metric.opt);
  }
  const clockRuns=[['tempo-'+k,time.runtime.find(z=>z.k===k).output,2700,300],
    ...extra.clock.filter(r=>r.stats[0].k===k).map(({stats})=>[
      'replica-'+stats[0].budget+'-'+k,stats,stats[0].budget===2?3700:4200,stats[0].n])];
  for(const [file,stats,start,n] of clockRuns){
    const log=load(file);
    for(const s of stats){
      const group=log.filter(r=>r.m===s.m);
      assert.equal(group.length,n*3);
      let good=0;
      for(let i=0;i<group.length;i++){
        const r=group[i];
        assert.equal(r.id,ids[start+i%n]);
        assert.equal(r.rep,Math.floor(i/n));
        const score=+one(t,r.id,r.move).optimal;
        assert.equal(r.optimal,score);
        good+=score;clocks++;
      }
      same(100*good/group.length,s.opt);
    }
  }
  for(const tag of (k==='P'?['','immediata-']:[''])){
    const log=load(tag+'partite-'+k);
    assert.deepEqual(log.map(r=>r.id),ids.slice(200,2200));
    assert.equal((tag?revised:self).training.find(r=>r.k===k).unfinished,log.filter(r=>r.y===null).length);
    for(const row of log) {
      if(row.y===null)unfinished++;
      assert.notEqual(row.first.line[0],row.second.line[0]);
      for(const part of [row.first,row.second]){
        let n=row.id, parent=null;
        games++;
        for(let i=0;i<part.line.length;i++){
          assert(!t.game.evaluate(n,i,parent)[2]);
          assert(t.game.kids(n).includes(part.line[i]));
          parent={id:n,parent};n=part.line[i]; moves++;
        }
        const [score,,end]=t.game.evaluate(n,part.line.length,parent);
        if(!end)assert.equal(part.line.length,60);
        assert.equal(part.score,end?+(score>0.5):null);
      }
      const a=row.first,b=row.second;
      const label=a.score===null||b.score===null?null:a.score!==b.score?b.score-a.score:
        k==='P'||a.score===0?0:Math.sign(a.plies-b.plies);
      assert.equal(row.y,label);
    }
  }
  for(const tag of ['','immediata-']){
    for(const set of ['validation','test']) {
      const rows=load(tag+'scelte-'+set+'-'+k);
      assert.deepEqual(rows.map(x=>x.id),set==='test'?ids.slice(4500,5500):ids.slice(2200,2700));
      let ok=0;
      for(const r of rows){
        const a=+one(t,r.id,r.moveA).optimal,b=+one(t,r.id,r.moveB).optimal;
        assert.equal(r.a,a);assert.equal(r.b,b);
        assert.equal(r.pick,r.swap?b:a);
        ok+=r.pick;
      }
      same(ok*100/rows.length,(tag?revised:self)[set].find(r=>r.k===k).learned);
    }
  }
  for(const cap of [512,2048]) {
    const rows=load('conferma-'+k+'-'+cap);
    const metric=confirm.fixed.find(r=>r.k===k && r.cap===cap);
    assert.deepEqual(rows.map(r=>r.id),ids.slice(5500,7000));
    for (const r of rows) {
      assert.equal(r.a,+one(t,r.id,r.moveA).optimal);
      assert.equal(r.b,+one(t,r.id,r.moveB).optimal);
      assert.equal(r.post,r.revised?r.b:r.a);
      assert.equal(r.pre,r.initial?r.b:r.a);
      checked++;
    }
    for(const key of ['ab','a','pre','post'])
      same(100*rows.reduce((s,r)=>s+r[key],0)/rows.length,metric[key==='a'?'base':key]);
  }
  const fresh=load('indipendente-'+k+'-512');
  const tests=load('indipendente-tempo-'+k);
  const blindSet=new Set(ids.slice(0,7500));
  const blindTime=new Set(tests.map(r=>r.id));
  assert.equal(blindTime.size,500);
  assert.equal(new Set(fresh.map(r=>r.id)).size,1000);
  for(const row of fresh){
    assert(!blindTime.has(row.id) && !blindSet.has(row.id));
    assert.equal(row.a,+one(t,row.id,row.moveA).optimal);
    assert.equal(row.ab,+one(t,row.id,row.moveAB).optimal);
    assert.equal(row.post,+one(t,row.id,row.move).optimal);
    checked++;
  }
  for(const metric of separate.timed.find(s=>s.k===k).methods){
    const group=tests.filter(r=>r.m===metric.m);
    assert.equal(group.length,1500);
    for(const row of group){
      assert(!blindSet.has(row.id));
      assert.equal(row.optimal,+one(t,row.id,row.move).optimal);
      if(row.m==='post'){
        assert.equal(row.a,+one(t,row.id,row.moveA).optimal);
        assert.equal(row.move,row.swap?row.moveB:row.moveA);
        assert(!row.swap || (!row.locked && !row.skipped && row.margin>0.1));
      }
      clocks++;
    }
    same(group.reduce((sum,r)=>sum+r.optimal,0)*100/group.length,metric.opt);
  }
  const clock=load('conferma-tempo-'+k);
  for(const item of confirm.timed.find(t=>t.k===k).methods){
    const group=clock.filter(r=>r.m===item.m);
    assert.equal(group.length,1500);
    for(const [i,r] of group.entries()){
      assert.equal(r.id,ids[7000+i%500]);
      assert.equal(r.rep,Math.floor(i/500));
      assert.equal(r.optimal,+one(t,r.id,r.move).optimal);
      clocks++;
    }
    same(group.reduce((sum,r)=>sum+r.optimal,0)*100/group.length,item.opt);
  }
}
for(const r of [self,revised])assert.equal(r.model.n,2*r.training.reduce((s,t)=>s+t.paired-t.unfinished,0));
console.log('Verifiche superate',{initial,clocks,games,moves,unfinished,checked});
