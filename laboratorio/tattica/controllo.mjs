// Confronto incrociato dei finali contro chess.js e controllo dei log tattici.
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {endings,code} from '../finali.mjs';
import {pawns} from '../pedone.mjs';
import {shuffled} from '../alberi.mjs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url));
const summary=JSON.parse(read('risultati/tattica.json'));
for(const [name,sha] of Object.entries(summary.hash))
  assert.equal(createHash('sha256').update(read(name)).digest('hex'),sha);
function legal(b){
  return b.moves({verbose:true}).map(m=>m.from+m.to+(m.promotion||'')).sort();
}
function move(b,m){
  b.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]});
}
const counts={positions:0,moves:0,black:0,promotions:0,cases:0,certificates:0};
for(const t of [endings('Q'),endings('R'),pawns()]){
  const list=shuffled(t.pool,34566).slice(0,300);
  const twoPly=list.flatMap(r=>[r,t.game.kids(r)[0]]);
  if(t.stats.material==='P')twoPly.push(code(33,50,48,false));
  for(const id of twoPly){
    const fen=t.fen(id),b=new Chess(fen);
    const own=Array.from(t.game.kids(id),c=>t.uci(id,c)).sort();
    assert.deepEqual(own,legal(b),fen);
    counts.positions++;counts.moves+=own.length;counts.black+=+(b.turn()==='b');
    counts.promotions+=own.filter(m=>m.length===5).length;
  }
}
function mateWithinTwo(fen,proposed){
  const b=new Chess(fen);move(b,proposed);
  if(b.isCheckmate())return true;
  if(b.isDraw())return false;
  const defenses=legal(b);
  for(const r of defenses){
    move(b,r);
    if(b.isDraw() || !b.moves().some(san=>san.endsWith('#')))return false;
    b.undo();
  }
  return defenses.length>0;
}
const unique=new Set();
for(const group of summary.samples){
  const log=gunzipSync(read('risultati/tattica-'+group.set+'.jsonl.gz')).toString().trim().split('\n').map(l=>JSON.parse(l));
  assert.equal(group.all.n,log.length);
  const methods=['a','c','ap','cp','j','r','rp'];
  for(const row of log){
    assert(!unique.has(row.id));unique.add(row.id);
    const b=new Chess(row.fen), may=legal(b), mate=new Map();
    counts.cases++;
    for(const m of methods) {
      const r=row[m];
      assert(may.includes(r.move));
      assert(r.visits<=summary.cap);
      if(group.set==='matto' && !mate.has(r.move))mate.set(r.move,mateWithinTwo(row.fen,r.move));
      assert.equal(r.ok,+(group.set==='matto'?mate.get(r.move):r.move===row.reference));
    }
    if(row.proof){
      assert(mateWithinTwo(row.fen,row.ap.move));
      assert.equal(row.cp.move,row.ap.move);
      assert.equal(row.rp.move,row.ap.move);
      counts.certificates++;
    }
  }
  for(const m of methods){
    const percent=100*log.reduce((s,r)=>s+r[m].ok,0)/log.length;
    assert.equal(+percent.toFixed(3),group.all[m]);
  }
}
console.log('Controlli scacchistici completati',counts);
