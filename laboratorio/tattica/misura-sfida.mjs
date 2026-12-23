// Confronto finale a parità di quiescenza, esiti e gestione dei limiti.
// Ipotesi primaria: a 50 ms la variante soglia completa più livelli di PVS.
// Valutare separatamente problemi brevi e lunghi. Secondari: costo a d=2
// condizionato al completamento, qualità prima mossa e meccanismi di priorità.
// Ciascuna serie di tempi parte da un albero vuoto, con ordine invertito.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {Chess} from 'chess.js';
import {lines,push,uci,boardGame} from './posizioni.mjs';
import {shuffled,random} from '../alberi.mjs';
import {decide,methods} from './sfida.mjs';

const path=name=>new URL('../'+name,import.meta.url),read=name=>readFileSync(path(name));
const out={seed:31143,node:process.version,hash:{},results:[]};
const names=['alberi.mjs','lichess-inizio.zst','tattica/posizioni.mjs','tattica/sfida.mjs',
  'tattica/misura-sfida.mjs','tattica/package-lock.json',
  ...['tattica-matto','tattica-vantaggio','tattica-replica','tattica-matto3','estesa-breve','estesa-lunga',
     'parita-breve-1024','parita-lunga-1024'].map(k=>'risultati/'+k+'.jsonl.gz')];
for(const name of names)out.hash[name]=createHash('sha256').update(read(name)).digest('hex');
const gz=(file,rows)=>writeFileSync(path('risultati/'+file+'.jsonl.gz'),gzipSync(rows.map(r=>JSON.stringify(r)).join('\n')+'\n'));
const old=new Set(),games=new Set(),positions=new Set();
const boardKey=fen=>fen.split(' ').slice(0,4).join(' ');
const gameKey=url=>url.split('#')[0].replace('/black','');
for(const name of names.filter(n=>n.endsWith('.gz'))){
  for(const s of gunzipSync(read(name)).toString().trim().split('\n')){
    const r=JSON.parse(s);old.add(r.id);positions.add(boardKey(r.fen));
  }
}
assert.equal(old.size,1440);
for(const line of lines){
  const cols=line.split(',');
  if(old.has(cols[0]))games.add(gameKey(cols[8]));
}
assert.equal(games.size,1440);
const groups={breve:[],lunga:[]};
for(const line of shuffled(lines,out.seed)){
  const [id,fen,text,rating,,,,tags,url]=line.split(','),gid=gameKey(url);
  const moves=text.split(' '),themes=tags.split(' '),set=moves.length===4?'breve':moves.length>=6?'lunga':null;
  if(!set||groups[set].length>=160||old.has(id)||games.has(gid))continue;
  if(!themes.includes('middlegame') || themes.includes('mate') ||
    !(themes.includes('advantage') || themes.includes('crushing')))continue;
  const b=new Chess(fen);
  push(b,moves[0]);
  const start=b.fen(), key=boardKey(start);
  if(positions.has(key) || b.board().flat().filter(Boolean).length<10)continue;
  const checking=push(b,moves[1]).san.includes('+');
  for(const move of moves.slice(2))push(b,move);
  positions.add(key);games.add(gid);
  groups[set].push({id,fen:start,reference:moves[1],rating:Number(rating),checking,length:moves.length-1});
}
assert.equal(games.size,1760);
console.log('Nuovi problemi',groups.breve.length,groups.lunga.length);
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length, round=v=>+v.toFixed(5);
function delta(d) {
  const n=d.length,rng=random(77532);
  const a=Float64Array.from({length:2000},()=>{
    let v=0;
    for(let i=0;i<n;i++)v+=d[Math.floor(rng()*n)];
    return v/n;
  }).sort();
  return {diff:round(mean(d)),lo:round(a[49]),hi:round(a[1949]),
    better:d.filter(v=>v>0).length,worse:d.filter(v=>v<0).length};
}
function run(item,state,m,opt) {
  const start=performance.now();
  const z=decide(state.game,state.root,m,{...opt,trace:true});
  const elapsed=performance.now()-start;
  assert(z.used<=(opt.cap??Infinity));
  const move=uci(z.move.move);
  assert(state.game.kids(state.root).includes(z.move));
  state.verify();
  const timeline=z.timeline.map(t=>({...t,move:uci(t.move.move)}));
  return {...z,timeline,move,ok:+(move===item.reference),ms:opt.ms?elapsed:null};
}
function agreement(row,all) {
  // A profondità pari tutti devono scegliere la medesima mossa con identico spareggio.
  const history=[];
  for(const method of all)for(const t of row[method].timeline){
    const target=history[t.depth];
    if(target){
      assert.equal(t.move,target.move,row.id+' '+method+' '+t.depth);
      assert(t.interval[0]<=target.interval[1]&&t.interval[1]>=target.interval[0]);
    }else history[t.depth]=t;
  }
}
function summarize(set,budget,items,all,reps,rows) {
  const ms=typeof budget==='string'?parseInt(budget):null;
  const summary=all.map(m=>{
    const z=rows.map(r=>r[m]),completed=z.reduce((s,r)=>s+r.decisions,0),open=z.reduce((s,r)=>s+r.open,0);
    return {m,opt:round(100*mean(z.map(r=>r.ok))),visits:round(mean(z.map(r=>r.used))),depth:round(mean(z.map(r=>r.depth))),
      qVisits:round(mean(z.map(r=>r.qVisits))),p2:z.filter(r=>r.depth>=2).length,
      fallback:z.filter(r=>r.fallback).length,open,completed,hits:round(mean(z.map(r=>r.hits))),
      ms:ms?round(mean(z.map(r=>r.ms))):null,over10:ms?z.filter(r=>r.ms>ms*1.1).length:null};
  });
  const vsPvs=all.filter(m=>m!=='pvs').map(m=>{
    const common=rows.filter(r=>r[m].depth>=2&&r.pvs.depth>=2);
    function diff(key,scale=1){
      return delta(items.map((_,i)=>scale*mean(rows.slice(i*reps,(i+1)*reps).map(r=>r[m][key]-r.pvs[key]))));
    }
    return {m,depth:diff('depth'),pp:diff('ok',100),n2:common.length,
      ratio2:common.length?round(Math.exp(mean(common.map(r=>Math.log(r[m].timeline[1].used/r.pvs.timeline[1].used))))):null};
  });
  out.results.push({set,budget,n:items.length,reps,summary,vsPvs});
  gz('sfida-'+set+'-'+budget,rows);
  console.log(set,budget,summary.map(s=>[s.m,s.depth,s.opt,s.fallback]),vsPvs.find(s=>s.m==='soglia'));
}
for(const [set,items] of Object.entries(groups)){
  const logs=[[],[]];
  for(const [i,item] of items.entries()){
    const state=boardGame(item.fen);
    for(const [k,cap] of [1024,4096].entries()){
      const row={...item,rep:0};
      for(let j=0;j<methods.length;j++){
        const m=methods[(i+j)%methods.length];
        row[m]=run(item,state,m,{cap});
        if(k===1)assert.deepEqual(row[m].timeline.filter(t=>t.used<=1024),logs[0][i][m].timeline);
      }
      agreement(row,methods);
      logs[k].push(row);
    }
    if(i%40===39)console.log(set,i+1);
  }
  for(const [k,cap] of [1024,4096].entries())summarize(set,cap,items,methods,1,logs[k]);
}
for(const [set,items] of Object.entries(groups)){
  const all=['pvs','soglia'];
  for(const item of items.slice(-8))for(const m of all)run(item,boardGame(item.fen),m,{ms:25});
  for(const ms of [50,200]){
    const sample=ms===50?items.slice(0,100):items.slice(100,150),rows=[];
    for(const [i,item] of sample.entries())for(let rep=0;rep<2;rep++) {
      const row={...item,rep};
      for(let j=0;j<all.length;j++){
        const m=all[(i+rep+j)%all.length];
        row[m]=run(item,boardGame(item.fen),m,{ms});
      }
      agreement(row,all);
      rows.push(row);
    }
    summarize(set,ms+'ms',sample,all,2,rows);
  }
}
writeFileSync(path('risultati/sfida.json'),JSON.stringify(out,null,2)+'\n');
