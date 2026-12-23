// Confronto di controllo. 400 problemi nuovi senza tag di matto, 200 brevi,
// 200 lunghi, almeno 10 pezzi, una sola posizione per partita.
// La soluzione pubblicata è soltanto un riferimento per la prima mossa.
// A nodi fissi la valutazione è memorizzata. A tempo ogni metodo parte da zero.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {Chess} from 'chess.js';
import {lines,push,uci,boardGame} from './posizioni.mjs';
import {shuffled,random} from '../alberi.mjs';
import {classic} from './controllo-ab.mjs';
import {alternative} from './risposte-varianti.mjs';
import {answerSearch} from './risposte.mjs';

const path=name=>new URL('../'+name,import.meta.url),read=name=>readFileSync(path(name));
const out={seed:94036,node:process.version,hash:{},fixed:[],timed:[]};
const names=['alberi.mjs','lichess-inizio.zst','tattica/posizioni.mjs','tattica/risposte.mjs',
  'tattica/risposte-varianti.mjs','tattica/controllo-ab.mjs','tattica/estesa.mjs','tattica/package-lock.json',
  ...['matto','vantaggio','replica','matto3'].map(k=>'risultati/tattica-'+k+'.jsonl.gz')];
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
assert.equal(old.size,800);
for(const line of lines){
  const cols=line.split(',');
  if(old.has(cols[0]))games.add(gameKey(cols[8]));
}
assert.equal(games.size,800);
const groups={breve:[],lunga:[]};
for(const line of shuffled(lines,out.seed)){
  const [id,fen,text,rating,,,,tags,url]=line.split(','),gid=gameKey(url);
  const moves=text.split(' '),themes=tags.split(' '),set=moves.length===4?'breve':moves.length>=6?'lunga':null;
  if(!set || groups[set].length>=200 || old.has(id)||games.has(gid))continue;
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
assert.equal(games.size,1200);
console.log('Nuovi problemi',groups.breve.length,groups.lunga.length);
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length, round=v=>+v.toFixed(5);
const pct=x=>round(mean(x)*100);
function diff(ys,x,y) {
  const d=ys.map(r=>r[x]-r[y]), n=d.length,rng=random(88844);
  const a=Float64Array.from({length:2000},()=>{
    let v=0;
    for(let i=0;i<n;i++)v+=d[Math.floor(rng()*n)];
    return v*100/n;
  }).sort();
  return {x,y,pp:pct(d),lo:round(a[49]),hi:round(a[1949]),
    better:d.filter(v=>v>0).length,worse:d.filter(v=>v<0).length};
}
const methods=['ordered','q','noShare','shared'];
const solve=(m,game,root,cap,timeout)=>m==='q'||m==='ordered'?
  classic(game,root,cap,{quiet:m==='q',timeout}):alternative(game,root,cap,{share:m==='shared',timeout});
function quality(s,item) {
  assert(s.move);
  const move=uci(s.move.move);
  return {move,ok:+(move===item.reference),used:s.used,depth:s.depth??null};
}
for(const [set,items] of Object.entries(groups)){
  const log=[];
  for(const item of items){
    const {root,game,verify}=boardGame(item.fen);
    for(const cap of [1024,4096]){
      const row={...item,cap};
      for(const m of methods) {
        const s=solve(m,game,root,cap,undefined);
        assert(s.used<=cap);
        row[m]=quality(s,item);
      }
      if(cap===1024){
        const original=answerSearch(game,root,cap);
        assert.deepEqual(row.shared,quality(original,item));
      }
      log.push(row);
    }
    verify();
    if(log.length%100===0)console.log(set,log.length/2);
  }
  gz('estesa-'+set,log);
  for(const cap of [1024,4096]){
    const z=log.filter(r=>r.cap===cap);
    const pairs=z.map(r=>Object.fromEntries(methods.map(m=>[m,r[m].ok])));
    const stats={set,cap,n:z.length,summary:methods.map(m=>({m,opt:pct(z.map(r=>r[m].ok)),
      visits:round(mean(z.map(r=>r[m].used))),fallback:z.filter(r=>r[m].depth===0).length})),
      diff:['ordered','q','noShare'].map(m=>diff(pairs,'shared',m))};
    out.fixed.push(stats);
    console.log(JSON.stringify(stats));
  }
}
function clockSearch(item,m,budget){
  const {root,game,verify}=boardGame(item.fen),timeout=Symbol();
  const start=performance.now(),end=start+budget;
  const timed={
    evaluate(n,depth){
      if(performance.now()>=end)throw timeout;
      const ev=game.evaluate(n,depth);
      if(performance.now()>=end)throw timeout;
      return ev;
    },
    kids(n){
      const children=game.kids(n);
      if(performance.now()>=end)throw timeout;
      return children;
    }
  };
  const s=solve(m,timed,root,Infinity,timeout);
  const emergency=!s.move;
  if(emergency)s.move=game.kids(root)[0];
  const elapsed=performance.now()-start;
  verify();
  return {id:item.id,m,emergency,elapsed,...quality(s,item)};
}
const clocks=['shared','q'];
for(const [set,items] of Object.entries(groups)){
  for(const item of items.slice(155,162))for(const m of clocks)clockSearch(item,m,25);
  for(const ms of [50,200]){
    const sample=ms===50?items.slice(0,80):items.slice(80,120);
    const log=[], pairs=sample.map(()=>({q:0,shared:0}));
    for(let rep=0;rep<2;rep++)for(let i=0;i<sample.length;i++)for(let j=0;j<2;j++){
      const m=clocks[(rep+i+j)%2];
      const row=clockSearch(sample[i],m,ms);
      pairs[i][m]+=row.ok*0.5;
      log.push({rep,...row});
    }
    const stats={set,ms,n:sample.length,reps:2,summary:clocks.map(m=>{
      const z=log.filter(r=>r.m===m),times=z.map(r=>r.elapsed).sort((a,b)=>a-b);
      return {m,opt:pct(z.map(r=>r.ok)),visits:round(mean(z.map(r=>r.used))),emergency:z.filter(r=>r.emergency).length,
        avg:round(mean(times)),p95:round(times[Math.ceil(times.length*0.95)-1]),over10:times.filter(v=>v>ms*1.1).length};
    }),diff:diff(pairs,'shared','q')};
    out.timed.push(stats);
    gz('estesa-tempo-'+set+'-'+ms,log);
    console.log(JSON.stringify(stats));
  }
}
writeFileSync(path('risultati/estesa.json'),JSON.stringify(out,null,2)+'\n');
