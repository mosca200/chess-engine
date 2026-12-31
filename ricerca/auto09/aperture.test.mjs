import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Chess } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { somma } from '../auto02/aperture-storico.mjs'
import { scegli } from '../auto08/aperture.mjs'
import { costruisci, rigiocaFase } from './aperture.mjs'

const orbita = fen => keys(fen).orbit
function inverti(fen) {
  const [b,t,d,e] = fen.split(' ')
  assert.equal(e,'-')
  assert(['KQkq','-'].includes(d))
  const s = b.split('/').reverse().join('/').replace(/[a-z]/ig,
    c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase())
  return [s,t==='w'?'b':'w',d,e,'3','20'].join(' ')
}

function linea(...san) {
  const b = new Chess(), mosse = san.map(s=>b.move(s).lan)
  return {famiglia:'f', mosse, fen:b.fen(), chiave:orbita(b.fen())}
}

// Archivio sintetico con una radice già attraversata e una riserva libera.
// L'esito fittizio non interviene nella ricostruzione delle orbite.
test('Calendario attivo, trasposizione, simmetria e continuazioni fino alla FEN finale',()=>{
  const iniziale = linea('Nf3','d5','d4'), riserva = linea('c4','e5','Nc3')
  const chiave = orbita(inverti(linea('d4','d5','Nf3').fen))
  assert.equal(chiave,iniziale.chiave)
  const viste = new Set([chiave])
  const piano = {fasi:{gen2:{radici:[iniziale],riserve:[riserva]}},controlli:{impossibilita:[]}}
  const attivo = scegli(piano,'gen2',viste)
  const calendario = [{...riserva,id:1,fase:'gen2',apertura:1}]
  const dopo = linea('c4','e5','Nc3','Nf6'), fine = linea('c4','e5','Nc3','Nf6','g3')
  const partita = {...calendario[0],replies:[{ply:4,move:'g8f6'},{ply:5,move:'g2g3'}],final:fine.fen}
  function leggi(nome) {
    return JSON.stringify({'gen2/aperture.json':attivo, 'gen2/calendario.json':calendario,
      'gen2/uci/0001.jsonl.gz':partita}[nome])
  }
  const fase = rigiocaFase(piano,'gen2',leggi,viste)
  assert.deepEqual(viste,new Set([chiave,riserva.chiave,dopo.chiave,fine.chiave]))
  assert.deepEqual(fase.continuazioni,somma(new Set([dopo.chiave,fine.chiave])))
  assert.equal(fase.sostituzioni,1)
  assert.equal(fase.semimosse,2)
  partita.result = '0-1'
  assert.deepEqual(rigiocaFase(piano,'gen2',leggi,new Set([chiave])),fase)
  partita.final = dopo.fen
  assert.throws(()=>rigiocaFase(piano,'gen2',leggi,new Set([chiave])))
})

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
  assert.equal(controlli.seme,19061)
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
