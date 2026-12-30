// Ricalcolo dai soli due archivi di consegna. Non invoca né l'estrattore
// né il verificatore né il giudice. La legalità è oggetto di controllo.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const totale = 262144, quota = 16384, note = [39, 127, 239, 312, 338]
const modi = ['F', 'P']
const chiave = (id, ply, modo) => [id, ply, modo].join('/')
const intero = n => Number.isSafeInteger(n) && n >= 0
function* dati(nome) {
  const file = new URL('../runs/IA-01/' + nome + '.jsonl.gz', import.meta.url)
  const righe = gunzipSync(readFileSync(file)).toString('utf8').trimEnd().split('\n')
  for (const riga of righe) yield JSON.parse(riga)
}

// Conta i rami effettivamente conservati. La posizione dopo A precede
// la radice dell'albero, che contiene la prima mossa dell'attaccante.
const prove = new Map()
for (const { id, ply, modo, prova, controllo: c } of dati('prove')) {
  const k = chiave(id, ply, modo)
  assert(modi.includes(modo) && !prove.has(k), k)
  let difese = 0, foglie = 0, profondita = 0, nodi = 1
  function visita(p, livello) {
    assert(livello <= 3 && Array.isArray(p.d))
    nodi++
    profondita = Math.max(profondita, livello)
    if (!p.d.length) foglie++
    assert.equal(new Set(p.d.map(d => d.m)).size, p.d.length)
    for (const d of p.d) {
      difese++
      nodi++
      visita(d.p, livello + 1)
    }
  }
  visita(prova, 1)
  assert.deepEqual([nodi, profondita, difese, foglie], [c.nodi, c.profondita, c.difese, c.foglie], k)
  assert.equal(c.linea.length, profondita * 2)
  assert.equal(c.san.length, c.linea.length)
  assert.equal(c.linea[1], prova.m)
  assert(intero(c.tranquille) && (modo === 'P' || c.tranquille === 0))
  prove.set(k, c)
}

const giudizi = new Map()
let costoGiudice = 0
function giudizio(r) {
  const g = r.giudizio
  const serve = (r.F.allarme || r.P.allarme) && r.finale?.move === r.A && r.finale?.kind === 'cp'
  if (!serve) return assert.equal(g, null)
  assert(g && g.a === r.A && g.ply === r.ply)
  const k = [g.id, g.ply].join('/')
  // La storia integrale è nei registri del pilota. Nel riscontro di un
  // riuso controlliamo riferimento, FEN, A e identità del giudizio.
  if (g.id !== r.id) return assert.deepEqual(giudizi.get(k), { fen: r.fen, g })
  assert(!giudizi.has(k))
  assert(intero(g.nodi) && g.nodi <= 2000000 && intero(g.nodiForzanti) && g.nodiForzanti <= g.nodi)
  costoGiudice += g.nodi
  assert(costoGiudice === g.totale && costoGiudice <= 100000000)
  assert(['difesa', 'tutte perdono entro tre', 'ignoto'].includes(g.esito))
  assert(['matto', 'escluso', 'ignoto'].includes(g.forzanti))
  if (g.esito === 'difesa') assert(g.difesa && g.difesa !== r.A)
  else assert.equal(g.difesa, null)
  giudizi.set(k, { fen: r.fen, g })
}

function contatori() {
  return { allarmi: 0, abbandonaA: 0, mantieneMatto: 0, mantieneCp: 0,
    nodi: 0, cambi: 0, livelliPersi: 0, decisioniConLivelliPersi: 0, limiti: 0,
    decisioniConDifesa: 0, confermate: new Set() }
}
const conteggi = { F: contatori(), P: contatori() }
const necessarie = new Set()
function conta(r, modo) {
  const t = r[modo], c = conteggi[modo]
  const k = chiave(r.id, r.ply, modo)
  assert(intero(t.nodi) && t.nodi <= quota && intero(t.ordinamento) && t.ordinamento <= t.nodi, k)
  assert.equal(t.nodi === 0, r.astensione !== null, k)
  if (t.limite) {
    assert(!t.allarme && t.nodi === quota)
    c.limiti++
  }
  c.nodi += t.nodi
  const residuo = totale - t.nodi
  const mantenuti = r.livelli.filter(l => l.nodes <= residuo)
  const livello = mantenuti.at(-1) ?? null
  const persi = r.livelli.length - mantenuti.length
  const cambio = livello?.move !== r.finale?.move
  assert.equal(t.residuo, residuo, k)
  assert.deepEqual(t.livello, livello, k)
  assert.equal(t.persi, persi, k)
  assert.equal(t.cambio, cambio, k)
  c.livelliPersi += persi
  if (persi) c.decisioniConLivelliPersi++
  if (cambio) c.cambi++

  assert.equal(t.allarme, prove.has(k), k)
  if (!t.allarme) return
  const prova = prove.get(k)
  assert(r.astensione === null && prova.linea[0] === r.A && prova.nodi <= t.nodi, k)
  prove.delete(k)
  c.allarmi++
  if (r.A !== r.finale.move) c.abbandonaA++
  else if (r.finale.kind === 'mate') c.mantieneMatto++
  else {
    assert.equal(r.finale.kind, 'cp')
    c.mantieneCp++
    if (r.giudizio.esito === 'difesa') {
      c.confermate.add(r.id)
      c.decisioniConDifesa++
      if (r.giudizio.forzanti === 'escluso') {
        assert(modo === 'P' && prova.tranquille > 0, k)
        necessarie.add(r.id)
      }
    }
  }
}

let id = 0, ply = 0, decisioni = 0
const astensioni = {}
for (const r of dati('decisioni')) {
  if (r.id !== id) {
    assert.equal(r.id, id + 1)
    id = r.id
    assert(intero(r.ply) && r.ply > 0)
  } else assert.equal(r.ply, ply + 1)
  ply = r.ply
  assert.equal(r.colore, ply % 2 ? 'w' : 'b')
  decisioni++
  assert.deepEqual(r.finale, r.livelli.at(-1) ?? null)
  const l = r.livelli.find(v => v.nodes >= 32768) ?? null
  assert.deepEqual(r.prefisso, l)
  assert.equal(r.A, l?.move ?? null)
  const motivo = !l ? 'livello assente' : l.nodes > totale - quota ? 'budget insufficiente'
    : r.legali < 2 ? 'mossa unica' : l.kind === 'mate' ? 'matto già segnalato' : null
  assert.equal(r.astensione, motivo)
  if (motivo) astensioni[motivo] = (astensioni[motivo] ?? 0) + 1
  giudizio(r)
  for (const modo of modi) conta(r, modo)
}
assert.equal(prove.size, 0, 'Prove senza allarme')
assert.equal(id, 480)
assert.equal(decisioni, 55160)

for (const c of Object.values(conteggi)) {
  c.confermate = [...c.confermate]
  c.partiteConfermate = c.confermate.length
  c.nodiMedi = c.nodi / decisioni
  c.percentuale = 100 * c.nodi / (totale * decisioni)
}
const { F, P } = conteggi
const guadagni = P.confermate.filter(i => !F.confermate.includes(i))
const perdite = F.confermate.filter(i => !P.confermate.includes(i))
const richiedonoTranquilla = guadagni.filter(i => necessarie.has(i))
const oltreRegressioni = guadagni.filter(i => !note.includes(i))
const entroCosto = P.nodi * 100 <= 3 * totale * decisioni
const meritaSeguito = guadagni.length > perdite.length && richiedonoTranquilla.length > 0 && entroCosto
console.log(JSON.stringify({ decisioni, astensioni, F, P, giudizi: giudizi.size, costoGiudice,
  guadagni, perdite, richiedonoTranquilla, oltreRegressioni, entroCosto, meritaSeguito }, null, 2))
