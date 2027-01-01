import assert from 'node:assert/strict'
import test from 'node:test'
import { scegli } from '../auto03/modello.mjs'
import { calcola, estrai, modelliCostanti } from './strategie.mjs'

// Solo esempi artificiali. Nessun accesso all'archivio AUTO-03 o ai binari.
const T = 262144
const x = k => [k, ...Array(19).fill(0)]
const rete = {prezzo: 32, finale: [0, 0, 0, 0, 1024, 3072],
  righe: [[0, ...x(1), 1, 2, 0, 0, 0, 0], ...Array(15).fill(Array(27).fill(0))]}

test('solo x di studio, ordine e duplicati conservati, conteggi ricavati da A', () => {
  function riga(k, validazione = false) {
    return new Proxy({validazione, x: k === null ? null : x(k)}, {
      get(r, nome) {
        assert(nome === 'validazione' || (r.validazione === false && nome === 'x'))
        return r[nome]
      }
    })
  }
  const dati = [riga(24), riga(128), riga(null), riga(90, true), riga(-1), riga(24),
    riga(128, 0), riga(8), riga(12)]
  const {storie, input, tabella} = calcola(dati, rete)
  assert.equal(storie, 7)
  assert.deepEqual(input, [
    {x: x(24), azioni: [0, 1, 2, 2]}, {x: x(128), azioni: [1, 2, 2, 2]},
    {x: x(-1), azioni: [0, 0, 0, 0]}, {x: x(24), azioni: [0, 1, 2, 2]},
    {x: x(8), azioni: [0, 0, 0, 1]}, {x: x(12), azioni: [0, 0, 1, 2]}
  ])
  assert.deepEqual(tabella, [[5, 1, 0], [3, 2, 1], [2, 1, 3], [1, 1, 4]])
  assert.throws(() => { input[0].azioni[0] = 2 })
  assert.throws(() => { input[0].x[1] = 7 })
  assert.throws(() => input.reverse())
  assert.throws(() => calcola([riga(129)], rete))
  assert.throws(() => calcola(dati, {...rete, prezzo: 16}))
})

test('ANDREA03 a prezzo uno, azioni costanti compatibili con saldo e punto utile', () => {
  const modelli = modelliCostanti()
  assert.deepEqual(Object.keys(modelli), ['B0', 'B1', 'B2'])
  for (const a of [0, 1, 2]) {
    const testo = modelli['B' + a].split('\n')
    assert.equal(testo.pop(), '')
    assert.equal(testo.shift(), 'ANDREA03 20 16 6 1')
    const finale = testo.pop().split(' ').map(Number)
    const righe = testo.map(r => r.split(' ').map(Number))
    assert.deepEqual(righe, Array(16).fill(Array(27).fill(0)))
    assert.deepEqual(finale, [Number(a > 0), a === 2 ? 2 : 0, 0, 0, 0, 0])
    const m = {righe, finale, prezzo: 1}
    for (const c of [0, T-1, T, T+1, 2*T-1, 2*T, 3*T-1, 3*T, 100*T]) {
      assert.equal(scegli(m, null, c), 1)
      for (const z of [-128, 0, 128])
        assert.equal(scegli(m, Array(20).fill(z), c), a === 2 && c < T ? 1 : a)
    }
  }
})

const input = Array(5330).fill({azioni: [0, 1, 2, 2]})

test('vettori SHA-256, estremi accettati e scarto entro il turno', () => {
  const casi = [
    ['B1', 1, 'bianco', 1, 5279], ['B1', 1, 'nero', 1, 3257],
    ['B1', 144, 'nero', 61, 5115], ['B2', 1, 'bianco', 1, 4604],
    ['B2', 144, 'nero', 61, 994],
    ['B1', 50, 'bianco', 102, 0],       // u = 0
    ['B1', 142, 'bianco', 142, 5329],   // u = 63959
    ['B1', 79, 'nero', 281, 3776],      // u = 63960, poi 41086
    ['B1', 1, 'bianco', 14, 4559]       // u = 65520, poi 63189
  ]
  for (const [b, a, c, t, i] of casi)
    assert.deepEqual(estrai(input, b, a, c, t, 0), {indice: i, richiesta: 0, fascia: 0})
})

test('il saldo seleziona solo la colonna della riga estratta', () => {
  const dati = input.slice()
  dati[5279] = {azioni: [1, 0, 1, 2], get x() { throw Error('Vietato in partita') }}
  for (const [credito, fascia, richiesta] of [
    [0, 0, 1], [T-1, 0, 1], [T, 1, 0], [2*T-1, 1, 0], [2*T, 2, 1], [3*T-1, 2, 1],
    [3*T, 3, 2], [4*T, 3, 2], [Number.MAX_SAFE_INTEGER, 3, 2]
  ]) assert.deepEqual(estrai(dati, 'B1', 1, 'bianco', 1, credito), {indice: 5279, richiesta, fascia})
  dati[5279] = {azioni: [2, 2, 2, 2]}
  assert.throws(() => estrai(dati, 'B1', 1, 'bianco', 1, T-1))
})

test('576 flussi riproducibili invertendo la coda e ripartendo da un turno arbitrario', () => {
  const flussi = []
  for (const b of ['B1', 'B2']) for (let a = 1; a <= 144; a++) for (const c of ['bianco', 'nero']) {
    const indici = Array.from({length: 16}, (_, i) => estrai(input, b, a, c, i+1, 0).indice)
    flussi.push({b, a, c, indici})
  }
  assert.equal(new Set(flussi.map(f => f.indici.join(','))).size, 576)
  for (const {b, a, c, indici} of flussi.reverse()) {
    for (let t = 16; t >= 1; --t)
      assert.equal(estrai(input, b, a, c, t, t*T).indice, indici[t-1])
  }
})

test('rifiuto di flussi, saldi e indici di turno non validi', () => {
  const coordinate = ['B2', 1, 'nero', 1, 0]
  for (const [i, v] of [[0, 'B0'], [0, 'C'], [1, 0], [1, 145], [1, 1.5], [2, 'w'],
    [3, 0], [3, 1.2], [4, -1], [4, T/3], [4, 2**53]])
    assert.throws(() => estrai(input, ...coordinate.with(i, v)))
  assert.throws(() => estrai(input.slice(1), ...coordinate))
})
