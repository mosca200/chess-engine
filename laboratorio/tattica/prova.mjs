// Problemi di mediogioco Lichess (CC0), 23 dicembre 2026.
// I temi sono usati soltanto nel campionamento e nell'analisi. I motori vedono una FEN.
// Stesso ordinamento e valutatore per tutti. Unità di budget: visita di una posizione.
// Niente tempi: memoizzazione per posizione e ramificazioni condivise fra metodi.
import {Chess} from 'chess.js';
import {lines,push,uci,boardGame} from './posizioni.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {shuffled,random} from '../alberi.mjs';
import {alphabeta} from '../ricerche.mjs';
import {Incremental} from '../incrementale.mjs';

const folder=new URL('../risultati/',import.meta.url);
mkdirSync(folder,{recursive:true});
import {Joint} from '../congiunta.mjs';
import {answerSearch} from './risposte.mjs';

const cap=1024, reserve=256, count=200;
const summary={cap,reserve,count,source:'https://database.lichess.org/lichess_db_puzzle.csv.zst',
  bytes:[0,524287],seed:271828,hash:{},samples:[]};
for(const name of ['tattica/prova.mjs','tattica/posizioni.mjs','tattica/risposte.mjs','congiunta.mjs','tattica/package-lock.json','lichess-inizio.zst','ricerche.mjs','alberi.mjs','incrementale.mjs'])
  summary.hash[name]=createHash('sha256').update(readFileSync(new URL('../'+name,import.meta.url))).digest('hex');
assert.equal(summary.hash['lichess-inizio.zst'],'e035957878e569f37f4f713c4b400208463ef15d68f4909501beb8959db1be96');
const groups={matto:[],vantaggio:[]}, seen=new Set(),games=new Set();
for(const line of shuffled(lines,summary.seed)){
  const [id,fen,text,rating,,,,tags,url]=line.split(',');
  const moves=text.split(' '),themes=tags.split(' '),gid=url.split('#')[0].replace('/black','');
  if(moves.length!==4 || !themes.includes('middlegame') || games.has(gid))continue;
  const set=themes.includes('mateIn2')?'matto':
    !themes.includes('mate') && (themes.includes('advantage')||themes.includes('crushing'))?'vantaggio':null;
  if(!set || groups[set].length>=count)continue;
  const b=new Chess(fen);
  push(b,moves[0]);
  const start=b.fen(), key=start.split(' ').slice(0,4).join(' ');
  if(seen.has(key) || b.board().flat().filter(Boolean).length<10)continue;
  const check=push(b,moves[1]).san.includes('+');
  push(b,moves[2]);push(b,moves[3]);
  if(set==='matto')assert(b.isCheckmate());
  seen.add(key);games.add(gid);
  groups[set].push({id,fen:start,reference:moves[1],rating:Number(rating),check});
}
for(const [name,rows] of Object.entries(groups)){
  console.log(name,rows.length);
  assert.equal(rows.length,count);
}

// Secondo campione dopo il pilota: 300 nuovi problemi di vantaggio e 100 matti
// in tre, disgiunti per partita. Si giudica la coincidenza della prima mossa.
groups.replica=[];
groups.matto3=[];
for(const line of shuffled(lines,424242)){
  const [id,fen,text,rating,,,,tags,url]=line.split(',');
  const moves=text.split(' '),themes=tags.split(' '),gid=url.split('#')[0].replace('/black','');
  if(!themes.includes('middlegame') || games.has(gid))continue;
  const set=moves.length===6 && themes.includes('mateIn3')?'matto3':
    moves.length===4 && !themes.includes('mate') && (themes.includes('advantage')||themes.includes('crushing'))?'replica':null;
  if(!set || groups[set].length>=(set==='replica'?300:100))continue;
  const b=new Chess(fen);
  push(b,moves[0]);
  const start=b.fen(), key=start.split(' ').slice(0,4).join(' ');
  if(seen.has(key) || b.board().flat().filter(Boolean).length<10)continue;
  const check=push(b,moves[1]).san.includes('+');
  for(const move of moves.slice(2))push(b,move);
  if(set==='matto3')assert(b.isCheckmate());
  seen.add(key);games.add(gid);
  groups[set].push({id,fen:start,reference:moves[1],rating:Number(rating),check});
}
assert.equal(groups.matto3.length,100);
assert.equal(groups.replica.length,300);
assert.equal(games.size,800);
// Verifica locale AND/OR. Una sola difesa senza matto invalida il tentativo.
// Una scadenza produce "sconosciuto". Tutti i nodi consumati restano a carico della prova.
function proof(game,root,budget) {
  const stop=Symbol();
  let visits=0;
  function see(n) {
    if(visits===budget)throw stop;
    visits++;
    return game.evaluate(n);
  }
  try{
    see(root);
    const moves=[...game.kids(root)];
    for(const a of moves)if(see(a)[0]===1)return {move:a,visits};
    moves.sort((a,b)=>Number(b.check)-Number(a.check)||a.legal.length-b.legal.length);
    for(const a of moves){
      if(a.ev[2])continue;
      let forced=true;
      for(const r of game.kids(a)){
        const reply=see(r);
        if(reply[2]){forced=false;break;}
        let found=false;
        for(const z of game.kids(r))if(see(z)[0]===1){found=true;break;}
        if(!found){forced=false;break;}
      }
      if(forced)return {move:a,visits};
    }
  }catch(e){if(e!==stop)throw e;}
  return {move:null,visits};
}
// Controllo separato dell'intera condizione di matto, senza ordine di visita né budget.
function exactMate(fen,move) {
  const b=new Chess(fen);
  push(b,move);
  if(b.isCheckmate())return true;
  if(b.isStalemate()||b.isDrawByFiftyMoves())return false;
  for(const r of b._moves()){
    b._makeMove(r);
    let ok=false;
    if(!b.isDrawByFiftyMoves())for(const z of b._moves()){
      b._makeMove(z);
      ok=b.isCheckmate();
      b._undoMove();
      if(ok)break;
    }
    b._undoMove();
    if(!ok)return false;
  }
  return true;
}
function solve(game,root,m,budget) {
  const s=m==='ab'?alphabeta(game,root,budget):m==='risposte'?answerSearch(game,root,budget):
    m==='congiunta'?new Joint(game,root).run('costo',budget):new Incremental(game,root).run('costo',budget);
  assert(s.move!==null && s.used<=budget);
  return {move:uci(s.move.move),visits:s.used};
}
function run(item,set){
  const {root,game,verify}=boardGame(item.fen);
  const a=solve(game,root,'ab',cap), c=solve(game,root,'costo',cap);
  const j=solve(game,root,'congiunta',cap),answer=solve(game,root,'risposte',cap);
  const p=proof(game,root,reserve);
  const guarded=m=>{
    if(p.move)return {move:uci(p.move.move),visits:p.visits};
    const r=solve(game,root,m,cap-p.visits);
    return {move:r.move,visits:r.visits+p.visits};
  };
  const ap=guarded('ab'),cp=guarded('costo'),rp=guarded('risposte');
  verify();
  const checked=new Map();
  const mate=move=>{
    if(!checked.has(move)) checked.set(move,exactMate(item.fen,move));
    return checked.get(move);
  };
  if(p.move)assert(mate(uci(p.move.move)));
  if(set==='matto')assert(mate(item.reference));
  const result={...item,proof:!!p.move,proofVisits:p.visits};
  for(const [m,r] of Object.entries({a,c,j,r:answer,ap,cp,rp})){
    assert(r.visits<=cap);
    result[m]={...r,ok:+(set==='matto'?mate(r.move):r.move===item.reference)};
  }
  return result;
}
const pct=(rows,f)=>+(100*rows.reduce((s,r)=>s+f(r),0)/rows.length).toFixed(3);
function stats(rows){
  const obj={n:rows.length};
  if(!rows.length)return obj;
  for(const m of ['a','c','j','r','ap','cp','rp'])obj[m]=pct(rows,r=>r[m].ok);
  obj.proven=rows.filter(r=>r.proof).length;
  return obj;
}
function diff(rows,a,b) {
  const rng=random(2612),d=rows.map(r=>r[a].ok-r[b].ok),n=rows.length;
  const ci=Float64Array.from({length:2000},()=>{
    let v=0;for(let i=0;i<n;i++)v+=d[Math.floor(rng()*n)];
    return 100*v/n;
  }).sort();
  return {a,b,pp:pct(rows,r=>r[a].ok-r[b].ok),lo:ci[49],hi:ci[1949],
    improved:d.filter(v=>v>0).length,worse:d.filter(v=>v<0).length};
}
for(const [set,items] of Object.entries(groups)){
  const log=[];
  for(const item of items) {
    log.push(run(item,set));
    if(log.length%50===0)console.log(set,log.length);
  }
  const metrics={set,all:stats(log),checkingKey:stats(log.filter(r=>r.check)),
    nonCheckingKey:stats(log.filter(r=>!r.check)),unproven:stats(log.filter(r=>!r.proof)),
    diff:[diff(log,'r','a'),diff(log,'j','c'),diff(log,'r','c'),diff(log,'rp','ap'),diff(log,'cp','c'),diff(log,'ap','a'),diff(log,'cp','ap'),diff(log,'c','a')]};
  console.log(set,metrics.all);
  summary.samples.push(metrics);
  writeFileSync(new URL('tattica-'+set+'.jsonl.gz',folder),gzipSync(log.map(r=>JSON.stringify(r)).join('\n')+'\n'));
}
writeFileSync(new URL('tattica.json',folder),JSON.stringify(summary,null,2)+'\n');
