// Da PowerShell: node .\laboratorio\prove.mjs  (oppure con argomento "tempo").
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {cpus} from 'node:os';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {random,synthetic,shuffled} from './alberi.mjs';
import {Search,alphabeta} from './ricerche.mjs';
import {endings} from './finali.mjs';
import {pawns} from './pedone.mjs';
import {ridge,paired} from './modello.mjs';

const timed=process.argv[2]==='tempo';
const folder=new URL('./risultati/',import.meta.url);
mkdirSync(folder,{recursive:true});
const save=(name,data)=>writeFileSync(new URL(name,folder),JSON.stringify(data,null,2)+'\n');
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
const round=n=>+n.toFixed(5);
const pct=x=>round(mean(x)*100);
const methods=['ab','ampiezza','valore','valore10','duello','conteggio','costo'];
const games=['Q','R','P'].map(k=>k==='P'?pawns():endings(k));
for(const t of games) {
  t.ord=shuffled(t.pool,103);
  t.test=t.ord.slice(2700,3700);
  assert.equal(new Set(t.test).size,1000);
}
const material=t=>t.stats.material;
const out={node:process.version,cpu:cpus()[0].model.trim(),stats:games.map(g=>g.stats),hash:{}};
for(const name of ['alberi.mjs','finali.mjs','pedone.mjs','ricerche.mjs','modello.mjs','prove.mjs','protocollo.md']){
  out.hash[name]=createHash('sha256').update(readFileSync(new URL(name,import.meta.url))).digest('hex');
}
function diff(rows,a,b) {
  const rand=random(87009);
  const d=rows.map(r=>r[a]-r[b]), n=d.length;
  const samples=new Float64Array(2000);
  for(let i=0;i<samples.length;i++){
    let sum=0;
    for(let j=0;j<n;j++) sum+=d[Math.floor(rand()*n)];
    samples[i]=100*sum/n;
  }
  samples.sort();
  return {a,b,pp:pct(d),lo:round(samples[49]),hi:round(samples[1949]),different:d.filter(v=>v!==0).length};
}
function saveRaw(name,rows){
  const body=rows.map(r=>JSON.stringify(r)).join('\n')+'\n';
  writeFileSync(new URL(name+'.jsonl.gz',folder),gzipSync(body));
}
function solve(game,id,m,cap) {
  return m==='ab'?alphabeta(game,id,cap):new Search(game,id).run(m,cap);
}

function artificial(){
  const output=[];
  for(const kind of ['regolare','tattico','distorto']) {
    const results=[];
    for(let seed=70001;seed<=71000;seed++){
      const t=synthetic(seed,kind);
      for(const cap of [65,257]){
        const row={seed,kind,cap};
        for(const m of methods) {
          const s=solve(t.game,0,m,cap);
          assert(s.used<=cap);
          row[m]=t.loss(s.move);
        }
        results.push(row);
      }
    }
    for(const cap of [65,257]){
      const group=results.filter(r=>r.cap===cap);
      for(const m of methods){
        const loss=group.map(r=>r[m]);
        output.push({kind,cap,m,opt:pct(loss.map(v=>v===0)),loss:round(mean(loss))});
      }
    }
    saveRaw(kind,results);
    console.log('Alberi',kind,results.length/2);
  }
  return output;
}

function chess(t) {
  const k=material(t), output=[], comparisons=[], examples=[];
  const raw=[];
  for(const cap of [128,512,2048]) {
    const byPosition=[];
    for(const id of t.test){
      const row={id,cap,fen:t.fen(id),exact:t.mate?.(id)}, mask={};
      for(const m of methods){
        const s=solve(t.game,id,m,cap);
        assert(s.used<=cap);
        const j=t.judge(id,s.move);
        mask[m]=+j.optimal;
        row[m]={move:t.uci(id,s.move),optimal:j.optimal,delay:j.delay,draw:j.draw,used:s.used};
      }
      byPosition.push(mask);
      if(cap===512 && mask.ab!==mask.duello && !examples.some(a=>a.ab.optimal===row.ab.optimal)) {
        const {fen,ab,duello,costo}=row;
        examples.push({fen,ab,duello,costo});
      }
      raw.push(row);
    }
    if(cap===512) comparisons.push(diff(byPosition,'duello','ab'),diff(byPosition,'costo','duello'));
    const group=raw.filter(r=>r.cap===cap);
    for(const m of methods){
      const z=group.map(r=>r[m]), delay=z.map(r=>r.delay).filter(d=>d!==null);
      output.push({k,cap,m,opt:pct(z.map(r=>+r.optimal)),draws:z.filter(r=>r.draw).length,
        avgDelay:delay.length?round(mean(delay)):null,visits:round(mean(z.map(r=>r.used)))});
    }
    console.log('Finale',k,'tetto',cap);
  }
  saveRaw('mosse-'+k,raw);
  return {k,output,comparisons,examples};
}
function learning() {
  const training=games.flatMap(t=>t.ord.slice(200,2200).map(id=>paired(t,id)));
  const model=ridge(training);
  assert(model.w.every(Number.isFinite));
  const result={model,nonzero:training.filter(r=>r.y!==0).length,validation:[],test:[]};
  for(const set of ['validation','test']) for(const t of games){
    const roots=set==='validation'?t.ord.slice(2200,2700):t.test;
    const rows=roots.map(id=>({id,...paired(t,id,model)}));
    const metrics={k:material(t)};
    for(const key of ['a','b','picked','upper','choice']) metrics[key]=pct(rows.map(r=>+r[key]));
    metrics.comparisons=[diff(rows,'picked','a'),diff(rows,'picked','b')];
    result[set].push(metrics);
    saveRaw('modello-'+set+'-'+material(t),rows);
  }
  console.log('Apprendimento',result.nonzero,'etichette diverse da zero su',training.length);
  return result;
}

const timedMethods=['ab','valore10','duello','costo'];
function clockSearch(t,id,m) {
  const start=performance.now(), until=start+2;
  const s=m==='ab'?alphabeta(t.game,id,Infinity,until):new Search(t.game,id).timed(m,until);
  const move=s.move??t.game.kids(id)[0];
  const elapsed=performance.now()-start;
  return {id,m,used:s.used,elapsed,move:t.uci(id,move),optimal:+t.judge(id,move).optimal,fallback:s.move==null};
}
function runtime(t) {
  const k=material(t);
  for(const id of t.ord.slice(0,40)) for(const m of timedMethods) clockSearch(t,id,m);
  const n=300, reps=3, rows=[], masks=Array.from({length:n},()=>Object.fromEntries(timedMethods.map(m=>[m,0])));
  for(let rep=0;rep<reps;rep++){
    for(let i=0;i<n;i++) {
      const id=t.test[i];
      for(let j=0;j<timedMethods.length;j++){
        const m=timedMethods[(j+i+rep)%timedMethods.length];
        const r=clockSearch(t,id,m);
        rows.push({rep,...r});
        masks[i][m]+=r.optimal/reps;
      }
    }
    console.log('Tempo',k,'replica',rep+1);
  }
  saveRaw('tempo-'+k,rows);
  const output=timedMethods.map(m=>{
    const z=rows.filter(r=>r.m===m), times=z.map(r=>r.elapsed).sort((a,b)=>a-b);
    return {k,m,opt:pct(z.map(r=>r.optimal)),meanMs:round(mean(times)),p95:round(times[Math.ceil(z.length*0.95)-1]),
      over10:times.filter(v=>v>2.2).length,fallback:z.filter(r=>r.fallback).length,visits:round(mean(z.map(r=>r.used)))};
  });
  return {k,output,comparison:diff(masks,'duello','ab')};
}
if(timed) {
  out.runtime=games.map(runtime);
  save('tempo.json',out);
} else {
  out.artificial=artificial();
  out.learning=learning();
  out.chess=games.map(chess);
  for(const t of out.chess) assert.equal(t.output.find(r=>r.cap===512 && r.m==='duello').opt,
    out.learning.test.find(r=>r.k===t.k).a);
  save('visite.json',out);
}
console.log('Dati salvati in',fileURLToPath(folder));
