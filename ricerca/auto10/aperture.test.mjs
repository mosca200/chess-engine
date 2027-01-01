import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Chess, shuffler } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { somma } from '../auto02/aperture-storico.mjs'
import { costruisci as genera09 } from '../auto09/aperture.mjs'
import { programma } from '../auto09/calendario.mjs'
import { costruisci, rigiocaTorneo } from './aperture.mjs'

const orbita = fen => keys(fen).orbit
function inverti(fen) {
  const [b,t,d,e] = fen.split(' ')
  assert.equal(e,'-')
  assert(['KQkq','-'].includes(d))
  const s = b.split('/').reverse().join('/').replace(/[a-z]/ig,
    c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase())
  return [s,t==='w'?'b':'w',d,e,'3','20'].join(' ')
}

// Catalogo artificiale con tre fonti disgiunte. Ogni elenco include anche
// una famiglia di studio e una inedita prima delle otto famiglie ammissibili.
function esempio() {
  const indice = new Map(), studio = new Set(), provenienza = {}, note = new Set(), inedite = []
  function registra(family, ...san) {
    indice.set(san.join(' '), {family, file:'a', line:indice.size+2, name:family, eco:'A00', san})
  }
  for (const [i,m] of ['e4','d4','c4','Nf3','Nc3','b3','g3','f4'].entries()) {
    studio.add('a'+i)
    registra('a'+i,m)
  }
  for (const m of ['b4','h3','g4','a4']) {
    const nomi = []
    for (const [j,r] of ['e5','d5','c5','Nf6','Nc6','b6','g6','f5','a5'].entries()) {
      if (j===8 && m!=='a4') continue
      const nome = m+j
      registra(nome,m,r)
      nomi.unshift(nome)
      if (m!=='a4') note.add(nome)
      else inedite.push(nome)
    }
    if (m!=='a4') provenienza[m] = ['a0','a40',...nomi]
  }
  const passato = {radici:new Set(), tutte:new Set(), studio, escluseFinale:studio,
    provenienza, note:note.union(studio), riepilogo:{}, inedite}
  return {indice,passato}
}

test('Sei giri per 24 famiglie e sei riserve ciascuna, senza collisioni o selezione sui risultati',()=>{
  const {indice,passato} = esempio()
  const piano = costruisci(indice,passato)
  const {radici,riserve,controlli} = piano
  assert.deepEqual(piano.impossibilita,[])
  assert.deepEqual(controlli.inedite,passato.inedite)
  assert.equal(controlli.seme,20061)
  assert.equal(controlli.radici.numero,288)
  assert.deepEqual([radici.length,riserve.length],[144,144])
  const famiglie = [...passato.note.difference(passato.studio)].sort()
  for (const [m,g] of Object.entries(controlli.gruppi)) {
    assert.deepEqual(g.usate,famiglie.filter(f=>f.startsWith(m)))
    assert.deepEqual(g.escluse.map(r=>r.famiglia),['a0','a40'])
  }
  for (let i=0; i<6; i++)
    assert.deepEqual(radici.slice(i*24,(i+1)*24).map(r=>r.famiglia).sort(),famiglie)
  assert.deepEqual(riserve.map(r=>r.famiglia).sort(),radici.map(r=>r.famiglia).sort())
  const chiavi = new Set(), prefissi = new Set()
  for (const r of [...radici,...riserve]) {
    const b = new Chess()
    for (const m of r.mosse) {
      prefissi.add(orbita(b.fen()))
      b.move(m)
    }
    assert.equal(b.fen(),r.fen)
    assert.equal(orbita(r.fen),r.chiave)
    assert(!chiavi.has(r.chiave))
    chiavi.add(r.chiave)
  }
  assert.deepEqual(controlli.radici,somma(chiavi))
  assert.deepEqual(controlli.prefissi,somma(prefissi))
  assert(chiavi.isDisjointFrom(prefissi))
  assert.deepEqual(costruisci(indice,passato),piano)

  // Una continuazione storica rende inammissibile una titolare. Una radice
  // storica simmetrica a un prefisso rende inammissibile una riserva.
  passato.tutte.add(radici[0].chiave)
  const r = riserve.find(r=>r.famiglia!==radici[0].famiglia), b = new Chess()
  for (const m of r.mosse.slice(0,-1)) b.move(m)
  const k = orbita(inverti(b.fen()))
  passato.tutte.add(k)
  passato.radici.add(k)
  const altro = costruisci(indice,passato)
  assert.deepEqual(altro.impossibilita,[])
  assert(altro.controlli.scarti.storica>0)
  assert(altro.controlli.scarti['prefisso su radice precedente']>0)
  // Una trasposizione può raggiungere la stessa riserva per un altro percorso.
  for (const x of [...altro.radici,...altro.riserve]) {
    assert(!passato.tutte.has(x.chiave))
    const c = new Chess()
    for (const m of x.mosse.slice(0,-1)) {
      c.move(m)
      assert.notEqual(orbita(c.fen()),k)
    }
  }
})

test('Un gruppo incompleto blocca il calendario senza consumare famiglie inedite',()=>{
  const {indice,passato} = esempio()
  indice.delete('b4 e5')
  const piano = costruisci(indice,passato)
  assert.deepEqual(piano.impossibilita,[{fonte:'b4',richieste:8,ammissibili:7}])
  assert.deepEqual([piano.radici,piano.riserve],[[],[]])
  assert.equal(piano.controlli.intersezioni.inedite,0)
})

test('Il seme 20061 permuta le linee in ordine di accettazione e poi i sei giri',()=>{
  const {indice,passato} = esempio()
  for (const mosse of ['h3 e5 a3','h3 e5 b3','h3 e5 g3 a5','h3 e5 a3 Nc6 Nc3','a3 Nc6 h3 e5 Nc3']) {
    indice.set(mosse,{...indice.get('h3 e5'),line:indice.size+2,san:mosse.split(' ')})
  }
  const prima = genera09(indice,passato), dopo = costruisci(indice,passato)
  // Le due ultime fonti trasposte conducono alla stessa orbita.
  assert(dopo.controlli.scarti['radice equivalente']>0)
  const vecchio = shuffler(19061), nuovo = shuffler(20061)
  const gruppi = Map.groupBy(prima.radici, r=>r.famiglia)
  const famiglie = Object.values(prima.controlli.gruppi).flatMap(g=>g.usate)
  // Controllo indipendente della ricostruzione dell'ordine di accettazione
  // per fonti di uguale e diversa lunghezza nella stessa famiglia.
  for (const f of famiglie) {
    const scelte = []
    vecchio([0,1,2,3,4,5]).forEach((j,i)=>{ scelte[j] = gruppi.get(f)[i] })
    gruppi.set(f,nuovo(scelte))
  }
  famiglie.sort()
  const attese = []
  for (let giro=0; giro<6; giro++)
    for (const f of nuovo(famiglie)) attese.push(gruppi.get(f)[giro])
  assert.deepEqual(dopo.radici,attese)
  assert.deepEqual(dopo.riserve,prima.riserve)
})

test('Tutte le partite di AUTO-09, i prefissi e le riserve entrano nelle esclusioni',()=>{
  const {indice,passato} = esempio()
  const piano = genera09(indice,passato), calendario = programma(piano.radici)
  const libro = new Set(), radici = new Set(), continuazioni = new Set()
  for (const r of [...piano.radici,...piano.riserve]) {
    const b = new Chess()
    for (const m of r.mosse) {
      libro.add(orbita(b.fen()))
      b.move(m)
    }
    radici.add(orbita(b.fen()))
  }
  const lotti = new Map()
  for (let i=0; i<calendario.length; i+=32) {
    const righe = calendario.slice(i,i+32).map(r=>{
      const b = new Chess(r.fen), replies = []
      for (let j=0; j<2; j++) {
        const opzioni = b.moves()
        const m = b.move(opzioni[(r.id+j)%opzioni.length])
        replies.push({ply:r.mosse.length+j+1,move:m.lan})
        continuazioni.add(orbita(b.fen()))
      }
      return {...r,replies,final:b.fen(),result:'1-0'}
    })
    lotti.set('uci/'+String(i+1).padStart(4,'0')+'.jsonl.gz',righe)
  }
  assert.equal(lotti.size,54)
  function leggi(nome) {
    if (nome==='controlli.json') return JSON.stringify(piano.controlli)
    if (nome==='calendario.json') return JSON.stringify(calendario)
    return lotti.get(nome).map(r=>JSON.stringify(r)).join('\n')
  }
  const storico = structuredClone(passato)
  const fase = rigiocaTorneo(piano,leggi,storico)
  assert.deepEqual([fase.partite,fase.semimosse],[1728,3456])
  assert.deepEqual(fase.continuazioni,somma(continuazioni))
  assert.deepEqual(storico.tutte,libro.union(radici).union(continuazioni))
  assert.deepEqual(storico.radici,radici)
  const ora = costruisci(indice,storico)
  assert.deepEqual(ora.impossibilita,[])
  assert(ora.controlli.scarti.storica>=288)
  for (const r of [...ora.radici,...ora.riserve]) {
    assert(!storico.tutte.has(r.chiave))
    const b = new Chess()
    for (const m of r.mosse.slice(0,-1)) {
      b.move(m)
      assert(!radici.has(orbita(b.fen())))
    }
  }

  for (const righe of lotti.values()) for (const r of righe) r.result = '0-1'
  assert.deepEqual(rigiocaTorneo(piano,leggi,structuredClone(passato)),fase)
  const prima = lotti.get('uci/0001.jsonl.gz')[0]
  const fine = prima.final
  prima.final = prima.fen
  assert.throws(()=>rigiocaTorneo(piano,leggi,structuredClone(passato)))
  prima.final = fine
  piano.riserve[0].chiave = piano.radici[0].chiave
  assert.throws(()=>rigiocaTorneo(piano,leggi,structuredClone(passato)))
})
