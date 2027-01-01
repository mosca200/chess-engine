// Controllo supplementare di integrità. Nessuna chiamata al motore o al
// programma di apprendimento. Usare Node 24.19.0 per riprodurre i gzip locali.
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const leggi = nome => readFileSync(new URL(nome, import.meta.url))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const json = nome => JSON.parse(leggi(nome + '.json'))
const sessione = json('sessione'), controlli = json('controlli'), sfida = json('sfida')
assert.equal(sessione.impronta, sha(leggi('piano.json')))
assert.equal(sessione.commit, '7f0a59d4d07a82ab4b0f72fd729bbea778c87ed3')
assert.deepEqual(sessione.attivi, {})
assert.deepEqual(sessione.incidenti, [])
assert.equal(Object.keys(sessione.registri).length, 1000)
const files = readdirSync(new URL('uci/', import.meta.url)).sort()
assert.equal(files.length, 25)
const esiti = [], punti = new Map(), colori = [[0, 0, 0], [0, 0, 0]]
const turni = {}, nodi = {}, anticipi = [], oltre = [0, 0, 0]
const pesi = ['S', 'C'].map(v => sha(leggi(v + '.pesi')))
for (const nome of files) {
  const righe = gunzipSync(leggi('uci/' + nome)).toString().trimEnd().split('\n')
  assert.equal(righe.length, 40)
  for (const riga of righe) {
    const g = JSON.parse(riga)
    const { id, fase, result, replies } = g
    const copia = gzipSync(sha(riga) + '\n' + riga, { level: 4 })
    assert.equal(sha(copia), sessione.registri[id])
    assert.equal(copia.length, sessione.byteID[id])
    assert.equal(id, esiti.length + 1)
    assert.equal(fase, id < 481 ? 1 : id < 601 ? 2 : 3)
    assert.equal(g.impronta, sessione.impronta)
    assert.equal(g.pesi, pesi[Number(fase === 3)])
    if (replies.length + g.mosse.length > 200) oltre[fase - 1]++
    let ply = g.mosse.length
    for (const r of replies) {
      assert.equal(r.go, 'go nodes 262144')
      assert.equal(r.engine, ply % 2 === 0 ? g.bianco : g.nero)
      assert.equal(r.ply, ++ply)
      assert.equal(r.lines.at(-1), 'bestmove ' + r.move)
      const n = Number(r.lines.at(-2).match(/^info string total nodes (\d+) /)[1])
      const key = fase + '-' + r.engine
      nodi[key] = (nodi[key] ?? 0) + n
      turni[key] = (turni[key] ?? 0) + 1
      assert(n > 0 && n <= 262144)
      if (n < 262144) {
        assert.match(r.lines.at(-2), / decisions 128 /)
        anticipi.push([id, ply, n])
      }
    }
    const indice = ['1-0', '1/2-1/2', '0-1'].indexOf(result)
    assert(indice >= 0)
    esiti.push(indice)
    if (fase < 3) continue
    const bianco = id % 2 === 1
    assert.deepEqual([g.bianco, g.nero], bianco ? ['C', 'S'] : ['S', 'C'])
    const i = bianco ? indice : 2 - indice
    colori[bianco ? 0 : 1][i]++
    if (!punti.has(g.famiglia)) punti.set(g.famiglia, [])
    punti.get(g.famiglia).push(2 - i)
  }
}
assert.equal(esiti.length, 1000)
for (const k in nodi) {
  assert.equal(nodi[k], controlli.stats.versioni[k].visite)
  assert.equal(turni[k], controlli.stats.versioni[k].risposte)
}
assert.deepEqual(anticipi, controlli.stats.anticipi.map(a => [a.id, a.ply, a.nodi]))
for (const [i, x] of [sfida.bianco, sfida.nero].entries())
  assert.deepEqual(colori[i], [x.vittorie, x.patte, x.sconfitte])
const gruppi = [...punti.keys()].sort().map(k => punti.get(k))
assert(gruppi.length === 20 && gruppi.every(a => a.length === 20))
let seed = 53101n
const campioni = []
for (let i = 0; i < 10000; i++) {
  let somma = 0
  for (let j = 0; j < 20; j++) {
    seed = BigInt.asUintN(32, seed + 0x6d2b79f5n)
    let t = BigInt.asUintN(32, (seed ^ seed >> 15n) * (seed | 1n))
    t ^= BigInt.asUintN(32, t + (t ^ t >> 7n) * (t | 61n))
    const famiglia = Number((t ^ t >> 14n) * 20n >> 32n)
    for (const valore of gruppi[famiglia]) somma += valore
  }
  campioni.push(somma)
}
campioni.sort((a, b) => a - b)
const istogramma = Array(801).fill(0)
for (const s of campioni) istogramma[s]++
assert.deepEqual(istogramma, sfida.bootstrap.istogrammaMezziPunti)
assert.equal(sfida.inferiore, campioni[249] / 8)
assert.equal(sfida.superiore, campioni[9749] / 8)

const viste = new Set()
for (const [i, nome] of ['modello', 'validazione'].entries()) {
  const dati = json(nome)
  const campione = gunzipSync(leggi('campione-' + (i + 1) + '.json.gz'))
  assert.equal(sha(campione), dati.sampleSha256)
  assert.equal(dati.weightsSha256, pesi[1])
  const loss = [0, 0]
  let valide = 0, n = 0
  for (const g of JSON.parse(campione).games) {
    if (!g.rows.length) continue
    valide++
    assert(g.rows.length <= 12)
    for (const r of g.rows) {
      n++
      assert(!viste.has(r.key))
      viste.add(r.key)
      const idx = esiti[g.id - 1]
      for (const [k, probs] of [r.pS, r.pC].entries()) {
        assert(Math.abs(probs.reduce((a, b) => a + b) - 1) < 1e-12)
        loss[k] -= Math.log(probs[idx]) / g.rows.length
      }
    }
  }
  assert.equal(valide, dati.usable)
  assert.equal(n, dati.count)
  assert(Math.abs(loss[0] / valide - dati.lossS) < 1e-11)
  assert(Math.abs(loss[1] / valide - dati.lossC) < 1e-11)
}
console.log(JSON.stringify({ salvataggi: esiti.length, turni, nodi, arresti128: anticipi.length,
  oltre200: oltre, esempiDistinti: viste.size, conteggiPerColore: colori, campioni: campioni.length,
  intervallo: [sfida.inferiore, sfida.superiore] }, null, 2))
