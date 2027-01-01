import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Chess } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { costruisci, scegli } from './aperture.mjs'

const inizio = new Chess().fen()
const linea = (fen, famiglia='a') => ({fen, chiave:keys(fen).orbit, famiglia})
function gioca(fen,...mosse) {
  const b = new Chess(fen)
  for (const m of mosse) b.move(m)
  return b.fen()
}
function inverti(fen) {
  const [b,t,d,e] = fen.split(' ')
  assert.equal(e,'-')
  assert(['KQkq','-'].includes(d))
  const s = b.split('/').reverse().join('/').replace(/[a-z]/ig,
    c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase())
  return [s,t==='w'?'b':'w',d,e,'3','20'].join(' ')
}

// Un catalogo artificiale con otto famiglie di studio, tre gruppi di otto
// famiglie finali e nove nomi da lasciare fuori. Nessun archivio sperimentale.
function esempio() {
  const indice = new Map(), studio = new Set(), provenienza = {}, note = new Set()
  function registra(family, ...san) {
    indice.set(san.join(' '), {family, file:'a', line:indice.size+2, name:family, eco:'A00', san})
  }
  for (const [i,m] of ['e4','d4','c4','Nf3','Nc3','b3','g3','f4'].entries()) {
    studio.add('s'+i)
    registra('s'+i,m)
  }
  for (const m of ['a3','h3','g4','a4']) {
    const nomi = []
    for (const [j,r] of ['e5','d5','c5','Nf6','Nc6','b6','g6','f5','a5'].entries()) {
      if (j===8 && m!=='a4') continue
      const nome = m+j
      registra(nome,m,r)
      nomi.unshift(nome)
      if (m!=='a4') note.add(nome)
    }
    if (m!=='a4') provenienza[m] = ['s0','a40',...nomi]
  }
  const passato = {radici:new Set(), tutte:new Set(), studio, escluseFinale:studio,
    provenienza, note:note.union(studio), riepilogo:{}}
  return {indice,passato}
}

test('Tre generazioni e finale, ordine, riserve, orbite e prefissi',()=>{
  const {indice,passato} = esempio()
  const piano = costruisci(indice,passato)
  const {fasi,controlli} = piano
  assert.deepEqual(controlli.impossibilita,[])
  assert.equal(controlli.inedite.length,9)
  assert.equal(controlli.seme,18061)
  assert.equal(controlli.radici.numero,240)
  assert.deepEqual(controlli.famiglieStudio,[...passato.studio].sort())
  const finali = [...passato.note.difference(passato.studio)].sort()
  for (const [m,g] of Object.entries(controlli.gruppi))
    assert.deepEqual(g.usate,finali.filter(f=>f.startsWith(m)))
  const chiavi = new Set(), prefissi = new Set()
  for (const [nome,{radici,riserve}] of Object.entries(fasi)) {
    const famiglie = nome==='finale'?finali:controlli.famiglieStudio
    const n = famiglie.length, giri = nome==='finale'?2:3
    assert.deepEqual([radici.length,riserve.length],[n*giri,n*giri])
    for (let i=0; i<giri; i++)
      assert.deepEqual(radici.slice(i*n,(i+1)*n).map(r=>r.famiglia).sort(),famiglie)
    assert.deepEqual(riserve.map(r=>r.famiglia).sort(),radici.map(r=>r.famiglia).sort())
    for (const r of [...radici,...riserve]) {
      const b = new Chess()
      for (const m of r.mosse) {
        prefissi.add(keys(b.fen()).orbit)
        b.move(m)
      }
      assert.equal(b.fen(),r.fen)
      assert.equal(keys(r.fen).orbit,r.chiave)
      assert(!chiavi.has(r.chiave))
      chiavi.add(r.chiave)
    }
    assert.deepEqual(scegli(piano,nome,new Set()).radici,radici)
  }
  assert.equal(chiavi.intersection(prefissi).size,0)
  assert.deepEqual(costruisci(indice,passato),piano)

  // Coprire una radice storica e una sua simmetria fra i nuovi prefissi.
  passato.tutte.add(fasi.gen1.radici[0].chiave)
  const r = fasi.finale.riserve[0], b = new Chess()
  for (const m of r.mosse.slice(0,-1)) b.move(m)
  const k = keys(inverti(b.fen())).orbit
  passato.tutte.add(k)
  passato.radici.add(k)
  const altro = costruisci(indice,passato)
  assert.deepEqual(altro.controlli.impossibilita,[])
  assert(altro.controlli.scarti.storica>0)
  assert(altro.controlli.scarti['prefisso su radice precedente']>0)
})

test('Trasposizione e cambio colori, prima riserva libera in famiglia e ripresa',()=>{
  const a = linea(gioca(inizio,'Nf3','d5','d4'))
  const b = linea(gioca(inizio,'c4')), c = linea(gioca(inizio,'d4'),'b')
  const riserve = [linea(gioca(inizio,'g3'),'b'), linea(gioca(inizio,'a3')),
    linea(gioca(inizio,'b3')),linea(gioca(inizio,'h3'))]
  const piano = {fasi:{gen2:{radici:[a,b,c],riserve}},controlli:{impossibilita:[]}}
  const viste = new Set([keys(inverti(gioca(inizio,'d4','d5','Nf3'))).orbit,b.chiave,riserve[1].chiave])
  const prima = scegli(piano,'gen2',viste)
  assert.deepEqual(prima.radici,[riserve[2],riserve[3],c])
  assert.deepEqual(prima.sostituzioni.map(r=>r.riserva),[3,4])
  assert.equal(prima.riserveAttraversate,1)
  assert.deepEqual(prima,scegli(structuredClone(piano),'gen2',viste))
  viste.add(riserve[2].chiave)
  const stop = scegli(piano,'gen2',viste)
  assert.deepEqual(stop.radici,[])
  assert.equal(stop.impossibilita.length,1)
  assert.equal(stop.impossibilita[0].motivo,'riserve esaurite')
})

test('Famiglie insufficienti senza ricorso a quelle inedite',()=>{
  const {indice,passato} = esempio()
  indice.delete('a3 e5')
  const piano = costruisci(indice,passato)
  assert.equal(piano.controlli.impossibilita.length,1)
  assert.equal(piano.controlli.impossibilita[0].ammissibili,7)
  const scelta = scegli(piano,'finale',new Set())
  assert.deepEqual(scelta.radici,[])
  assert.deepEqual(scelta.impossibilita,piano.controlli.impossibilita)
  indice.delete('d4')
  const incompleto = costruisci(indice,passato)
  assert.deepEqual(scegli(incompleto,'gen1',new Set()).radici,[])
  assert.equal(incompleto.controlli.impossibilita[0].famiglia,'s1')
})
