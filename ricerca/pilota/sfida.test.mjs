import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { analisiSfida } from './sfida.mjs'

const calendario = JSON.parse(readFileSync(new URL('../runs/P03-01/calendario.json', import.meta.url))).slice(600)
const ordine = [...new Set(calendario.map(g => g.famiglia))].sort()

// Esiti controllati senza giocare. Ogni famiglia ha una sequenza indicizzata
// da 0 a 19, con C Bianco agli indici pari e Nero a quelli dispari.
function dati(punteggio) {
  const contatori = ordine.map(() => 0)
  return calendario.map(g => {
    const f = ordine.indexOf(g.famiglia)
    const punti = punteggio(f, contatori[f]++)
    const bianco = g.bianco === 'C' ? punti : 1 - punti
    const result = ['0-1', '1/2-1/2', '1-0'][bianco * 2]
    return { ...g, result }
  })
}
const analizza = (games, lossC = 0.9, distinct = true) =>
  analisiSfida(games, { lossS: 1, lossC }, { distinct })

// Seconda implementazione del campionamento con interi BigInt, senza
// riusare né il generatore né i totali per famiglia di sfida.mjs.
function riferimento(punteggio) {
  const esiti = ordine.map((_, f) => Array.from({ length: 20 }, (_, i) => punteggio(f, i)))
  const campioni = []
  let stato = 53101n
  for (let i = 0; i < 10000; i++) {
    let punti = 0
    for (let j = 0; j < 20; j++) {
      stato = (stato + 0x6d2b79f5n) & 0xffffffffn
      let x = ((stato ^ (stato >> 15n)) * (stato | 1n)) & 0xffffffffn
      x ^= (x + (x ^ (x >> 7n)) * (x | 61n)) & 0xffffffffn
      const indice = Number((x ^ (x >> 14n)) * 20n >> 32n)
      for (const n of esiti[indice]) punti += n
    }
    campioni.push(punti)
  }
  return campioni.sort((a, b) => a - b)
}

test('diecimila campioni indipendenti e ranghi su famiglie in ordine ASCII', () => {
  const punteggio = (f, i) => i <= f % 11 ? 1 : i >= 18 ? 0 : 0.5
  const esito = analizza(dati(punteggio))
  const campioni = riferimento(punteggio)
  const frequenze = Array(801).fill(0)
  for (const n of campioni) frequenze[2 * n]++
  assert.deepEqual(esito.bootstrap.ordine, ordine)
  assert.deepEqual(esito.bootstrap.istogrammaMezziPunti, frequenze)
  assert.equal(esito.inferiore, campioni[249] / 4)
  assert.equal(esito.superiore, campioni[9749] / 4)
  assert.equal(esito.promettente, true)
  assert.equal(esito.verdetto, 'promettente')
  assert.equal(analizza(dati(punteggio), 1).promettente, false)
  assert.equal(analizza(dati(punteggio), 1.1).promettente, false)
  assert.equal(analizza(dati(punteggio), 0.999999999999).promettente, true)
  assert.equal(analizza(dati(punteggio), 1, false).promettente, false)
  assert.equal(analizza(dati((f, i) => 1 - punteggio(f, i))).verdetto, 'negativo')
})

test('inversione dei colori e contabilità di ogni coppia', () => {
  const esito = analizza(dati((_, i) => i < 10 ? i % 2 : 0.5))
  assert.deepEqual(esito.totale, {
    partite: 400, vittorie: 100, patte: 200, sconfitte: 100, punti: 200, percentuale: 50
  })
  assert.equal(esito.bianco.percentuale, 25)
  assert.equal(esito.nero.percentuale, 75)
  assert.equal(esito.coppie.length, 200)
  assert(esito.coppie.every(c => c.punti === 1 && c.bianco.id + 1 === c.nero.id))
  assert.deepEqual(esito.coppie[0].bianco, { id: 601, result: '0-1', punti: 0 })
  assert.deepEqual(esito.coppie[0].nero, { id: 602, result: '0-1', punti: 1 })
  assert.equal(esito.distribuzioneCoppie[2].numero, 200)
  assert(esito.famiglie.every(f => f.vittorie === 5 && f.patte === 10 && f.sconfitte === 5))
  assert.match(esito.markdown, /Bianco.*25%/)
})

test('limite al 50% e intervalli degeneri non promuovono il segnale', () => {
  const soglia = analizza(dati(f => f < 3 ? 1 : 0.5))
  assert.equal(soglia.inferiore, 50)
  assert(soglia.superiore > 50)
  assert.equal(soglia.promettente, false)
  for (const punti of [0, 0.5, 1]) {
    const esito = analizza(dati(() => punti))
    assert.equal(esito.inferiore, 100 * punti)
    assert.equal(esito.superiore, esito.inferiore)
    assert.equal(esito.verdetto, 'inconcludente')
    assert(!esito.promettente)
  }
})

test('risultati mancanti, duplicazioni e scambi di apertura o colori bloccano il calcolo', () => {
  const giochi = dati(() => 0.5)
  assert.throws(() => analizza(giochi.slice(1)))
  for (const alterazione of [{ id: 601 }, { bianco: 'C' }, { result: '*' }, { famiglia: 'altro' },
    { coppia: 2 }, { mosse: ['e2e4'] }]) {
    assert.throws(() => analizza(giochi.with(1, { ...giochi[1], ...alterazione })))
  }
  assert.throws(() => analizza(giochi.map((g, i) => i < 2 ? { ...g, chiave: giochi[2].chiave } : g)))
})
