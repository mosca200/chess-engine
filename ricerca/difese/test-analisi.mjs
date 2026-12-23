import assert from 'node:assert/strict'
import { bootstrap, decide, organize, verdict } from './statistiche.mjs'
import { codes } from './piano.mjs'
import { decode, inspect, unionLength } from './tracce.mjs'

// Due FEN, rapporti opposti e denominatori diversi. Il rapporto delle
// somme è +40%, la media delle percentuali sarebbe zero. Effetti identici
// nei due metodi. La differenza deve restare nulla a ogni estrazione.
const sample = [{ id: 'b' }, { id: 'a' }]
const trials = []
for (const [i, p] of sample.entries()) {
  for (const [j, code] of codes.entries()) {
    const n = (i ? [10, 5, 20, 10] : [90, 135, 180, 270])[j]
    for (let rep = 1; rep <= 4; rep++) {
      trials.push({ id: p.id, code, depth: 4, rep, slot: rep, nodes: n * 2, wallMs: n * rep,
        iterations: [1, 2, n, 2 * n].map(nodes => ({ nodes })) })
    }
  }
}
const data = organize(sample, trials)
assert.equal(data[0].S0.ns, 100000000)
assert.throws(() => organize(sample, trials.slice(1)))
assert.throws(() => organize(sample, [{ ...trials[0], slot: 2 }, ...trials.slice(1)]))
const changed = structuredClone(trials)
changed[1].iterations[2].nodes++
assert.throws(() => organize(sample, changed))
const result = bootstrap(data)
assert.deepEqual(result, bootstrap(data.toReversed()))
for (const field of ['d4', 'nodes', 'ns']) {
  for (const i of [0, 1]) assert.deepEqual(result[field][i], { estimate: 40, ci95: [-50, 50] })
  for (const i of [2, 3]) assert.deepEqual(result[field][i], { estimate: -50, ci95: [-50, -50] })
  assert.deepEqual(result[field][4], { estimate: 0, ci95: [0, 0] })
}

const check = (ci95, total, full = true, ok = true) =>
  decide({ d4: { ci95 }, wallMs: { total, ci95: [-1, 1] } }, full, ok).replicate
for (const ci95 of [[-1, 0], [0, 1], [-1, 1]]) assert.equal(verdict({ ci95 }), 'inconcludente')
assert.equal(verdict({ ci95: [1, 2] }), 'aggravio')
assert(check([-2, -1], 0))
assert(!check([-2, -1], 0.001))
assert(!check([-2, -1], -1, false))
assert(!check([-2, -1], -1, true, false))
assert(!check([-2, 0], -1))
assert(!check([1, 2], -1))

assert.equal(unionLength([[8, 10], [4, 6], [3, 7], [5, 8], [11, 12], [8, 10]]), 8)
assert.equal(unionLength([]), 0)
const line = 'info string defense 11 20 7 3 -201 -200 107 b2e5 b2d4 e4f3 0000 e4f3 0 2 1 1 1 21 6 107'
assert.equal(decode(line, 1).cost, 6)
for (const [from, to] of [['21 6', '21 7'], ['2 1 1 1', '1 1 1 1'], ['b2d4', 'b2e5'],
  ['0000 e4f3', 'e4f3 e4f3'], ['0000 e4f3', '0000 0000'], ['6 107', '6 -201'], ['b2e5', 'b2e5k']]) {
  assert.throws(() => decode(line.replace(from, to), 1))
}
// Una lettura TT sopra beta restituisce un limite senza fornire una coppia.
const direct = 'info string defense 11 12 1 1 -10 -9 20 a2a3 0000 0000 0000 0000 1 0 0 0 0 0 0 0'
const other = direct.replace('11 12', '11 13').replace('a2a3', 'b2b3')
const row = { mode: 'SogliaConferma', reuse: true, iterations: [{}, {}, { nodes: 10 }, { nodes: 13 }],
  lines: [direct, 'info string question 4 a2a3 10 -20 0 0 1', other, 'info string question 4 b2b3 10 -20 0 0 1'] }
const test = value => inspect({ fen: '8/6k1/8/8/8/8/PP6/5K2 w - - 0 1' }, value, 1)
assert.equal(test(row).total.available, 0)
for (const invalid of [other.replace('0000 0000', 'a2a3 g7f6'), other.replace('11 13', '12 13')]) {
  const damaged = structuredClone(row)
  damaged.lines[2] = invalid
  assert.throws(() => test(damaged))
}
console.log('OK · sommatorie, bootstrap appaiato, soglie di decisione, visite distinte e anomalie nelle tracce')
