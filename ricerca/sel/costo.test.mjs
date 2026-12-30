import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { gameFromStart, position } from '../banco/partite.mjs'
import { limiti } from '../pilota/partite.mjs'
import { sha } from '../pilota/archivio.mjs'
import { Chess } from '../qualita/base.mjs'
import { confronto, controlla, estrai, verificaTurno } from './costo.mjs'
import { eseguibili, pesi } from './processi.mjs'

const file = readFileSync(new URL('../runs/P03-01-SEL/campione.json', import.meta.url))
const righe = JSON.parse(file)

test('prime dieci per famiglia, sesto esempio, alternanza e storia iniziale', () => {
  const { games } = JSON.parse(gunzipSync(readFileSync(new URL('../runs/P03-01/campione-1.json.gz', import.meta.url))))
  const viste = new Map()
  assert.deepEqual(estrai(), righe)
  let i = 0
  for (const g of games) {
    if (viste.get(g.family) === 10) continue
    viste.set(g.family, (viste.get(g.family) ?? 0) + 1)
    const r = righe[i]
    assert.equal(r.indice, ++i)
    assert.equal(r.id, g.id)
    assert.equal(r.famiglia, g.family)
    assert.equal(r.esempio, 6)
    assert.equal(r.ply, g.rows[5].ply)
    assert.equal(r.fen, g.rows[5].fen)
    assert.equal(r.ordine, i % 2 ? 'SCCS' : 'CSSC')
    assert.deepEqual(r.mosse, g.moves.slice(0, r.ply))
  }
  assert.equal(i, 100)
  assert.equal(viste.size, 10)
})

test('la soglia esatta passa, un nanosecondo in più ferma la selezione', () => {
  assert(confronto(10000000000, 11000000000).passa)
  assert(!confronto(10000000000, 11000000001).passa)
  assert(confronto(10000000000, 9900000000).costo < 0)
  assert.throws(() => confronto(0, 5))
})

// Tracce interamente artificiali, nessun processo UCI e nessuna ricerca.
function risposta(indice, versione, mosse, mossa, daNs, ns) {
  return { indice, versione, daNs, aNs: daNs + ns + 2, ns,
    sent: [[...limiti.options, 'isready'].join('\n'), position(mosse) + '\nisready', 'go nodes 262144', 'isready'],
    lines: ['info string total nodes 262144 qnodes 0 time 1 tthits 0 ttbytes 125829120 peakbytes 1 mode PVS probes 0 researches 0 evaluations 1 decisions 0 open 0 questions 0 interrupted 0',
      'bestmove ' + mossa] }
}

test('controlli di comandi, barriere, intervalli, esito di ricerca e ordine', () => {
  const p = { versione: 'S', indice: 0, partita: gameFromStart([]), position: 'position startpos' }
  const r = risposta(0, 'S', [], 'e2e4', 100, 10)
  assert.equal(verificaTurno(r, p, { aNs: 100 }).nodes, 262144)
  assert.throws(() => verificaTurno(r, p, { aNs: 101 }))
  assert.throws(() => verificaTurno({ ...r, ns: 13 }, p))
  for (const variante of [{ versione: 'C' }, { indice: 1 }, { ns: 0 },
    { lines: [r.lines[0].replace('262144', '262143'), 'bestmove e2e4'] },
    { lines: [r.lines[0], 'bestmove e2e5'] },
    { lines: ['info string limite di sicurezza raggiunto', ...r.lines] }])
    assert.throws(() => verificaTurno({ ...r, ...variante }, p))
  for (const [i, cmd] of [[0, 'ucinewgame'], [1, 'position startpos moves e2e4\nisready'],
    [2, 'go nodes 262144 depth 7'], [2, 'go nodes 65536'], [3, '']])
    assert.throws(() => verificaTurno({ ...r, sent: r.sent.with(i, cmd) }, p))
})

test('400 risposte sintetiche e quattro escluse, rapporto delle somme e profondità zero', () => {
  const identita = {}
  for (const v of ['S', 'C']) {
    identita[v] = { versione: v, pid: v === 'S' ? 1 : 2, avvioUTC: '2026-01-01T00:00:00Z',
      file: v + '.exe', sha256: eseguibili[v], pesi: v === 'S' ? null : pesi,
      argomenti: v === 'S' ? [] : ['--weights', 'ricerca/runs/P03-01/C.pesi'], uci: 'Ricerca 0.1',
      saluto: '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00', percorsoVerificato: true }
  }
  const risposte = []
  let t = 0
  for (const r of [{ indice: 0, mosse: [], ordine: 'SCCS' }, ...righe]) {
    const mossa = new Chess(r.fen).moves({ verbose: true })[0].lan
    for (const v of r.ordine) {
      const ns = !r.indice ? 10000 : v === 'C' ? 110 : r.indice % 2 ? 80 : 120
      const x = risposta(r.indice, v, r.mosse, mossa, t, ns)
      t = x.aNs
      risposte.push(x)
    }
  }
  const d = controlla({ risposte, identita, campione: sha(file),
    inizio: '2026-01-01T00:00:00Z', fine: '2026-01-01T00:01:00Z' })
  assert.equal(d.riscaldamento.length, 4)
  assert.equal(d.S.ns, 20000)
  assert.equal(d.C.ns, 22000)
  assert.equal(d.C.nodi, 200 * 262144)
  assert.deepEqual(d.S.profondita, [0, 0, 0])
  assert.equal(d.passa, true)
})
