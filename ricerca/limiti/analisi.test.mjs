import assert from 'node:assert/strict'
import test from 'node:test'
import { child, read, rootState } from '../qualita/base.mjs'
import { solutions } from '../qualita/campione.mjs'
import { analyze, compare, tables, verdict } from './analisi.mjs'

const moves = { a: 'e2e4', b: 'd2d4', depth: 3, next: 4 }
function result(...values) {
  return { terminal: null, claim: false,
    levels: values.map((lower, i) => ({ depth: i + 1, lower, upper: lower })) }
}
function duel(a, b, claim = false) {
  return compare(moves, new Map([[moves.b, b], [moves.a, a]]), claim)
}
const constant = x => result(x, x, x, x)

test('La profondità comune include la mossa forzata e deve superare d+1', () => {
  const x = duel(result(56, 70, 50, 38, 600), result(87, 100, -500, -12))
  assert.deepEqual(x, { duel: { status: 'stima', depth: 5, values: [-38, 12] }, sign: 1, cp: 50 })
  for (const short of [result(100, 200, 300), result()]) {
    const y = duel(short, constant(-100))
    assert.equal(y.duel.status, 'incerto')
    assert.equal(y.sign, 0)
    assert.equal(y.cp, null)
  }
  assert.equal(duel(constant(10), constant(60)).sign, -1)
  assert.equal(duel(constant(-60), constant(-109)).sign, 0)
  assert.equal(duel(constant(-60), constant(-11)).sign, 0)
})

test('Matti, terminali e reclami seguono la prospettiva del tratto', () => {
  const mate = { terminal: 'checkmate' }, draw = { terminal: 'stalemate' }, claim = { claim: true }
  assert.deepEqual(duel(mate, claim), {
    duel: { status: 'certo', depth: null, values: ['M+', 0] }, cp: null, sign: -1 })
  assert.equal(duel(draw, claim).sign, 0)
  assert.equal(duel(constant(-29999), constant(-29997)).sign, 0)
  assert.equal(duel(constant(29999), constant(29997)).sign, 0)
  assert.equal(duel(constant(29999), constant(-29997)).sign, 1)
  assert.equal(duel(constant(29999), draw).sign, 1)
  assert.equal(duel(constant(29999), draw, true).sign, 0)
  assert.equal(duel(claim, constant(-62), true).sign, 1)
  assert.equal(duel(claim, result(-62, -62, -62)).duel.status, 'incerto')
})

test('Campione intero al denominatore e soglia inclusiva, saldo peggiore strettamente positivo', () => {
  const gate = (net, uncertain) => verdict({ n: 400, net, worstNet: net - uncertain }).promising
  assert.equal(gate(3, 0), false)
  assert.equal(gate(4, 3), true)
  assert.equal(gate(4, 4), false)
  assert.equal(gate(-8, 0), false)
  assert.throws(() => verdict({ n: 399, net: 5, worstNet: 5 }))
  assert.throws(() => compare(moves, new Map(), false))
  assert.throws(() => compare({ ...moves, next: 5 }, new Map(), false))
  assert.throws(() => compare({ ...moves, b: moves.a }, new Map([[moves.a, result()]]), false))
})

// Sintesi artificiale su mosse legali. Nessuna ricerca del motore.
test('Copertura, concordanze tattiche, fonti dei cambi e identità delle righe', async () => {
  const sample = read('campione.json'), answers = await solutions(sample), children = new Map()
  const cases = [1, -1, 0, null]
  const rows = sample.map(p => {
    const state = rootState(p)
    const a = answers.get(p.id) ?? state.legal[0]
    const base = { id: p.id, a, b: a, depth: 3, next: 4, cause: null, reason: 'senza-L-rivale', proof: null }
    if (!cases.length || !answers.has(p.id) || state.claim) return base
    const ordinary = state.legal.filter(m => {
      const after = child(state, m)
      return !after.terminal && !after.claim
    })
    if (!ordinary.includes(a) || ordinary.length < 2) return base
    const b = ordinary.find(m => m !== a), sign = cases.shift()
    children.set(p.id, new Map([[a, constant(0)], [b, sign === null ? result() : constant(-50 * sign)]]))
    return { ...base, b, cause: cases.length % 2 ? 'full' : 'probe', reason: 'cambio',
      proof: { depth: 4, a: { move: a, upper: 10 }, b: { move: b, lower: 11 } } }
  })
  assert.equal(cases.length, 0)
  const r = await analyze(rows.toReversed(), children, sample)
  assert.equal(r.n, 400)
  assert.equal(r.groups.ordinaria.same, 200)
  assert.equal(r.groups.tattica.changed, 4)
  assert.equal(r.causes.probe.changed, 2)
  assert.equal(r.causes.full.changed, 2)
  assert.deepEqual([r.favorable, r.unfavorable, r.neutral, r.uncertain], [1, 1, 1, 1])
  assert.equal(r.worst, -0.25)
  assert.equal(r.delta, 0)
  assert.equal(r.reasons['senza-L-rivale'], 396)
  assert.deepEqual(r.tactical, { n: 200, a: 200, b: 196, both: 196, neither: 0, lost: 4, gained: 0 })
  const { markdown, csv } = tables(r)
  assert.match(markdown, /non promettente/)
  assert.equal(csv.trimEnd().split('\n').length, 401)
  await assert.rejects(() => analyze([...rows.slice(1), rows[1]], children, sample), /ID ripetuto/)
})
