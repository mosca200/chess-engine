import assert from 'node:assert/strict'
import { mkdtempDisposableSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'
import { startBoard } from '../banco/partite.mjs'
import { leggi } from '../pilota/archivio.mjs'
import { peso } from '../auto01/comune.mjs'
import { ricostruisci } from '../auto01/partite.mjs'
import { digest } from '../auto01/coda.mjs'
import { coda, processiPerFlusso } from '../auto05/coda.mjs'
import { esegui, limiti, verifica } from '../auto05/partite.mjs'
import { programma, prepara, conFonti, fontiC, torneo } from './partite.mjs'
import { confronto, decisione, costi } from './esito.mjs'
import { orologio } from './tempo.mjs'

const prima = '2026-01-01T00:00:00.000Z', dopo = '2026-01-01T00:00:00.100Z'
const processi = (nomi = processiPerFlusso(piano)) => Array.from({ length: 12 }, (_, i) =>
  Object.fromEntries(nomi.map((v, j) => [v, { pid: 10 * i + j + 1, avvioUTC: prima }])))
const attivo = () => false
const nulla = () => {}
const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto07-piano-'))
after(() => tmp.remove())

const impronta = digest('Piano di prova')
function modelliPer(elenco) {
  return Object.fromEntries([...new Set(elenco.flatMap(r => [r.bianco, r.nero]))].map(v => {
    const exe = join(tmp.path, 'inesistente.exe')
    const rete = join(tmp.path, 'rete-' + v + '.bin')
    const args = ['--weights', peso]
    if (v !== 'C') {
      writeFileSync(rete, v)
      args.push('--net', rete)
    }
    return [v, { exe, args }]
  }))
}

// Nessuna apertura del catalogo, istanza di C o risposta reale.
const base = ['f2f3', 'e7e5']
function inventa() {
  const radici = new Map(), b = startBoard(base)
  for (const a of b.moves({ verbose: true })) {
    if (a.from === 'g2') continue
    b.move(a.lan)
    for (const n of b.moves({ verbose: true })) {
      if (n.from === 'd8') continue
      b.move(n.lan)
      const fen = b.fen()
      if (b.moves().includes('g4')) {
        b.move('g4')
        if (b.moves().includes('Qh4#')) radici.set(fen, [...base, a.lan, n.lan])
        b.undo()
      }
      b.undo()
      if (radici.size === 48) break
    }
    b.undo()
    if (radici.size === 48) break
  }
  assert.equal(radici.size, 48)
  return [...radici].map(([fen, mosse], i) => ({ apertura: i + 1, mosse, fen, famiglia: 'gruppo' + i % 24 }))
}

const basi = inventa()

const piano=programma(basi)
function trasporto(nome, attesi, nodi = 262144) {
  const sent = []
  return {
    sent, invio: () => 1,
    ready: options => sent.push([...options, 'isready'].join('\n')),
    search: q => {
      attesi.push({ ...q, nome })
      sent.push(q.position + '\nisready', q.go, 'isready')
      const move = q.ply % 2 ? 'g2g4' : 'd8h4'
      return { ns: 4, lines: [
        'info depth 1 score cp -31 nodes 32768 time 2 pv ' + move,
        'info depth 2 score cp -33 nodes 131072 time 3 pv ' + move,
        'info string total nodes ' + nodi
          + ' qnodes 0 time 4 tthits 0 ttbytes 125829120 peakbytes 0 mode PVS probes 0 researches 0 evaluations 1 decisions 2 open 0 questions 0 interrupted 0',
        'bestmove ' + move
      ] }
    }
  }
}

function nuova(r, flusso, ctx) {
  return { ...r, flusso, impronta, eseguibili: ctx.eseguibili, pesi: ctx.pesi,
    go: 'go nodes 262144', options: limiti.options, replies: [], tempi: [], inizio: dopo }
}
const motori = (visti, cal = piano, nodi) => Object.fromEntries(
  processiPerFlusso(cal).map(k => [k, trasporto(k, visti, nodi)]))


test('Due tornei sintetici, calendario, riusi verificati tra semi, nessuna duplicazione',async()=>{
  const calendario=piano, precedenti=new Map()
  for(const seme of [1,2]) {
    const out=join(tmp.path,'torneo'+seme)
    mkdirSync(out)
    const modelli=modelliPer(calendario)
    for(const k of ['P','V']) writeFileSync(modelli[k].args.at(-1),k+seme)
    const ctx=prepara(calendario,impronta,modelli,true)
    const x = coda(calendario), partite = new Map(), ricerche = fontiC(precedenti,ctx)
    x.avvia(processi(processiPerFlusso(calendario)), prima)
    let t0 = 10
    while (x.attive.size) {
      for (const [flusso, id] of [...x.attive].reverse()) {
        const r = calendario[id - 1], g = nuova(r, flusso, ctx)
        const ref = ricostruisci(g, r, ctx), m = motori([], calendario)
        let n = 0
        for (const p of Object.values(m)) p.invio = () => t0 + n * 10
        await esegui(g, ref, m, 1, () => t0 + (++n) * 10 + 5, nulla, attivo, ricerche)
        partite.set(id, g)
        x.registra(g, false)
      }
      t0 += 50
    }
    const mappa=conFonti([...partite.values()],precedenti,ctx)
    const archivio=verifica(out,calendario,ctx,x.eventi,mappa,false)
    const sim=leggi(join(out,'simultaneita.json'))
    assert.equal(sim.ricambi,180)
    assert.equal(sim.massimoRicerche,12)
    assert.equal(sim.riusi,seme===1?96:192)
    assert.equal(costi(archivio,sim).motori.C.riusiPrecedenti,seme===1?0:96)
    assert.deepEqual(await torneo({out,calendario,impronta,offline:true,modelli,precedenti}),archivio)
    const r=confronto(archivio,sim,seme,seme===1)
    assert.deepEqual(r.minimo,{percentuale:50,ic:[50,50],includePareggio:true})
    if(seme===1) {
      for(const g of archivio) if(g.avversario==='C') precedenti.set(seme+'/'+g.id,g)
    }
    assert.throws(()=>fontiC(precedenti,{...ctx,pesi:{C:'altri pesi'}}))
    assert.throws(()=>fontiC(precedenti,{...ctx,eseguibili:{C:'altro binario'}}))
  }
})

test('Un risultato al 50% blocca la candidatura, anche con una replica vincente',()=>{
  const sim={anomalie:0,partite:192,massimoPartite:12,massimoRicerche:12,nsDodici:1}
  const vincenti=piano.map(g=>({...g,result:g.bianco==='P'?'1-0':'0-1'}))
  const pari=vincenti.map(g=>g.avversario==='C'?{...g,result:'1/2-1/2'}:g)
  const primo=confronto(pari,sim,1,true), altro=confronto(vincenti,sim,2,false)
  assert.equal(primo.minimo.percentuale,50)
  assert.equal(altro.superaEntrambi,true)
  assert.equal(altro.candidato,false)
  assert.equal(decisione([primo,altro]).candidato,false)
  assert.equal(confronto(vincenti,sim,1,true).candidato,true)
  assert.equal(confronto(vincenti,{...sim,anomalie:1},1,true).candidato,false)
  assert.throws(()=>confronto(vincenti.slice(1),sim,1,true))
})

test('Il minimo è ricalcolato in ciascuna estrazione delle stesse famiglie',()=>{
  const giochi=piano.map(g=>{
    const vince=(g.avversario==='C')===(Number(g.famiglia.slice(6))<12)
    return {...g,result:vince===(g.bianco==='P')?'1-0':'0-1'}
  })
  const r=confronto(giochi,{},1,true)
  assert.equal(r.minimo.percentuale,50)
  assert(r.prove.C.ic[1]>50 && r.prove.V.ic[1]>50)
  assert.equal(r.minimo.ic[1],50)
})

test('Limite di due ore cumulato, esclusione delle pause e nessun riavvio',()=>{
  let t=0
  const avvia=()=>orologio({area:join(tmp.path,'timer'),out:tmp.path,impronta},()=>t,()=>{})
  const a=avvia()
  a.fase('prima')
  t+=15000
  a.chiudi('pausa')
  t+=900000
  const b=avvia()
  b.fase('seconda')
  t+=7154999
  assert(!b.fermo())
  t++
  assert(b.fermo())
  b.chiudi('pausa')
  const s=leggi(join(tmp.path,'tempi.json'))
  assert.equal(s.ms,7170000)
  assert.equal(s.stato,'limite')
  assert.throws(avvia)
})
