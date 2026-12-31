import assert from 'node:assert/strict'
import { mkdtempDisposableSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import test from 'node:test'
import { gameFromStart } from '../auto01/comune.mjs'
import { serie, costo } from '../auto06/serie.mjs'
import { osserva, sintesi, perMetodo } from './mosse.mjs'
import { misura, sintesi as riepilogo } from './preferenza.mjs'

test('Ordine al Nero, scambio dei figli, correzioni nette e passaggi alla parità',()=>{
  const predittori={C:x=>x==='a'?100:0,P:x=>x==='a'?-100:0,V:()=>15}
  const dati={id:'1',famiglia:'f',fen:'- b',figli:[{fen:'a',cp:100},{fen:'b',cp:0}]}
  const a=misura(dati,predittori), b=misura({...dati,figli:dati.figli.toReversed()},predittori)
  assert.equal(a.valutazioni.P.errore,0)
  assert.equal(a.valutazioni.C.errore,b.valutazioni.C.errore)
  assert.deepEqual(riepilogo([a]),riepilogo([b]))
  const r=riepilogo([a])
  assert.equal(r.confronti['P-C'].correzioni,1)
  assert.equal(r.confronti['V-C'].aPari,1)
  assert.equal(r.confronti['P-V'].daPari,1)
  const vicino=misura({...dati,figli:[{fen:'a',cp:39},{fen:'b',cp:0}]},predittori)
  assert.equal(riepilogo([vicino]).ordinate,0)
  assert.equal(riepilogo([vicino]).n,1)
})

function risposta(q,mossa,cp) {
  const nodi=q.go.split(' ').at(-1)
  return {...q,ns:10,lines:[
    'info depth 1 score cp '+cp+' nodes 120 time 1 pv '+mossa,
    'info depth 2 score cp '+cp+' nodes 180 time 2 pv '+mossa,
    'info string total nodes '+nodi+' qnodes 0 time 2 tthits 0 ttbytes 125829120 peakbytes 0 mode PVS probes 0 researches 0 evaluations 1 decisions 2 open 0 questions 0 interrupted 0',
    'bestmove '+mossa
  ]}
}

test('Ripresa senza ripetere una ricerca e riuso interseme di C alla radice e sui figli',async t=>{
  const dir=mkdtempDisposableSync(join(tmpdir(),'auto07-test-'))
  t.after(()=>dir.remove())
  const memoria=new Map(), chiavi=new Set()
  let sospendi=true
  const tempo={fermo:()=>sospendi && chiavi.size===4,progresso:()=>{}}
  const ctx=seme=>({area:join(dir.path,'area'+seme),out:join(dir.path,'out'+seme),tempo,impronta:'test'})
  const blocco=seme=>({variante:true,nome:'mosse',firme:perMetodo(k=>({seme:k==='C'?null:seme})),
    storie:[{id:seme+'/1',origine:'1',fen:gameFromStart([]).board.fen(),storia:[]}]})
  const banco={osserva,costo,interroga:async(_,q)=>{
    const k=JSON.stringify(q)
    assert(!chiavi.has(k))
    chiavi.add(k)
    if(q.go==='go nodes 262144') return risposta(q,q.tipo==='C'?'e2e4':'d2d4',0)
    return risposta(q,'a7a6',q.position.endsWith('d2d4')?-60:0)
  }}
  assert.equal(await serie(ctx(1),blocco(1),memoria,banco),null)
  sospendi=false
  const a=await serie(ctx(1),blocco(1),memoria,banco)
  assert.equal(chiavi.size,5)
  const b=await serie(ctx(2),blocco(2),memoria,banco)
  assert.equal(chiavi.size,7)
  assert.deepEqual(a,b)
  const riusi=new Map()
  for(const s of [1,2])
    assert.deepEqual(await serie({...ctx(s),offline:true},blocco(s),riusi,banco),a)
  const esito=sintesi(a)
  assert.equal(esito.figli,2)
  assert.equal(esito.bilancio['P-C'].guadagni,1)
  assert.equal(esito.bilancio['V-C'].guadagni,1)
  assert.equal(esito.bilancio['P-V'].cambi,0)
})

test('Il confronto P contro V giudica direttamente anche la terza mossa',async()=>{
  const r={origine:'x',storia:[],fen:gameFromStart([]).board.fen()}
  const x=await osserva(r,{firme:{}},q=>{
    if(q.go==='go nodes 262144') return risposta(q,{P:'e2e4',V:'d2d4',C:'c2c4'}[q.tipo],0)
    return risposta(q,'a7a6',{e2e4:-60,d2d4:-120,c2c4:0}[q.position.slice(-4)])
  })
  assert.equal(Object.keys(x.figli).length,3)
  assert.equal(x.giudizi['P-V'].y,-1)
  assert.equal(x.giudizi['P-C'].y,1)
  assert.equal(x.giudizi['V-C'].y,1)
})
