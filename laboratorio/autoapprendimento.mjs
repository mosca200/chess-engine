// Terza prova esplorativa, successiva ai confronti di ricerca.
// Il modello impara dai risultati di 2 continuazioni giocate dallo stesso
// algoritmo congelato, senza consultare le tabelle degli esiti durante il training.
// 2000 radici per materiale, verifica su 500, prova su 1000 radici nuove
// (indici 4500..5499). Classificatore e soglia 0.1 fissati prima della prova.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {endings} from './finali.mjs';
import {pawns} from './pedone.mjs';
import {compare,play,label,names} from './confronto.mjs';
import {random,shuffled} from './alberi.mjs';
import {ridge,predict} from './modello.mjs';

const folder=new URL('./risultati/',import.meta.url);
mkdirSync(folder,{recursive:true});
const games=[endings('Q'),endings('R'),pawns()];
for(const t of games)t.ord=shuffled(t.pool,103);
const summary={hash:{},training:[]};
for(const name of ['alberi.mjs','finali.mjs','pedone.mjs','ricerche.mjs','incrementale.mjs','modello.mjs','autoapprendimento.mjs','confronto.mjs'])
  summary.hash[name]=createHash('sha256').update(readFileSync(new URL(name,import.meta.url))).digest('hex');
const gz=(file,rows)=>writeFileSync(new URL(file+'.jsonl.gz',folder),gzipSync(rows.map(r=>JSON.stringify(r)).join('\n')+'\n'));
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
const pct=x=>+(mean(x)*100).toFixed(4);
const rows=[];
for(const immediate of [false,true]){
  const tag=immediate?'immediata-':'';
  const report={hash:summary.hash,training:summary.training.slice(0,2),validation:[],test:[]};
  for(const t of games){
    const k=t.stats.material,log=[];
    if(immediate && k!=='P') continue;
    if(k==='P' && immediate) rows.length=summary.beforePawn;
    if(k==='P' && !immediate) summary.beforePawn=rows.length;
    for(const id of t.ord.slice(200,2200)){
      const c=compare(t.game,id);
      const first=play(t.game,id,c.a,immediate),second=play(t.game,id,c.b,immediate);
      const y=label(first,second,k);
      if(y!==null) {
        // La simmetria rende la preferenza antisimmetrica scambiando i candidati.
        rows.push({x:c.x,y},{x:c.x.map(v=>-v),y:-y});
      }
      log.push({id,first,second,y});
    }
    gz(tag+'partite-'+k,log);
    const item={k,paired:log.length,unfinished:log.filter(r=>r.y===null).length,
      tied:log.filter(r=>r.y===0).length,bWins:log.filter(r=>r.y===1).length,aWins:log.filter(r=>r.y===-1).length};
    console.log('Continuazioni',item);
    report.training.push(item);
  }
  const model={...ridge(rows),names};
  assert(Math.abs(model.offset)<1e-10 && model.w.every(Number.isFinite));
  report.model=model;
  for(const set of ['validation','test']) for(const t of games) {
    const ids=set==='test'?t.ord.slice(4500,5500):t.ord.slice(2200,2700);
    const k=t.stats.material, samples=[];
    for(const id of ids){
      const c=compare(t.game,id),margin=predict(model,c.x),swap=!c.locked && margin>0.1;
      // Primo accesso al giudizio delle due mosse, dopo la scelta.
      const a=+t.judge(id,c.a).optimal,b=+t.judge(id,c.b).optimal;
      samples.push({id,fen:t.fen(id),margin,swap,a,b,pick:swap?b:a,
        moveA:t.uci(id,c.a),moveB:t.uci(id,c.b)});
    }
    gz(tag+'scelte-'+set+'-'+k,samples);
    const d=samples.map(r=>r.pick-r.a), rng=random(11519);
    const ci=Float64Array.from({length:2000},()=>{
      let s=0;
      for(let i=0;i<d.length;i++)s+=d[Math.floor(rng()*d.length)];
      return s/d.length*100;
    }).sort();
    const item={k,n:ids.length,base:pct(samples.map(r=>r.a)),learned:pct(samples.map(r=>r.pick)),
      swaps:samples.filter(r=>r.swap).length,better:d.filter(v=>v>0).length,worse:d.filter(v=>v<0).length,
      ceiling:pct(samples.map(r=>Math.max(r.a,r.b))),pp:pct(d),lo:ci[49],hi:ci[1949]};
    console.log(set,item);
    report[set].push(item);
  }
  writeFileSync(new URL(tag+'autoapprendimento.json',folder),JSON.stringify(report,null,2)+'\n');
  if(!immediate)summary.training=report.training;
}
