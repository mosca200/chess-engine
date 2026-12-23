import assert from 'node:assert/strict'
import { comparator } from '../misure/controlli.mjs'
import { summarize } from './statistiche.mjs'

// Due sole FEN rendono enumerabili gli esiti del bootstrap appaiato.
// A costa la metà, B il doppio. Il totale cambia da 12 a 9, non del +25%
// che si otterrebbe mediando le due percentuali.
const cases = ['A', 'B'].map(id => ({ id, group: 'breve' }))
const rows = []
for (const { id } of cases) {
  for (const mode of ['Soglia', 'SogliaU3', 'PVS']) {
    const variant = mode === 'SogliaU3'
    const extra = id === 'A' ? (variant ? 5 : 10) : (variant ? 4 : 2)
    for (const rep of [1, 2, 3]) {
      const wallMs = 10 + (variant ? (id === 'A' ? -rep : rep) : 0)
      const iterations = [1, 2, 3, 3 + extra].map((nodes, i) => ({
        depth: i + 1, nodes, lower: 0, upper: mode === 'PVS' ? 0 : 10, move: 'a1b1'
      }))
      rows.push({ id, mode, rep, depth: 4, iterations, nodes: 3 + extra, wallMs, timeMs: wallMs,
        qnodes: 0, evaluations: 0, hits: 0, decisions: 4, open: mode === 'PVS' ? 0 : 4,
        questions: 0, interrupted: 0, probes: 0, researches: 0 })
    }
  }
}

const { data } = summarize(cases, rows)
const { primary, comparisons } = data
assert.deepEqual([primary.leftNodes, primary.rightNodes, primary.percent], [9, 12, -25])
assert.deepEqual(primary.ci95, [-50, 100])
assert.equal(primary.verdict, 'inconcludente')
assert.deepEqual([data.savings, data.increases], [['A'], ['B']])
const time = comparisons[0].wallMs
assert.deepEqual([time.total, time.median, time.p95, time.perFen.fewer, time.perFen.more], [0, 0, 3, 1, 1])
assert.deepEqual(summarize(cases, rows.toReversed()).data, data)
assert.throws(() => summarize(cases, rows.slice(1)), /Terna incompleta/)
assert.throws(() => summarize(cases, [...rows, rows[0]]), /duplicata/)

const compare = comparator()
const variant = rows[3]
compare(rows[0])
compare(variant)
compare(rows[6])
function changed(level, fields) {
  const copy = structuredClone(variant)
  Object.assign(copy.iterations[level - 1], fields)
  return copy
}
for (const patch of [{ nodes: 4 }, { upper: 9 }, { move: 'a1a2' }]) {
  const prefix = comparator()
  prefix(rows[0])
  assert.throws(() => prefix(changed(3, patch)), /Discordanza d=3/)
}
assert.throws(() => compare(changed(4, { nodes: 9 })), /Discordanza d=4/)
assert.throws(() => compare(changed(4, { lower: 1 })), /Discordanza d=4/)
console.log('OK · visite marginali, bootstrap appaiato, tempi, repliche e discordanza nei prefissi')
