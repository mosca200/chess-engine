import assert from 'node:assert/strict'
import test from 'node:test'
import { inspect as position, start } from '../qualita/base.mjs'
import { inspect } from './prove.mjs'

const first = 'd2d4', rival = 'b1c3'
const calls = [
  [first, 'full', -32000, 32000, 25, 4, -15],
  [rival, 'probe', -15, -14, 29, 2, -14],
  [rival, 'research', -15, 32000, 31, 0, null]
]

function data({ fen, best = first, level = 24, score = 50, nodes = 31, hints = [] } = {}) {
  const { board, history } = start(fen)
  const state = position(board, history, 'position fen ' + board.fen())
  const levels = level ? ['info depth 1 score cp ' + score + ' nodes ' + level + ' time 1 pv ' + best] : []
  const lines = [...levels, ...hints,
    'info string total nodes ' + nodes + ' qnodes 0 time 2 tthits 0 ttbytes 125829120 peakbytes 111' +
    ' mode PVS probes 21 researches 1 evaluations 0 decisions ' + levels.length +
    ' open 0 questions 0 interrupted 0', 'bestmove ' + best]
  const stable = { lines, ns: 2500000 }
  const trial = { ns: 3000000, lines: lines.map(l => l.replace(/ time \d+ /, ' time 3 ').replace('peakbytes 111', 'peakbytes 222')) }
  const trace = { choice: rival, halt: 'nodes', depth: 2, calls: structuredClone(calls) }
  return { trace, stable, trial, run() {
    trial.lines.splice(levels.length, 0, 'info string p0203 ' + JSON.stringify(trace))
    return inspect(state, 'go nodes ' + nodes, stable, trial)
  } }
}

test('Limite della sola prova stretta conservato anche con zero visite alla nuova ricerca', () => {
  const r = data().run()
  assert.equal(r.cause, 'probe')
  assert.equal(r.proof.depth, 2)
  assert.equal(r.proof.a.upper, -15)
  assert.equal(r.proof.b.lower, -14)
  assert.equal(r.proof.b.upper, 29999)
  assert.equal(r.proof.b.order, 2)
  assert.equal(r.proof.b.proofs[0].bound, 'lower')
  assert.equal(r.pending.nodes, 0)
  assert.equal(r.completed, 2)
})

test('Nuova ricerca esatta seguita da una prova incompleta, nessun valore da questa', () => {
  const { trace, run } = data({ nodes: 41 })
  trace.calls[2].splice(5, 2, 8, 63)
  trace.calls.push(['g1f3', 'probe', 63, 64, 39, 2, null])
  const r = run()
  assert.equal(r.cause, 'full')
  assert.equal(r.pending.move, 'g1f3')
  assert.equal(r.proof.b.lower, 63)
  assert.equal(r.proof.b.upper, 63)
  assert.deepEqual(r.proof.b.proofs.map(x => x.bound), ['lower', 'exact'])
})

test('Nessun cambio per uguaglianza, assenza di U(A) o sola riserva', () => {
  const equal = data()
  equal.trace.choice = first
  equal.trace.calls[1][6] = -15
  equal.trace.calls[2] = ['g1f3', 'probe', -15, -14, 31, 0, null]
  assert.equal(equal.run().b, first)
  const early = data()
  early.trace.choice = first
  early.trace.calls = [[first, 'full', -32000, 32000, 25, 6, null]]
  assert.equal(early.run().reason, 'senza-U-A')
  const reserve = data({ best: rival, level: 0, nodes: 1 })
  reserve.trace.depth = 1
  reserve.trace.calls = [[rival, 'full', -32000, 32000, 1, 0, null]]
  assert.equal(reserve.run().reason, 'riserva')
})

test('Ultima visita esatta e reclamo dichiarando la mossa', () => {
  const setup = { fen: '7k/8/5K2/8/8/8/8/7R b - - 99 1', best: 'h8g8', level: 2, score: 0, nodes: 2,
    hints: ['info string draw claim available with h8g8'] }
  const complete = data(setup)
  complete.trace.depth = 1
  complete.trace.choice = setup.best
  complete.trace.calls = [[setup.best, 'full', -32000, 32000, 1, 1, 0]]
  assert.equal(complete.run().reason, 'livello-completo')
  const bad = data({ ...setup, score: -11 })
  bad.trace.depth = 1
  bad.trace.choice = setup.best
  bad.trace.calls = [[setup.best, 'full', -32000, 32000, 1, 1, -11]]
  assert.throws(bad.run, assert.AssertionError)
})

test('Errori rilevati su parità UCI, finestre, ordine, visite, matti e scelte', () => {
  for (const change of [
    t => { t.choice = first }, t => { t.depth = 3 }, t => { t.halt = 'stop' },
    t => { t.calls[1][3]++ }, t => { t.calls[0][2]++ }, t => { t.calls[1][4]++ },
    t => { t.calls[1][0] = 'g1f3' }, t => { t.calls[0][6] = 29998 },
    t => { t.calls[1][6] = -15 }, t => { t.calls[2][1] = 'probe' }, t => { t.calls.pop() },
    t => { t.calls[2][6] = 100 }, t => { t.calls[2][5]++ },
    (_, r) => { r.lines[1] = r.lines[1].replace('qnodes 0', 'qnodes 1') },
    (_, r) => { r.lines[0] = r.lines[0].replace('cp 50', 'cp 49') },
    (_, r) => { r.lines.splice(1, 0, 'info string p0203 {}') }
  ]) {
    const { trace, trial, run } = data()
    change(trace, trial)
    assert.throws(run)
  }
})
