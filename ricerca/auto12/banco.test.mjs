import assert from 'node:assert/strict'
import { hrtime } from 'node:process'
import { setImmediate } from 'node:timers/promises'
import { mkdtempDisposableSync, renameSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { startBoard } from '../banco/partite.mjs'
import { digest } from '../auto01/coda.mjs'
import { apri } from '../auto01/partite.mjs'
import { leggiModello, scegli } from '../auto03/modello.mjs'
import { segnali } from '../auto03/ricerca.mjs'
import { scrivi, pacchetto } from '../auto06/archivio.mjs'
import { coda, processiPerFlusso } from './coda.mjs'
import { motore, carica, parita } from './modelli.mjs'
import { chiave, esegui, indicizza, nuovo, ricostruisci } from './turni.mjs'
import { esportaPausa, ripristina, recupero, salva as salvaBanco } from './partite.mjs'
import { modelliCostanti, estrai } from './strategie.mjs'
import { coerenza } from '../auto10/calendario.mjs'
import { root, leggi } from '../auto01/comune.mjs'
import { tabula } from './strategie.mjs'
import { programma, flussiB, coordinate } from './calendario.mjs'

const quota=262144
const input=Array(5330).fill({azioni:[0,2,2,2]})
const costante=(a,b)=>({prezzo:1,righe:Array(16).fill(Array(27).fill(0)),finale:[a,b,0,0,0,0]})
const modelli={K0:costante(0,0),K1:costante(1,0),K2:costante(1,2),E:costante(0,1),R:costante(0,1),A:costante(0,1)}
const regole={modelli,input}
const ctx={impronta:digest('test'),numero:1,calendario:digest('prova'),eseguibili:{C:digest('C'),A:digest('A')},
  pesi:digest('pesi'),modello:{C:null,...Object.fromEntries(Object.entries(modelli).map(([k,v])=>[k,digest(v)]))},
  strategie:{B1:{seme:20011},B2:{seme:20012},C:'C',A:'A',E:'E',R:'R'}}
const mosse=['f2f3','e7e5']
const r={id:1,apertura:1,famiglia:'test',mosse,fen:startBoard(mosse).fen(),bianco:'B1',nero:'C'}
const linea=['a2a3','b8c6','b2b3','a7a6','c2c3','b7b6','d2d3','g8f6','e2e3']
const radici=Array.from({length:144},(_,i)=>({famiglia:'g'+i%24,fen:'test'+i,mosse,chiave:i}))
const sempre=()=>false

function sintetica(q, move) {
  const { tipo, creditoPrima: credito } = q
  const lines = []
  const levels = [1,2].map(depth => ({ depth, move, lower: -31, nodes: depth * 65536 }))
  for (const { depth, nodes } of levels) {
    lines.push('info depth ' + depth + ' score cp -31' +
      ' nodes ' + nodes + ' time 1 pv ' + move)
  }
  let costo = quota
  if (tipo === 'A') {
    const model = modelli[q.processo]
    const a = scegli(model,segnali(levels),credito)
    const t = { d: 1, n: 65536, credito, a, h: 1, consiglio: a, x: segnali(levels), s: model.finale }
    if (!a) lines.length = 1
    lines.push('info string auto03 ' + JSON.stringify(t))
    costo = a ? quota * a : 65536
  }
  const profondita = costo < quota ? 1 : 2
  lines.push('info string total nodes ' + costo + ' qnodes 0 time 5 tthits 0 ttbytes 125829120 peakbytes 0 mode ' +
    'PVS probes 0 researches 0 evaluations 1 decisions ' + profondita +
    ' open 0 questions 0 interrupted 0', 'bestmove ' + move)
  return { lines, ns: 4 }
}

function banco(linea) {
  let tempo = 0
  const visti = [], timer = () => tempo += 10
  function istanza(nome) {
    const sent = []
    let invio
    return { sent, invio: () => invio, search: async q => {
      visti.push([nome, q])
      invio = timer()
      sent.push([...q.options, q.position, 'isready'].join('\n'), q.go, 'isready')
      const raw = sintetica(q, linea[q.ply - 3])
      return raw
    } }
  }
  return { timer, visti, motori: Object.fromEntries(processiPerFlusso().map(k=>[k,istanza(k)])) }
}


test('parità con la tabella completa di AUTO-10 applicando il costruttore ad A',()=>{
  const {tabella,sha256Input}=tabula(join(root,'runs/AUTO-03/modello.txt'))
  const atteso=leggi(join(root,'runs/AUTO-10/strategie.json'))
  assert.deepEqual(tabella,atteso.tabella)
  assert.equal(sha256Input,atteso.strategie.B1.sha256Input)
})

test('192 E-A comuni già presenti nelle 288, quattro blocchi, flussi indipendenti dall’ordine',()=>{
  const calendario=programma(radici)
  assert.equal(new Set(calendario.map(g=>[g.apertura,g.bianco,g.nero].join('/'))).size,1440)
  const primaria=calendario.filter(g=>g.chi==='E' && g.avversario==='A')
  assert.equal(primaria.length,288)
  const comuni=primaria.filter(g=>g.comune)
  assert.equal(comuni.length,192)
  assert.equal(new Set(comuni.map(g=>g.id)).intersection(new Set(primaria.map(g=>g.id))).size,192)
  for(const blocco of Map.groupBy(calendario,g=>g.blocco).values()) {
    assert.equal(blocco.length,360)
    const gruppi=Map.groupBy(blocco.filter(g=>g.comune),g=>g.bianco+'/'+g.nero)
    assert.equal(gruppi.size,14)
    for(const partite of gruppi.values()) {
      assert.equal(partite.length,24)
      assert.equal(new Set(partite.map(g=>g.famiglia)).size,24)
    }
  }
  assert.equal(coordinate(input,ctx.strategie).length,384)
  for(const g of calendario) {
    g.replies=[]
    const colore=g.bianco.startsWith('B')?'bianco':g.nero.startsWith('B')?'nero':null
    if(!colore) continue
    for(let n=1;n<=10+g.id%33;n++) {
      const creditoPrima=g.id%4*quota
      const t=estrai(input,g[colore],g.apertura,colore,n,creditoPrima)
      g.replies.push({engine:g[colore],creditoPrima,estrazione:t,processo:'K'+t.richiesta,
        utile:n%3!==0,effettiva:n%3?t.richiesta:1})
    }
  }
  const a=flussiB(calendario,input)
  assert.deepEqual(flussiB(calendario.reverse(),input),a)
  assert(a.senzaPunto===a.sostituzioni)
  calendario.find(g=>g.replies.length).replies[3].estrazione.indice++
  assert.throws(()=>flussiB(calendario,input))
  const identici=programma(radici,true)
  assert.equal(identici.length,864)
  assert(identici.every(g=>g.chi==='E' && g.avversario!=='R'))
})

test('salvataggio transitorio, trasferimento della pausa, saldi e ripresa B senza duplicati',async()=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto12-banco-'))
  try {
    const area=join(tmp.path,'prima'),out=join(tmp.path,'out'),dir=join(tmp.path,'dopo')
    const x=coda([r])
    const processi=Array.from({length:12},(_,i)=>Object.fromEntries(
      processiPerFlusso().map((k,j)=>[k,{pid:7*i+j+1,avvioUTC:'2025-01-01'}])))
    x.avvia(processi)
    const g=nuovo(r,1,ctx)
    const {motori,timer,visti}=banco(linea)
    let errori=0
    function salva(g) {
      scrivi(join(area,'id/0001.json.gz'),pacchetto(g),(a,b)=>{
        if(g.replies.length===5 && errori<3) throw Object.assign(Error('transitorio'),{code:['EBUSY','EACCES','EPERM'][errori++]})
        renameSync(a,b)
      })
    }
    await esegui(g,ricostruisci(g,r,ctx,regole),motori,1,timer,salva,()=>visti.length===5)
    assert.equal(errori,3)
    assert.equal(g.replies[4].creditoDopo,131072)
    x.pausa()
    scrivi(join(area,'stato.json.gz'),pacchetto({contesto:ctx,eventi:x.eventi}))
    assert.equal(esportaPausa({area,out}),1)
    ripristina(dir,out,ctx)
    const b=recupero(dir,[r],ctx,regole,sempre), ripresa=b.partite.get(1)
    assert.deepEqual(ripresa,g)
    b.x.avvia(processi)
    await esegui(ripresa,b.riprese.get(1),motori,b.x.sessione(),timer,()=>{},()=>visti.length===9,indicizza(b.partite))
    assert.equal(visti.length,9)
    assert.equal(indicizza(b.partite).size,9)
    assert.deepEqual(visti.map(([k])=>k),['K0','C','K0','C','K2','C','K0','C','K2'])
    assert.equal(ripresa.replies[8].creditoDopo,65536)
    ricostruisci(ripresa,r,ctx,regole)
    ripresa.replies[4].estrazione.indice++
    assert.throws(()=>ricostruisci(ripresa,r,ctx,regole))
    assert.throws(()=>recupero(dir,[r],{...ctx,impronta:digest('altro')},regole,sempre))
  } finally {tmp.remove()}
})

test('due avversari simultanei, riuso di B solo dopo il salvataggio della fonte',async()=>{
  const cache=new Map(), partite=new Map(), {motori,timer,visti}=banco(linea), salvati=[]
  const prove=[r,{...r,id:2,nero:'A'}].map(rs=>{
    const g=nuovo(rs,rs.id,ctx)
    partite.set(rs.id,g)
    return esegui(g,ricostruisci(g,rs,ctx,regole),motori,1,timer,async g=>{
      await setImmediate()
      salvati.push(g.id)
    },()=>g.replies.length===1,cache)
  })
  await Promise.all(prove)
  assert.deepEqual(salvati,[1,2])
  assert.equal(visti.length,1)
  assert.equal(indicizza(partite).size,1)
  const g=partite.get(2), q=g.replies[0]
  for(const nome of ['politica','fen','position','tipo','options','creditoPrima']) {
    assert.notEqual(chiave(g,q),chiave(g,{...q,[nome]:'alterato'}))
  }
  g.tempi[0][3]=2
  assert.throws(()=>indicizza(partite))
})

test('un salvataggio sincronizzato ma senza rinomina prolunga il prefisso una sola volta',async()=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto12-rename-'))
  try {
    const dir=tmp.path, x=coda([r]), g=nuovo(r,1,ctx)
    x.avvia(Array.from({length:12},(_,i)=>Object.fromEntries(
      processiPerFlusso().map((k,j)=>[k,{pid:7*i+j+1,avvioUTC:'2025-01-01'}]))))
    scrivi(join(dir,'stato.json.gz'),pacchetto({contesto:ctx,eventi:x.eventi}))
    const {motori,timer,visti}=banco(linea)
    await assert.rejects(esegui(g,ricostruisci(g,r,ctx,regole),motori,1,timer,g=>{
      const blocco=()=>{throw Object.assign(Error('rinomina bloccata'),{code:'EPERM'})}
      salvaBanco(join(dir,'id/0001.json.gz'),g,g.replies.length===3?blocco:renameSync)
    },sempre),{message:'rinomina bloccata',sincronizzato:true})
    const b=recupero(dir,[r],ctx,regole,sempre), ripresa=b.partite.get(1)
    assert.equal(ripresa.replies.length,3)
    assert.deepEqual(recupero(dir,[r],ctx,regole,sempre).partite.get(1),ripresa)
    await esegui(ripresa,b.riprese.get(1),motori,2,timer,()=>{},()=>visti.length===5,indicizza(b.partite))
    assert.equal(indicizza(b.partite).size,5)
    assert.equal(ripresa.replies[4].creditoDopo,131072)
  } finally {tmp.remove()}
})

test('parità C++20 e sette processi UCI, inclusa la stessa azione da modelli diversi',{
  skip:process.env.ANDREA_AUTO12_UCI!=='1'
},async t=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto12-uci-')), out=tmp.path
  for(const [k,v] of Object.entries(modelliCostanti())) scrivi(join(out,'modelli','K'+k[1]+'.txt'),v)
  for(const id of ['A','E','R']) copyFileSync(join(root,'runs/AUTO-03/modello.txt'),join(out,'modelli',id+'.txt'))
  const m=leggiModello(motore('A',out).args[3])
  const righe=[-128,0,128].map(v=>Array(20).fill(v)).map(x=>({x,azioni:[0,1,2,3].map(i=>scegli(m,x,i*quota))}))
  assert.deepEqual(parita(righe,out,false),parita(righe,out,true))
  const motori={}, base=hrtime.bigint(), timer=()=>Number(hrtime.bigint()-base)
  try {
    for(const k of processiPerFlusso([{bianco:'R'}])) motori[k]=await apri(motore(k,out),timer)
    const risultati=[]
    for(const [i,[colore,azioni]] of [['B1',[1,1,1,1]],['C',null],['A',null],['E',null],['R',null],['B2',[0,2,2,2]]].entries()) {
      const reg={modelli:carica(out),input:Array(5330).fill({azioni})}
      const rs={...r,id:i+1,bianco:colore,nero:colore==='C'?'A':'C'}, g=nuovo(rs,1,ctx)
      await esegui(g,ricostruisci(g,rs,ctx,reg),motori,1,timer,()=>{},()=>g.replies.length===8)
      ricostruisci(g,rs,ctx,reg)
      assert.equal(indicizza(new Map([[g.id,g]])).size,8)
      risultati.push(g)
    }
    const prova=coerenza(risultati)
    assert(prova.distinte>0 && prova.confronti['B1-C']>0)
    risultati[1].replies[0].nodi--
    assert.throws(()=>coerenza(risultati))
  } finally {
    await Promise.all(Object.values(motori).map(m=>m.close()))
    tmp.remove()
  }
})


test('interruzione, ripresa e rigioco conservano estrazioni, PGN, esito e fonti uniche',async()=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto12-esito-'))
  try {
    const dir=tmp.path
    const linea=['a2a3','b8c6','b2b3','a7a6','g2g4','d8h4']
    const x=coda([r])
    const processi=Array.from({length:12},(_,i)=>Object.fromEntries(
      processiPerFlusso().map((k,j)=>[k,{pid:7*i+j+1,avvioUTC:'2025-01-01'}])))
    x.avvia(processi)
    const bancoA=banco(linea), completo=nuovo(r,1,ctx)
    await esegui(completo,ricostruisci(completo,r,ctx,regole),bancoA.motori,1,bancoA.timer,()=>{},sempre)
    const g=nuovo(r,1,ctx), {motori,timer,visti}=banco(linea)
    await esegui(g,ricostruisci(g,r,ctx,regole),motori,1,timer,g=>{
      scrivi(join(dir,'id/0001.json.gz'),pacchetto(g))
    },()=>visti.length===3)
    x.pausa()
    scrivi(join(dir,'stato.json.gz'),pacchetto({contesto:ctx,eventi:x.eventi}))
    const b=recupero(dir,[r],ctx,regole,sempre), ripresa=b.partite.get(1)
    b.x.avvia(processi.reverse())
    await esegui(ripresa,b.riprese.get(1),motori,2,timer,()=>{},sempre,indicizza(b.partite))
    assert.equal(visti.length,linea.length)
    assert.equal(indicizza(b.partite).size,linea.length)
    assert.deepEqual(ripresa.replies,completo.replies)
    assert.equal(ripresa.result,'0-1')
    assert.equal(ripresa.pgn,completo.pgn)
    ricostruisci(ripresa,r,ctx,regole)
    ripresa.replies[0].creditoDopo=-1
    assert.throws(()=>ricostruisci(ripresa,r,ctx,regole))
  } finally {tmp.remove()}
})
