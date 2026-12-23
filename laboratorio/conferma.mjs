// Conferma esplorativa su indici separati. Modelli congelati e soglia invariata.
// 1500 radici per materiale a 512 e 2048 visite, 500 diverse a 2 ms con 3 repliche.
// Il modello corretto è valutato anche a tempo, inclusa l'estrazione delle caratteristiche.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {shuffled,random} from './alberi.mjs';
import {Incremental} from './incrementale.mjs';
import {compare} from './confronto.mjs';
import {predict} from './modello.mjs';
import {alphabeta} from './ricerche.mjs';
import {endings} from './finali.mjs';
import {pawns} from './pedone.mjs';
import assert from 'node:assert/strict';

const folder=new URL('./risultati/',import.meta.url);
const read=name=>JSON.parse(readFileSync(new URL(name+'.json',folder))).model;
const before=read('autoapprendimento'),after=read('immediata-autoapprendimento');
const out={hash:{},fixed:[],timed:[]};
for(const name of ['alberi.mjs','finali.mjs','pedone.mjs','ricerche.mjs','incrementale.mjs',
  'modello.mjs','confronto.mjs','conferma.mjs','risultati/autoapprendimento.json','risultati/immediata-autoapprendimento.json'])
  out.hash[name]=createHash('sha256').update(readFileSync(new URL(name,import.meta.url))).digest('hex');
const gz=(file,rows)=>writeFileSync(new URL(file+'.jsonl.gz',folder),gzipSync(rows.map(r=>JSON.stringify(r)).join('\n')+'\n'));
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
const round=n=>+n.toFixed(5);
const pct=x=>round(mean(x)*100);
function diff(rows,a,b) {
  const rand=random(19621);
  const d=rows.map(r=>r[a]-r[b]), n=d.length;
  const samples=Float64Array.from({length:2000},()=>{
    let sum=0;
    for(let i=0;i<n;i++) sum+=d[Math.floor(rand()*n)];
    return 100*sum/n;
  }).sort();
  return {a,b,pp:pct(d),lo:round(samples[49]),hi:round(samples[1949]),
    better:d.filter(v=>v>0).length,worse:d.filter(v=>v<0).length};
}
function apply(c,model){return !c.locked && predict(model,c.x)>0.1;}
function fixed(t,cap){
  const k=t.stats.material,rows=[];
  for(const id of t.ord.slice(5500,7000)){
    const c=compare(t.game,id,cap),initial=apply(c,before),revised=apply(c,after);
    const ref=alphabeta(t.game,id,cap);
    const a=+t.judge(id,c.a).optimal,b=+t.judge(id,c.b).optimal;
    rows.push({id,ab:+t.judge(id,ref.move).optimal,a,b,initial,revised,allowed:!c.locked,
      pre:initial?b:a,post:revised?b:a,tie:c.x[1]===0,moveA:t.uci(id,c.a),moveB:t.uci(id,c.b)});
  }
  const eligible=rows.filter(r=>r.allowed),n=rows.filter(r=>r.revised).length;
  const randomExpected=pct(rows.map(r=>r.a+(r.allowed?(r.b-r.a)*n/Math.max(1,eligible.length):0)));
  const item={k,cap,n:rows.length,ab:pct(rows.map(r=>r.ab)),base:pct(rows.map(r=>r.a)),
    pre:pct(rows.map(r=>r.pre)),post:pct(rows.map(r=>r.post)),randomExpected,swaps:n,
    changedTies:rows.filter(r=>r.tie && r.revised).length,
    deltas:[diff(rows,'post','a'),diff(rows,'pre','a'),diff(rows,'post','ab')]};
  gz('conferma-'+k+'-'+cap,rows);out.fixed.push(item);
  console.log(k,cap,item.base,item.post,item.deltas[0]);
}
function timed(t){
  const k=t.stats.material,ms=2,methods=['ab','base','post'], rows=[];
  const run=(id,m)=>{
    const start=performance.now(),end=start+ms;
    let selected,swap=false,skipped=false;
    if(m==='ab')selected=alphabeta(t.game,id,Infinity,end).move;
    else if(m==='base')selected=new Incremental(t.game,id).timed('costo',end).move;
    else {
      const c=compare(t.game,id,Infinity,end-0.06);
      const accept=apply(c,after);
      skipped=!!c.skipped || performance.now()>end;
      swap=!skipped && accept;
      selected=swap?c.b:c.a;
    }
    const move=selected??t.game.kids(id)[0];
    const elapsed=performance.now()-start;
    return {id,m,elapsed,move:t.uci(id,move),optimal:+t.judge(id,move).optimal,swap,skipped,fallback:selected==null};
  };
  for(const id of t.ord.slice(0,40))for(const m of methods)run(id,m);
  const sample=t.ord.slice(7000,7500),stats=sample.map(()=>({ab:0,base:0,post:0}));
  for(let rep=0;rep<3;rep++)for(let i=0;i<sample.length;i++)for(let j=0;j<3;j++){
    const m=methods[(i+j+rep)%3], r=run(sample[i],m);
    rows.push({rep,...r});stats[i][m]+=r.optimal/3;
  }
  const item={k,n:stats.length,methods:methods.map(m=>{
    const z=rows.filter(r=>r.m===m),times=z.map(r=>r.elapsed).sort((a,b)=>a-b);
    return {m,opt:pct(z.map(r=>r.optimal)),meanMs:round(mean(times)),p95:round(times[Math.ceil(times.length*0.95)-1]),
      over10:times.filter(v=>v>ms*1.1).length,skipped:z.filter(r=>r.skipped).length,
      fallback:z.filter(r=>r.fallback).length,swaps:z.filter(r=>r.swap).length};
  }),deltas:[diff(stats,'post','base'),diff(stats,'post','ab')]};
  out.timed.push(item);gz('conferma-tempo-'+k,rows);
  console.log('Tempo',k,item.deltas);
}
const games=[endings('Q'),endings('R'),pawns()];
for(const t of games){
  t.ord=shuffled(t.pool,103);
  assert.equal(new Set(t.ord.slice(0,7500)).size,7500);
  for(const n of [512,2048])fixed(t,n);
}
for(const t of games)timed(t);
writeFileSync(new URL('conferma.json',folder),JSON.stringify(out,null,2)+'\n');
