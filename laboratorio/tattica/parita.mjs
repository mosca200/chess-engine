// Terzo campione autonomo: 120 posizioni per lunghezza, prima mossa pubblicata.
// Primario: risposteQ meno abQ. Secondari: impatto del solo terzo livello e
// delle versioni senza quiescenza. I tempi comprendono i costi della ricerca.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {Chess} from 'chess.js';
import {lines,push,uci,boardGame} from './posizioni.mjs';
import {shuffled,random} from '../alberi.mjs';
import {evaluateSearch} from './quiescenza.mjs';

const path=name=>new URL('../'+name,import.meta.url),read=name=>readFileSync(path(name));
const out={seed:631191,node:process.version,hash:{},results:[]};
const names=['alberi.mjs','lichess-inizio.zst','tattica/posizioni.mjs','tattica/risposte-varianti.mjs',
  'tattica/parita.mjs','tattica/quiescenza.mjs','tattica/package-lock.json',
  ...['tattica-matto','tattica-vantaggio','tattica-replica','tattica-matto3','estesa-breve','estesa-lunga']
  .map(k=>'risultati/'+k+'.jsonl.gz')];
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
assert.equal(old.size,1200);
for(const line of lines){
  const cols=line.split(',');
  if(old.has(cols[0]))games.add(gameKey(cols[8]));
}
assert.equal(games.size,1200);
const groups={breve:[],lunga:[]};
for(const line of shuffled(lines,out.seed)){
  const [id,fen,text,rating,,,,tags,url]=line.split(','),gid=gameKey(url);
  const moves=text.split(' '),themes=tags.split(' '),set=moves.length===4?'breve':moves.length>=6?'lunga':null;
  if(!set||groups[set].length>=120||old.has(id)||games.has(gid))continue;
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
assert.equal(games.size,1440);
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length, round=v=>+v.toFixed(5);
const pct=x=>round(mean(x)*100);
function diff(ys,x,y) {
  const d=ys.map(r=>r[x]-r[y]), n=d.length,rng=random(51021);
  const a=Float64Array.from({length:2000},()=>{
    let v=0;
    for(let i=0;i<n;i++)v+=d[Math.floor(rng()*n)];
    return v*100/n;
  }).sort();
  return {x,y,pp:pct(d),lo:round(a[49]),hi:round(a[1949]),
    better:d.filter(v=>v>0).length,worse:d.filter(v=>v<0).length};
}
function run(item,state,m,cap,ms) {
  const start=performance.now();
  const z=evaluateSearch(state.game,state.root,m,cap,ms);
  const elapsed=performance.now()-start;
  assert(z.used<=cap);
  const move=uci(z.move.move);
  assert(state.game.kids(state.root).includes(z.move));
  state.verify();
  return {...z,move,ok:+(move===item.reference),ms:ms===Infinity?null:elapsed};
}
for(const budget of [1024,4096,'50ms'])for(const [set,items] of Object.entries(groups)){
  const timed=typeof budget==='string',cap=timed?Infinity:budget,ms=timed?50:Infinity,reps=timed?2:1;
  const methods=timed?['abQ','risposteQ']:['abQ','risposteQ','terzoQ','ab','risposte'];
  if(timed)for(const item of items.slice(-6))for(const m of methods)run(item,boardGame(item.fen),m,Infinity,20);
  const sample=timed?items.slice(0,80):items,log=[],pairs=[];
  for(const [i,item] of sample.entries()) {
    const shared=timed?null:boardGame(item.fen),p={};
    for(const m of methods)p[m]=0;
    for(let rep=0;rep<reps;rep++) {
      const row={...item,rep};
      for(let j=0;j<methods.length;j++){
        const m=methods[(i+rep+j)%methods.length],state=shared??boardGame(item.fen);
        row[m]=run(item,state,m,cap,ms);
        p[m]+=row[m].ok/reps;
      }
      log.push(row);
    }
    pairs.push(p);
  }
  gz('parita-'+set+'-'+budget,log);
  const result={budget,set,n:sample.length,reps,summary:methods.map(m=>{
    const z=log.map(r=>r[m]);
    return {m,opt:pct(z.map(r=>r.ok)),visits:round(mean(z.map(r=>r.used))),
      qVisits:round(mean(z.map(r=>r.qVisits))),incomplete:z.filter(r=>r.incomplete).length,
      fallback:z.filter(r=>r.fallback).length,ms:timed?round(mean(z.map(r=>r.ms))):null,
      over10:timed?z.filter(r=>r.ms>ms*1.1).length:null};
  }),delta:diff(pairs,'risposteQ','abQ')};
  out.results.push(result);
  console.log(budget,set,result.summary.map(r=>[r.m,r.opt]),result.delta);
}
writeFileSync(path('risultati/parita.json'),JSON.stringify(out,null,2)+'\n');
