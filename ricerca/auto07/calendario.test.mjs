import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Chess } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { costruisci, evitaVerifica, scegli } from './calendario.mjs'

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

test('Filtro a due tratti, simmetria dei colori, arrocco e soglia esatta',()=>{
  const filtro = evitaVerifica([{id:1,fen:inizio}])
  assert(filtro.collisione(linea(inverti(gioca(inizio,'e4')))))
  assert(filtro.collisione(linea(gioca(inizio,'e4','e5'))))
  assert(!filtro.collisione(linea(gioca(inizio,'e4','e5','Nf3'))))
  assert.deepEqual(filtro.controlli.incroci.map(z=>z.mosse), [['e2e4'],['e2e4','e7e5']])
  const castello = 'r3k2r/7p/8/8/8/8/P7/R3K2R w KQkq - 0 1'
  const dopo = gioca(castello,'O-O','O-O-O')
  assert(evitaVerifica([{id:2,fen:castello}]).collisione(linea(inverti(dopo))))
})

test('Un figlio anche unanime impone la prima riserva libera solo al primo seme',()=>{
  const radici = [linea(inverti(gioca(inizio,'e4')))]
  const riserve = [linea(gioca(inizio,'Nf3')),linea(gioca(inizio,'c4'))]
  const controlli = {verifica:[{id:1,fen:inizio}], impossibilita:[]}
  const piano = {radici,riserve,controlli}
  const r = [{id:1,mosse:{C:'e2e4',P:'e2e4',V:'e2e4'},figli:{}}]
  const scelta = scegli(piano,r)
  assert.deepEqual(scelta.radici,[riserve[0]])
  assert.equal(scelta.sostituzioni.length,1)
  assert.equal(scegli(piano,r,scelta.radici).sostituzioni.length,0)
  assert.equal(scegli(piano,r,radici).impossibilita.length,1)
  assert.equal(scegli({...piano,riserve:[]},r).radici.length,0)
})

test('I seguiti profondi e le posizioni scambiate rimangono esclusi',()=>{
  const fen = gioca(inizio,'e4'), seguito = gioca(fen,'e5')
  const figli = {e2e4:{fen,risposta:'e7e5',seguito},d2d4:{fen:gioca(inizio,'d4')}}
  const righe = [{id:1,mosse:{C:'e2e4',P:'d2d4',V:'d2d4'},figli}]
  const piano = {radici:[linea(inverti(seguito))], riserve:[linea(gioca(inizio,'d4'))],
    controlli:{verifica:[{id:1,fen:inizio}],impossibilita:[]}}
  const esito = scegli(piano,righe)
  assert.equal(esito.impossibilita.length,1)
  assert.equal(esito.riserveAttraversate,1)
  figli.e2e4.risposta = 'c7c5'
  assert.throws(()=>scegli(piano,righe))
})

test('Famiglie in ordine ASCII, esclusioni, due giri e riserve distinte per famiglia',()=>{
  const nomi = [...'abcdefghi']
  const righe = ['e4','d4','c4','Nf3','Nc3','b3','g3','f4','a3'].map((m,i)=>
    [m,{family:nomi[i],file:'a',line:i+2,name:m,eco:'A00',san:[m]}])
  const dati = {radici:new Set(),tutte:new Set(),sviluppo:new Set(),famiglie:new Set(['d']),
    provenienza:{esempio:nomi.toReversed()},riepilogo:{}}
  const indice = new Map(righe)
  const {radici,riserve,controlli} = costruisci(indice,dati,[])
  const attese = [...'abcefghi']
  assert.deepEqual(controlli.gruppi.esempio.usate,attese)
  assert.deepEqual(controlli.impossibilita,[])
  for (const a of [radici.slice(0,8),radici.slice(8)]) assert.deepEqual(a.map(r=>r.famiglia).sort(),attese)
  assert.equal(riserve.length,16)
  assert.equal(new Set([...radici,...riserve].map(r=>r.chiave)).size,32)
  dati.famiglie.add('e')
  dati.tutte.add(radici[0].chiave)
  const incompleto = costruisci(indice,dati,[])
  assert.equal(incompleto.controlli.impossibilita.length,1)
  assert(![...incompleto.radici,...incompleto.riserve].some(r=>dati.tutte.has(r.chiave)))
})
