// Seconda prova esplorativa su radici nuove. Selezione delle varianti eseguita
// sui primi 200 esempi. Per ogni materiale, indici 3700..4199 a 2 ms e 4200..4499
// a 8 ms. Tre repliche ruotate, 300 controlli di identità a due tetti distinti.
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {cpus} from 'node:os';
import assert from 'node:assert/strict';
import {random,shuffled} from './alberi.mjs';
import {Search,alphabeta} from './ricerche.mjs';
import {endings} from './finali.mjs';
import {pawns} from './pedone.mjs';
import {Incremental} from './incrementale.mjs';
import {blockSearch} from './blocchi.mjs';

const folder=new URL('./risultati/',import.meta.url);
mkdirSync(folder,{recursive:true});
const games=[endings('Q'),endings('R'),pawns()];
const out={node:process.version,cpu:cpus()[0].model.trim(),hash:{},same:[],clock:[]};
for(const name of ['alberi.mjs','finali.mjs','pedone.mjs','ricerche.mjs','blocchi.mjs','incrementale.mjs','replica.mjs'])
  out.hash[name]=createHash('sha256').update(readFileSync(new URL(name,import.meta.url))).digest('hex');
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length, round=v=>+v.toFixed(5);
function diff(ys,x,y) {
  const d=ys.map(r=>r[x]-r[y]), n=d.length,rng=random(88844);
  const a=Float64Array.from({length:2000},()=>{
    let v=0;
    for(let i=0;i<n;i++)v+=d[Math.floor(rng()*n)];
    return v*100/n;
  }).sort();
  return {x,y,pp:round(100*mean(d)),lo:round(a[49]),hi:round(a[1949])};
}
function identity(t,cap){
  const k=t.stats.material, n=300;
  let msRef=0,msFast=0;
  for(let i=0;i<n;i++){
    const id=t.sample[3700+i];
    const pair=[];
    for(const S of i%2?[Search,Incremental]:[Incremental,Search]){
      const tic=performance.now(), s=new S(t.game,id).run('costo',cap),ms=performance.now()-tic;
      if(S===Search)msRef+=ms;else msFast+=ms;
      pair.push([s.used,s.move,s.root.v,s.root.u,s.root.l,s.iter]);
    }
    assert.deepEqual(pair[0],pair[1]);
  }
  out.same.push({k,n,cap,msRef:round(msRef),msFast:round(msFast),ratio:round(msRef/msFast)});
}
function run(t,id,m,budget){
  const start=performance.now(), end=start+budget;
  let s;
  switch(m){
    case 'ab':s=alphabeta(t.game,id,Infinity,end);break;
    case 'costo':s=new Search(t.game,id).timed('costo',end);break;
    case 'inc':s=new Incremental(t.game,id).timed('costo',end);break;
    case 'blocco':case 'bloccoAB':s=blockSearch(t.game,id,'costo',2,m==='bloccoAB',Infinity,end);break;
    default:throw Error('metodo non valido');
  }
  const move=s.move??t.game.kids(id)[0],ms=performance.now()-start;
  return {id,m,used:s.used,ms,move:t.uci(id,move),optimal:+t.judge(id,move).optimal,fallback:s.move==null};
}
for(const t of games){
  t.sample=shuffled(t.pool,103);
  for(const id of t.sample.slice(100,140))for(const S of [Search,Incremental])
    new S(t.game,id).run('costo',512);
  for(const cap of [512,2048])identity(t,cap);
}
console.table(out.same);
for(const budget of [2,8]) for(const t of games) {
  const k=t.stats.material, n=budget===2?500:300, from=budget===2?3700:4200;
  const methods=budget===2?['ab','costo','inc','blocco','bloccoAB']:['ab','inc','bloccoAB'];
  const reps=3, rows=[], per=Array.from({length:n},()=>Object.fromEntries(methods.map(m=>[m,0])));
  for(const id of t.sample.slice(0,20)) for(const m of methods)run(t,id,m,2);
  for(let rep=0;rep<reps;rep++){
    for(let i=0;i<n;i++)for(let j=0;j<methods.length;j++){
      const m=methods[(i+rep+j)%methods.length], r=run(t,t.sample[i+from],m,budget);
      rows.push({rep,...r});per[i][m]+=r.optimal/reps;
    }
  }
  const stats=methods.map(m=>{
    const z=rows.filter(r=>r.m===m),times=z.map(r=>r.ms).sort((a,b)=>a-b);
    return {k,budget,m,n,opt:round(100*mean(per.map(r=>r[m]))),meanMs:round(mean(times)),
      p95:round(times[Math.ceil(times.length*0.95)-1]),over10:times.filter(v=>v>budget*1.1).length,
      fallback:z.filter(r=>r.fallback).length,visits:round(mean(z.map(r=>r.used)))};
  });
  const comparisons=methods.slice(1).map(m=>diff(per,m,'ab'));
  if(budget===2)comparisons.push(diff(per,'inc','costo'),diff(per,'bloccoAB','costo'));
  out.clock.push({stats,comparisons});
  writeFileSync(new URL('replica-'+budget+'-'+k+'.jsonl.gz',folder),gzipSync(rows.map(r=>JSON.stringify(r)).join('\n')+'\n'));
  console.table(stats);
}
writeFileSync(new URL('replica.json',folder),JSON.stringify(out,null,2)+'\n');
