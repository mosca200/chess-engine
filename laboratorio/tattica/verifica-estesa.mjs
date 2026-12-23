// Ricalcolo su log e file di origine. Non viene eseguito alcun metodo di ricerca.
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {lines,push} from './posizioni.mjs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const log=file=>gunzipSync(read('risultati/'+file+'.jsonl.gz')).toString().trim().split('\n').map(l=>JSON.parse(l));
const source=new Map(lines.map(l=>[l.slice(0,l.indexOf(',')),l.split(',')]));
const all=new Map(),positions=new Set(),games=new Set();
const counts={roots:0,tests:0,decisions:0};
function report(name) {
  const d=JSON.parse(read('risultati/'+name+'.json'));
  for(const [file,expected] of Object.entries(d.hash))
    assert.equal(createHash('sha256').update(read(file)).digest('hex'),expected,file);
  return d;
}
function register(r,set){
  const prev=all.get(r.id);
  if(prev) {
    assert.equal(prev.set,set);
    if(r.fen)assert.equal(prev.fen,r.fen);
    if(r.reference)assert.equal(prev.reference,r.reference);
    return prev;
  }
  const [,fen,line,,,,,,url]=source.get(r.id);
  const b=new Chess(fen),moves=line.split(' ');
  push(b,moves[0]);
  assert.equal(b.fen(),r.fen);
  assert.equal(moves[1],r.reference);
  if(set.endsWith('breve'))assert.equal(moves.length,4);
  if(set.endsWith('lunga'))assert(moves.length>=6);
  assert(b.board().flat().filter(Boolean).length>=10);
  const pos=b.fen().split(' ').slice(0,4).join(' '),game=url.split('#')[0].replace('/black','');
  assert(!games.has(game)&&!positions.has(pos));
  games.add(game);positions.add(pos);
  const legal=new Set(b.moves({verbose:true}).map(m=>m.from+m.to+(m.promotion||'')));
  assert(legal.has(r.reference));
  for(const u of moves.slice(1))push(b,u);
  const item={set,fen:r.fen,reference:r.reference,legal};
  all.set(r.id,item);
  counts.roots++;
  return item;
}

for(const k of ['matto','vantaggio','replica','matto3'])
  for(const r of log('tattica-'+k))register(r,'prima-'+k);
assert.equal(counts.roots,800);

const avg=values=>values.reduce((s,n)=>s+n,0)/values.length;
const same=(a,b)=>assert(Math.abs(a-b)<0.00001,a+' / '+b);
function check(stats,rows,set,cap,flat){
  const scores=new Map();
  for(const s of stats.summary){
    const unique=new Set(),z=[];
    for(const row of rows) {
      if(flat && row.m!==s.m)continue;
      const item=register(row,set),r=flat?row:row[s.m],key=row.id+'_'+(row.rep??0);
      assert(!unique.has(key));unique.add(key);
      assert((row.rep??0)<(stats.reps??1));
      assert(item.legal.has(r.move));
      assert.equal(r.ok,+(r.move===item.reference));
      assert(Number.isInteger(r.used) && r.used>=0 && r.used<=cap);
      if(r.qVisits!==undefined)assert(r.qVisits>=0 && r.qVisits<=r.used);
      if(cap===Infinity)assert((r.ms??r.elapsed)>0);
      z.push(r);
      if(!scores.has(row.id))scores.set(row.id,{});
      const p=scores.get(row.id);
      (p[s.m]??=[]).push(r.ok);
    }
    assert.equal(z.length,stats.n*(stats.reps??1));
    same(s.opt,100*avg(z.map(r=>r.ok)));
    same(s.visits,avg(z.map(r=>r.used)));
    if(s.qVisits!==undefined)same(s.qVisits,avg(z.map(r=>r.qVisits)));
    if(s.incomplete!==undefined)assert.equal(s.incomplete,z.filter(r=>r.incomplete).length);
    if(s.fallback!==undefined)assert.equal(s.fallback,z.filter(r=>r.fallback??(r.depth===0)).length);
    if(s.emergency!==undefined)assert.equal(s.emergency,z.filter(r=>r.emergency).length);
    if(cap===Infinity){
      const times=z.map(r=>r.ms??r.elapsed);
      same(s.ms??s.avg,avg(times));
      assert.equal(s.over10,times.filter(v=>v>1.1*(stats.ms??parseInt(stats.budget))).length);
    }
    counts.decisions+=z.length;
  }
  assert.equal(scores.size,stats.n);
  for(const p of scores.values())for(const {m} of stats.summary)assert.equal(p[m].length,stats.reps??1);
  for(const diff of [stats.diff??stats.delta??[]].flat()){
    const d=[...scores.values()].map(p=>avg(p[diff.x])-avg(p[diff.y]));
    same(diff.pp,100*avg(d));
    assert.equal(diff.better,d.filter(v=>v>0).length);
    assert.equal(diff.worse,d.filter(v=>v<0).length);
  }
  if(stats.vsPvs){
    for(const s of stats.summary){
      const z=rows.map(r=>r[s.m]);
      same(s.depth,avg(z.map(r=>r.depth)));
      assert.equal(s.completed,z.reduce((a,r)=>a+r.timeline.length,0));
      assert.equal(s.open,z.reduce((a,r)=>a+r.timeline.filter(t=>t.interval[1]>t.interval[0]).length,0));
      assert.equal(s.p2,z.filter(r=>r.depth>=2).length);
      for(const row of rows){
        const r=row[s.m],first=row[stats.summary[0].m];
        assert.equal(r.timeline.length,r.depth);
        assert.equal(r.fallback,r.depth===0);
        if(r.depth>0)assert.equal(r.move,r.timeline.at(-1).move);
        for(const [i,t] of r.timeline.entries()){
          assert(t.used<=r.used && t.depth===i+1);
          assert(t.interval[0]<=t.interval[1]);
          assert(all.get(row.id).legal.has(t.move));
          const other=first.timeline[i];
          if(!other)continue;
          assert.equal(t.move,other.move);
          assert(t.interval[0]<=other.interval[1] && t.interval[1]>=other.interval[0]);
        }
      }
    }
    for(const pair of stats.vsPvs){
      for(const [key,metric,factor] of [['depth','depth',1],['ok','pp',100]]){
        const d=[...scores.keys()].map(id=>avg(rows.filter(r=>r.id===id).map(r=>r[pair.m][key]-r.pvs[key])));
        same(pair[metric].diff,factor*avg(d));
        assert.equal(pair[metric].better,d.filter(v=>v>0).length);
        assert.equal(pair[metric].worse,d.filter(v=>v<0).length);
      }
      const common=rows.filter(r=>r[pair.m].depth>=2&&r.pvs.depth>=2);
      assert.equal(common.length,pair.n2);
      if(common.length)same(pair.ratio2,Math.exp(avg(common.map(r=>Math.log(r[pair.m].timeline[1].used/r.pvs.timeline[1].used)))));
    }
  }
  counts.tests++;
}
const ext=report('estesa'),sameQ=report('parita');
for(const t of ext.fixed)check(t,log('estesa-'+t.set).filter(r=>r.cap===t.cap),'estesa-'+t.set,t.cap,false);
for(const t of ext.timed)check(t,log('estesa-tempo-'+t.set+'-'+t.ms),'estesa-'+t.set,Infinity,true);
assert.equal(counts.roots,1200);
for(const t of sameQ.results)check(t,log('parita-'+t.set+'-'+t.budget),'parita-'+t.set,typeof t.budget==='number'?t.budget:Infinity,false);
assert.equal(counts.roots,1440);
assert.equal(counts.tests,14);
assert.equal(counts.decisions,7200);
for(const t of report('sfida').results)check(t,log('sfida-'+t.set+'-'+t.budget),'sfida-'+t.set,typeof t.budget==='number'?t.budget:Infinity,false);
assert.equal(counts.tests,22);
assert.equal(counts.roots,1760);
assert.equal(counts.decisions,10960);
console.log('Campioni disgiunti, mosse e riepiloghi coerenti',counts);
// Analisi successiva. Quanto può guadagnare, al massimo, una politica che si
// limita a scegliere fra due ordini di ricerca già fissati per tutta la radice?
for(const cap of [1024,4096]){
  const rows=['breve','lunga'].flatMap(set=>log('sfida-'+set+'-'+cap));
  const a=rows.map(r=>r.soglia),b=rows.map(r=>r.priorita);
  const changes=a.filter((r,i)=>r.move!==b[i].move).length;
  const correct=a.filter(r=>r.ok).length;
  const ceiling=a.filter((r,i)=>r.ok||b[i].ok).length;
  const lost=a.filter((r,i)=>r.ok&&!b[i].ok).length;
  assert.equal(ceiling,correct);
  assert.equal(changes,cap===4096?3:2);
  console.log('Confronto degli ordini a visite fisse',{cap,n:rows.length,changes,correct,ceiling,lost});
}
