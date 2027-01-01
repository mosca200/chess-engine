import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gameFromStart, opzioni } from './comune.mjs'
import { ordine, rileggiCosto, sintesiCosto } from './costo.mjs'

// Dati costruiti localmente. Nessuna apertura storica, esecuzione o misura reale.
const nomi = ['C', 'G1', 'G2', 'R']
const lines = [
  'info depth 1 score cp 5 nodes 100 time 1 pv e2e4',
  'info string total nodes 262144 qnodes 0 time 5 tthits 0 ttbytes 125829120 peakbytes 1 mode PVS probes 0 researches 0 evaluations 1 decisions 1 open 0 questions 0 interrupted 1',
  'bestmove e2e4'
]
const prove = Array(101).fill({ game: gameFromStart([]), riferimento: lines })
function sessione(da, a) {
  const risposte = []
  function aggiungi(indice, versione) {
    const daNs = 10000 * risposte.length, ns = !indice ? 9000 : versione === 'G2' ? 110 : 100
    risposte.push({ indice, versione, daNs, aNs: daNs + ns + 20, ns, lines,
      position: 'position startpos', go: 'go nodes 262144', timeoutMs: 120000,
      comandi: [[...opzioni, 'isready'].join('\n'), 'position startpos\nisready', 'go nodes 262144', 'isready'] })
  }
  for (const v of nomi) aggiungi(0, v)
  for (let n = da; n < a; ++n) {
    const i = 1 + Math.floor(n / 4)
    aggiungi(i, ordine(i)[n % 4])
  }
  return { pid: { C: 1, G1: 2, G2: 3, R: 4 }, inizio: new Date(da).toISOString(),
    fine: new Date(a).toISOString(), risposte }
}

test('ciascuna versione compare 25 volte in ogni posto e dopo ciascuna altra versione', () => {
  const righe = Array.from({ length: 100 }, (_, i) => ordine(i + 1))
  for (const r of righe) assert.deepEqual(r.toSorted(), nomi)
  for (const [k, v] of nomi.entries()) for (const altro of nomi) {
    assert.equal(righe.filter(r => r[k] === altro).length, 25)
    if (v !== altro) assert.equal(righe.filter(r => r.indexOf(v) === r.indexOf(altro) + 1).length, 25)
  }
})

test('ripresa anche a metà storia, riscaldamenti esclusi, uguaglianza e un ns oltre il limite', () => {
  const a = sessione(0, 7), b = sessione(7, 400)
  const parziale = rileggiCosto([a], prove)
  assert.equal(parziale.turni.length, 7)
  assert.throws(() => sintesiCosto(parziale))
  const intero = rileggiCosto([a, b], prove), totale = sintesiCosto(intero)
  assert.equal(totale.riscaldamento.length, 8)
  assert.deepEqual(totale.ns, { C: 10000, G1: 10000, G2: 11000, R: 10000 })
  assert(totale.entroSogliaG2)
  assert.equal(totale.G2.nodi, 26214400)
  intero.turni.find(r => r.versione === 'G2').ns++
  assert(!sintesiCosto(intero).entroSogliaG2)
})

test('rifiuto di lacune, sovrapposizioni, parametri alterati e deviazioni dalla traccia di C', () => {
  const a = sessione(0, 7)
  for (const b of [sessione(6, 8), sessione(8, 10)]) assert.throws(() => rileggiCosto([a, b], prove))
  for (const modifica of [
    r => r.daNs = 1, r => r.aNs = r.daNs + 5, r => r.indice++, r => r.versione = 'G2',
    r => r.comandi.pop(), r => r.comandi[2] += ' depth 1', r => r.go = 'go nodes 100',
    r => r.position += ' moves e2e4', r => r.timeoutMs++, r => r.lines = [lines[0].replace('cp 5', 'cp 6'), ...lines.slice(1)]
  ]) {
    const s = sessione(0, 1)
    modifica(s.risposte[4])
    assert.throws(() => rileggiCosto([s], prove))
  }
  const b = sessione(7, 9)
  b.inizio = a.inizio
  assert.throws(() => rileggiCosto([a, b], prove))
})
