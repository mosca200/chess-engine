// Ultima prova esplorativa. Le radici sono estranee alle linee giocate in
// addestramento. Possono condividere discendenti e caratteristiche con esse.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {cpus} from 'node:os';
import {random,shuffled} from './alberi.mjs';
import {DRAW,code,unpack,x,y,endings} from './finali.mjs';
import {pawns} from './pedone.mjs';
import {Incremental} from './incrementale.mjs';
import {alphabeta} from './ricerche.mjs';
import {compare,names} from './confronto.mjs';
import {predict} from './modello.mjs';

const config={seed:103,exclude:7500,nFixed:1000,cap:512,nTimed:500,ms:2,reps:3,
  reserveMs:0.06,threshold:0.1,bootstrap:2000,bootstrapSeed:19621};
const out={node:process.version,cpu:cpus()[0].model.trim(),config,hash:{},samples:[],fixed:[],timed:[]};
const path=name=>new URL(name,import.meta.url);
function read(name) {
  const buf=readFileSync(path(name));
  out.hash[name]=createHash('sha256').update(buf).digest('hex');
  return buf;
}
for(const name of ['alberi','finali','pedone','ricerche','incrementale','modello','confronto','indipendente'])
  read(name+'.mjs');
const model=JSON.parse(read('risultati/immediata-autoapprendimento.json')).model;
assert.deepEqual(model.names,names);
const save=(name,rows)=>writeFileSync(path('risultati/indipendente-'+name+'.jsonl.gz'),
  gzipSync(rows.map(r=>JSON.stringify(r)).join('\n')+'\n'));

// Stessa convenzione dei pool. Per P la colonna del pedone è in a..d.
// Per Q/R si prende il minimo degli otto ID equivalenti, mantenendo il turno.
const sym=Array.from({length:8},(_,k)=>Array.from({length:64},(_,s)=>{
  const [a,b]=k&1?[y(s),x(s)]:[x(s),y(s)];
  return ((k&2)?7-a:a)+8*((k&4)?7-b:b);
}));
function canonical(k,id) {
  const [w,p,b,t]=unpack(id);
  if(k==='P')return x(p)<4?id:code(w^7,p^7,b^7,t);
  return Math.min(...sym.map(s=>code(s[w],s[p],s[b],t)));
}
function split(t) {
  const k=t.stats.material,ord=shuffled(t.pool,config.seed),seen=new Set();
  assert.equal(new Set(ord).size,ord.length);
  for(const id of ord)assert.equal(canonical(k,id),id);
  let pairs=0,incomplete=0;
  for(const tag of k==='P'?['','immediata-']:['']){
    const raw=read('risultati/'+tag+'partite-'+k+'.jsonl.gz');
    const rows=gunzipSync(raw).toString().trim().split('\n').map(s=>JSON.parse(s));
    assert.deepEqual(rows.map(r=>r.id),ord.slice(200,2200));
    for(const r of rows){
      pairs++;
      if(r.y===null)incomplete++;
      seen.add(canonical(k,r.id));
      for(const line of [r.first.line,r.second.line]) {
        assert(line.length);
        // DRAW e gli ID successivi sono codici terminali, mai scacchiere.
        for(const id of line)if(id<DRAW)seen.add(canonical(k,id));
      }
    }
  }
  const tail=ord.slice(config.exclude), fresh=tail.filter(id=>!seen.has(id));
  assert(fresh.length>=config.nFixed+config.nTimed,'Radici insufficienti per '+k);
  const fixed=fresh.slice(0,config.nFixed),timed=fresh.slice(config.nFixed,config.nFixed+config.nTimed);
  out.samples.push({k,pool:ord.length,pairs,incomplete,excludedPrefix:config.exclude,
    excludedInTail:tail.length-fresh.length,available:fresh.length,fixed:fixed.length,timed:timed.length});
  return {t,k,fixed,timed,warm:ord.slice(0,40)};
}

const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
const round=x=>+x.toFixed(5);
const pct=x=>round(100*mean(x));
// I campi di ciascuna radice sono conteggi interi su tutte le repliche.
// Ricampiona radici intere. Un intervallo degenere non prova equivalenza.
function diff(rows,a,b,reps=1) {
  const d=rows.map(r=>r[a]-r[b]),n=d.length,rng=random(config.bootstrapSeed);
  const boots=Float64Array.from({length:config.bootstrap},()=>{
    let sum=0;
    for(let i=0;i<n;i++)sum+=d[Math.floor(rng()*n)];
    return 100*sum/(n*reps);
  }).sort();
  const lo=boots[config.bootstrap*0.025-1],hi=boots[config.bootstrap*0.975-1];
  return {a,b,pp:round(100*mean(d)/reps),lo:round(lo),hi:round(hi),degenerate:lo===hi,
    betterRoots:d.filter(v=>v>0).length,worseRoots:d.filter(v=>v<0).length,
    netDecisions:d.reduce((s,v)=>s+v,0)};
}
function decide(c,end=Infinity) {
  const margin=c.locked||c.skipped?null:predict(model,c.x);
  const skipped=!!c.skipped || performance.now()>end;
  const swap=!skipped && margin!==null && margin>config.threshold;
  return {move:swap?c.b:c.a,swap,skipped,margin,locked:c.locked};
}
// Giudizio solo a scelta avvenuta e cronometro fermo.
function audit(t,id,c,d) {
  assert(d.margin===null || Number.isFinite(d.margin));
  const a=+t.judge(id,c.a).optimal,b=c.b==null?null:+t.judge(id,c.b).optimal;
  assert(!d.swap || b!==null);
  return {...d,move:t.uci(id,d.move),optimal:d.swap?b:a,
    moveA:t.uci(id,c.a),a,moveB:c.b==null?null:t.uci(id,c.b),b};
}
function changes(rows) {
  return {swaps:rows.filter(r=>r.swap).length,better:rows.filter(r=>r.optimal>r.a).length,
    worse:rows.filter(r=>r.optimal<r.a).length,skipped:rows.filter(r=>r.skipped).length};
}
function fixedRun({t,k,fixed}) {
  const cap=config.cap;
  const rows=fixed.map(id=>{
    const c=compare(t.game,id,cap),d=decide(c);
    const ref=alphabeta(t.game,id,cap),base=new Incremental(t.game,id).run('costo',cap);
    assert.equal(base.move,c.a);
    assert(base.used<=cap && ref.used<=cap);
    const result=audit(t,id,c,d);
    return {id,...result,post:result.optimal,used:base.used,abUsed:ref.used,
      moveAB:t.uci(id,ref.move),ab:+t.judge(id,ref.move).optimal};
  });
  const item={k,cap,n:rows.length,ab:pct(rows.map(r=>r.ab)),base:pct(rows.map(r=>r.a)),
    post:pct(rows.map(r=>r.post)),...changes(rows),
    deltas:[diff(rows,'post','a'),diff(rows,'post','ab'),diff(rows,'a','ab')]};
  save(k+'-'+cap,rows);
  out.fixed.push(item);
  console.log('Visite',k,item.deltas[0]);
}
function run(t,id,m) {
  const start=performance.now(),end=start+config.ms;
  if(m==='post') {
    const c=compare(t.game,id,Infinity,end-config.reserveMs),d=decide(c,end);
    const elapsed=performance.now()-start;
    return {id,m,elapsed,...audit(t,id,c,d)};
  }
  const search=m==='ab'?alphabeta(t.game,id,Infinity,end):new Incremental(t.game,id).timed('costo',end);
  const move=search.move??t.game.kids(id)[0],elapsed=performance.now()-start;
  return {id,m,elapsed,move:t.uci(id,move),optimal:+t.judge(id,move).optimal,
    used:search.used,fallback:search.move==null};
}
function timedRun({t,k,timed,warm}) {
  const methods=['ab','base','post'],rows=[],reps=config.reps;
  const counts=timed.map(()=>({ab:0,base:0,a:0,post:0}));
  for(const id of warm)for(const m of methods)run(t,id,m);
  for(let rep=0;rep<reps;rep++)for(let i=0;i<timed.length;i++)for(let j=0;j<methods.length;j++){
    const m=methods[(i+rep+j)%methods.length],r=run(t,timed[i],m);
    counts[i][m]+=r.optimal;
    if(m==='post')counts[i].a+=r.a;
    rows.push({rep,order:j,...r});
  }
  const post=rows.filter(r=>r.m==='post');
  const item={k,n:timed.length,reps,ms:config.ms,a:pct(post.map(r=>r.a)),...changes(post),
    methods:methods.map(m=>{
      const z=rows.filter(r=>r.m===m),times=z.map(r=>r.elapsed).sort((a,b)=>a-b);
      assert.equal(z.length,reps*timed.length);
      return {m,opt:pct(z.map(r=>r.optimal)),meanMs:round(mean(times)),
        p95:round(times[Math.ceil(times.length*0.95)-1]),over10:times.filter(v=>v>config.ms*1.1).length,
        fallback:m==='post'?null:z.filter(r=>r.fallback).length};
    }),
    // post-a isola lo scambio. a-base include costo e variabilità fra ricerche.
    deltas:[['post','a'],['post','base'],['a','base'],['post','ab'],['base','ab']]
      .map(([a,b])=>diff(counts,a,b,reps))};
  assert.equal(item.deltas[0].netDecisions,item.better-item.worse);
  assert.equal(item.deltas[1].netDecisions,item.deltas[0].netDecisions+item.deltas[2].netDecisions);
  save('tempo-'+k,rows);
  out.timed.push(item);
  console.log('Tempo',k,item.deltas.slice(0,2));
}

const sets=[endings('Q'),endings('R'),pawns()].map(split);
console.table(out.samples);
for(const set of sets)fixedRun(set);
for(const set of sets)timedRun(set);
writeFileSync(path('risultati/indipendente.json'),JSON.stringify(out,null,2)+'\n');
