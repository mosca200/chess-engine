import assert from 'node:assert/strict'
import { hrtime } from 'node:process'
import { setImmediate } from 'node:timers/promises'
import { mkdtempDisposableSync, renameSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { startBoard } from '../banco/partite.mjs'
import { digest } from '../auto01/coda.mjs'
import { apri } from '../auto01/partite.mjs'
import { leggiModello } from '../auto03/modello.mjs'
import { motore, segnali } from '../auto03/ricerca.mjs'
import { scrivi, pacchetto } from '../auto06/archivio.mjs'
import { coda } from '../auto08/coda.mjs'
import { apri as avviaInterprete, decidi } from '../auto08/alberi.mjs'
import { chiave, esegui, indicizza, nuovo, ricostruisci } from './turni.mjs'
import { esportaPausa, ripristina, recupero } from './partite.mjs'
import { conta, estrai } from './strategie.mjs'
import { programma, flussiM } from './calendario.mjs'

const quota=262144
const model={prezzo:1,righe:Array(16).fill(Array(27).fill(0)),finale:[0,1,0,0,0,0]}
const regole={model,verifica:decidi,decidi:async(...a)=>decidi(...a)}
const tabella=conta(['AC'.repeat(41)])
const ctx={impronta:digest('test'),numero:1,calendario:digest('prova'),eseguibili:{C:digest('C'),A:digest('A')},
  pesi:digest('pesi'),modello:digest(model),strategie:{M:tabella,C:'C',A:'A',R34:['stasi',3,'A','C']}}
const mosse=['f2f3','e7e5']
const r={id:1,apertura:1,famiglia:'test',mosse,fen:startBoard(mosse).fen(),bianco:'M',nero:'C'}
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
    const a = credito >= quota ? 2 : 0
    const t = { d: 1, n: 65536, credito, a, h: 1, consiglio: a, x: segnali(levels), s: model.finale }
    if (!a) lines.length = 1
    lines.push('info string auto03 ' + JSON.stringify(t))
    costo = a ? quota * 2 : 65536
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
  return { timer, visti, motori: { A: istanza('A'), C: istanza('C') } }
}


test('sei blocchi bilanciati indipendenti dai risultati e tre prefissi per ciascuno dei 288 flussi',()=>{
  const calendario=programma(radici)
  assert.equal(new Set(calendario.map(g=>[g.apertura,g.bianco,g.nero].join('/'))).size,1728)
  for(const blocco of Map.groupBy(calendario,g=>g.blocco).values()) {
    assert.equal(blocco.length,288)
    const gruppi=Map.groupBy(blocco,g=>g.bianco+'/'+g.nero)
    assert.equal(gruppi.size,12)
    for(const partite of gruppi.values()) {
      assert.equal(partite.length,24)
      assert.equal(new Set(partite.map(g=>g.famiglia)).size,24)
    }
  }
  const m=conta(['A'.repeat(65),'C'.repeat(65),'AC'.repeat(35)])
  for(const g of calendario) {
    g.replies=[]
    if(g.bianco!=='M' && g.nero!=='M') continue
    const colore=g.bianco==='M'?'bianco':'nero'
    let precedente=null
    for(let n=1;n<=10+g.id%33;n++) {
      const t=estrai(m,g.apertura,colore,n,precedente)
      g.replies.push({engine:'M',tipo:t.tipo,estrazione:t})
      precedente=t.tipo
    }
  }
  const a=flussiM(calendario,m)
  assert.deepEqual(flussiM(calendario.reverse(),m),a)
  assert(a.verificheFraAvversari>=5760)
  calendario.find(g=>g.replies.length).replies[3].estrazione.u48++
  assert.throws(()=>flussiM(calendario,m))
})

test('salvataggio transitorio, trasferimento della pausa, saldi e ripresa M senza duplicati',async()=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto09-banco-'))
  try {
    const area=join(tmp.path,'prima'),out=join(tmp.path,'out'),dir=join(tmp.path,'dopo')
    const x=coda([r])
    const processi=Array.from({length:12},(_,i)=>({A:{pid:2*i+1,avvioUTC:'2025-01-01'},C:{pid:2*i+2,avvioUTC:'2025-01-01'}}))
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
    assert.equal(g.replies[4].creditoDopo,393216)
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
    assert.deepEqual(visti.map(([k])=>k),['A','C','C','C','A','C','C','C','A'])
    assert.equal(ripresa.replies[8].creditoDopo,131072)
    ricostruisci(ripresa,r,ctx,regole)
    ripresa.replies[4].estrazione.u48++
    assert.throws(()=>ricostruisci(ripresa,r,ctx,regole))
    assert.throws(()=>recupero(dir,[r],{...ctx,impronta:digest('altro')},regole,sempre))
  } finally {tmp.remove()}
})

test('due avversari simultanei, riuso di M solo dopo il salvataggio della fonte',async()=>{
  const cache=new Map(), partite=new Map(), {motori,timer,visti}=banco(linea), salvati=[]
  const prove=[r,{...r,id:2,nero:'R34'}].map(rs=>{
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

test('interprete congelato e due motori su storia sintetica, M e R34 prima di ogni turno',{
  skip:process.env.ANDREA_AUTO09_UCI!=='1'
},async t=>{
  const istanza=await avviaInterprete()
  t.after(()=>istanza.close())
  const motori={}, base=hrtime.bigint(), timer=()=>Number(hrtime.bigint()-base)
  for(const k of ['A','C']) {
    motori[k]=await apri(motore(k),timer)
    t.after(()=>motori[k].close())
  }
  const reg={model:leggiModello(motore('A').args[3]),decidi:istanza.decidi,verifica:decidi}
  const rs={...r,nero:'R34'}, g=nuovo(rs,1,ctx)
  await esegui(g,ricostruisci(g,rs,ctx,reg),motori,1,timer,()=>{},()=>g.replies.length===8)
  assert.equal(g.replies.length,8)
  assert.deepEqual(g.replies.filter(q=>q.engine==='M').map(q=>q.tipo),['A','C','A','C'])
  ricostruisci(g,rs,ctx,{...reg,decidi:null})
  assert.equal(indicizza(new Map([[1,g]])).size,8)
})
