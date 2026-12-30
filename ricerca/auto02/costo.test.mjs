import assert from 'node:assert/strict'
import { mkdtempDisposableSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { position, startBoard } from '../banco/partite.mjs'
import { invariato, json, salva, sha } from '../pilota/archivio.mjs'
import { eseguibili, pesi } from '../sel/processi.mjs'
import { go, opzioni } from '../auto01/comune.mjs'
import { valuta } from './ricerca.mjs'
import { misura, ordine, rileggiCosto, risposteCosto, seleziona, sintesiCosto } from './costo.mjs'

// Risposte simulate, senza motori, in posizioni dopo due semimosse arbitrarie.
function inventa() {
  const b = startBoard(), righe = []
  for (const a of b.moves({ verbose: true })) {
    b.move(a.lan)
    for (const n of b.moves({ verbose: true })) {
      righe.push({ id: righe.length + 1, famiglia: 'f' + righe.length % 16, fen: n.after, storia: [a.lan, n.lan] })
      if (righe.length === 192) return righe
    }
    b.undo()
  }
}
const righe = inventa(), prove = seleziona(righe), model = { soglia: 0 }
const nomi = ['C', 'attivo', 'ignora']
const saluto = '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00'
const mosse = new Map(prove.map(r => [r.id, startBoard(r.storia).moves({ verbose: true })[0].lan]))
const traccia = { d: 0, n: 0, rami: [], proposte: [], consiglio: 0, a: 0, usata: 0 }

function sessione(da, a) {
  const processi = Object.fromEntries(nomi.map((v, i) => [v, { pid: i + 1, pesi, saluto,
    binario: i ? sha('simulato') : eseguibili.C }]))
  const risposte = []
  function aggiungi({ id, storia }, tipo) {
    const move = id ? mosse.get(id) : 'e2e4'
    const daNs = 10000 * risposte.length, ns = !id ? 9000 : tipo === 'attivo' ? 110 : 100
    const lines = [
      'info depth 1 score cp 5 nodes 100 time ' + ns + ' pv ' + move,
      'info string total nodes 262144 qnodes 0 time 5 tthits 0 ttbytes 125829120 peakbytes 1 mode PVS probes 0 researches 0 evaluations 1 decisions 1 open 0 questions 0 interrupted 1',
      'bestmove ' + move
    ]
    if (tipo !== 'C') lines.splice(1, 0, 'info string auto02 ' + JSON.stringify(traccia))
    risposte.push({ id, tipo, daNs, aNs: daNs + ns + 20,
      raw: { ns, lines, position: position(storia), go: 'go nodes 262144', timeoutMs: 120000 } })
  }
  for (const v of nomi) aggiungi({ id: 0, storia: [] }, v)
  for (let n = da; n < a; ++n) {
    const p = prove[Math.floor(n / 3)]
    aggiungi(p, p.ordine[n % 3])
  }
  return { processi, inizio: new Date(da).toISOString(), fine: new Date(a).toISOString(), risposte }
}

test('120 storie a quote bilanciate, stesse scelte anche riordinando le righe o aggiungendo risultati', () => {
  assert.deepEqual(seleziona([...righe].reverse().map(r => ({ ...r, esito: 'patta' }))), prove)
  assert.equal(prove.length, 120)
  for (let n = 8; n <= 16; ++n) {
    const dati = seleziona(righe.map(r => ({ ...r, famiglia: 'f' + r.id % n })))
    const quote = Map.groupBy(dati, r => r.famiglia)
    assert.equal(quote.size, n)
    for (const q of quote.values()) assert(q.length >= Math.floor(120 / n) && q.length <= Math.ceil(120 / n))
  }
  assert.throws(() => seleziona([...righe, righe[0]]))
})

test('sei ordini equifrequenti, 40 presenze in ogni posto e nessuna ripetizione contigua', () => {
  const ordini = Array.from({ length: 120 }, (_, i) => ordine(i + 1))
  assert.equal(new Set(ordini.map(r => r.join('/'))).size, 6)
  for (const r of ordini) assert.deepEqual([...r].sort(), nomi)
  for (const [k, v] of nomi.entries()) for (const altro of nomi) {
    assert.equal(ordini.filter(r => r[k] === altro).length, 40)
    if (v !== altro) assert.equal(ordini.filter(r => r.indexOf(v) === r.indexOf(altro) + 1).length, 40)
  }
  const seq = ordini.flat()
  assert(!seq.some((v, i) => seq[i + 1] === v))
})

test('ripresa durante riscaldamento e a metà terna, ricalcolo offline e confronto esatto al 10%', async t => {
  const prima = sessione(0, 0), a = sessione(0, 7), b = sessione(7, 360)
  prima.risposte.length = 1
  const parziale = rileggiCosto([prima, a], prove, valuta, model)
  assert.equal(parziale.turni.length, 7)
  assert.throws(() => sintesiCosto(parziale))
  const sessioni = [prima, a, b]
  const intero = rileggiCosto(sessioni, prove, valuta, model), costo = sintesiCosto(intero)
  assert.equal(costo.riscaldamentiEsclusi, 7)
  assert.deepEqual(costo.ns, { C: 12000, attivo: 13200, ignora: 12000 })
  assert(costo.entroSoglia)
  assert.equal(costo.rapporto, 1.1)
  assert.equal(costo.attivo.nodi, 31457280)
  intero.turni.find(r => r.tipo === 'attivo').ns++
  assert(!sintesiCosto(intero).entroSoglia)
  const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto02-costo-'))
  t.after(() => tmp.remove())
  const out = tmp.path, impronta = sha('test')
  const campione = json({ seme: 12002, impronta, go, opzioni, prove })
  invariato(join(out, 'costo', 'campione.json'), campione)
  invariato(join(out, 'modello.txt'), 'simulato')
  salva(join(out, 'costo', 'registro.gz'), { campione: sha(campione), modello: sha('simulato'), sessioni })
  invariato(join(out, 'costo.json'), json(costo))
  assert.deepEqual(await misura({ righe, out, impronta, model, offline: true }), costo)
  const risposte = risposteCosto(out)
  assert.equal(risposte.size, 120)
  assert.deepEqual(risposte.get(prove[0].id).C, a.risposte[3].raw)
  assert.deepEqual(risposte.get(prove[1].id).attivo, a.risposte[6].raw)
})

test('rifiuto di lacune, sovrapposizioni, budget errato e deviazioni di ignora da C', () => {
  const a = sessione(0, 7)
  for (const b of [sessione(6, 8), sessione(8, 10)]) assert.throws(() => rileggiCosto([a, b], prove, valuta, model))
  for (const modifica of [
    r => r.daNs = 1, r => r.aNs = r.daNs + 5, r => r.id++, r => r.tipo = 'attivo',
    r => r.raw.go = 'go nodes 100', r => r.raw.position += ' e2e4', r => r.raw.timeoutMs++,
    r => r.raw.lines[0] = r.raw.lines[0].replace('cp 5', 'cp 6')
  ]) {
    const s = sessione(0, 3)
    modifica(s.risposte[5])
    assert.throws(() => rileggiCosto([s], prove, valuta, model))
  }
  const b = sessione(7, 9)
  b.inizio = a.inizio
  assert.throws(() => rileggiCosto([a, b], prove, valuta, model))
})
