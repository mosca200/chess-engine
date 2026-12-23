import assert from 'node:assert/strict'
import { comparator } from '../misure/controlli.mjs'
import { summarize } from './statistiche.mjs'
import { diagnoseConfirmation } from './conferma.mjs'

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

// Tracce sintetiche. Un solo caso di tre candidate permette di fissare
// indipendentemente tutti i costi senza interrogare il motore.
const pos = { id: 'X', group: 'breve', fen: '7k/8/8/8/8/8/P7/K7 b - - 0 1', legal: ['h8g7', 'h8g8', 'h8h7'] }
const [a, b, c] = pos.legal
function trace(mode, questions, move = a, upper = 29999) {
  const lines = [], iterations = [1, 2].map(depth => ({ depth, move: a, lower: 0, upper: 29999, nodes: depth * 4 }))
  function append(depth, list, winner, limit) {
    let nodes = iterations.at(-1).nodes + 1
    for (const m of pos.legal) lines.push('info string candidate ' + depth + ' ' + m + ' -29998 29999 32000')
    for (const [m, t, value, phase, cost] of list) {
      lines.push(['info string question', depth, m, t, value, phase, 32000, cost].join(' '))
      nodes += cost
    }
    iterations.push({ depth, move: winner, lower: 1, upper: limit, nodes })
  }
  append(3, [[a, 0, 1, 0, 1], [b, 2, 0, 1, 1], [c, 2, 0, 1, 1]], a, 29999)
  append(4, questions, move, upper)
  return { id: pos.id, mode, iterations, lines, move, nodes: iterations[3].nodes }
}
const witness = [a, 1, 1, 0, 2], rivals = [[b, 2, 0, 1, 4], [c, 2, 0, 1, 5]]
const base = trace('Soglia', [witness, ...rivals])
const confirm = 'SogliaConferma'
const check = row => diagnoseConfirmation([pos], [base, row])
const yes = trace(confirm, [witness, [a, 2, 4, 2, 2], [b, 5, 0, 1, 1], [c, 5, 0, 1, 1]])
yes.iterations[3].lower = 4
const no = trace(confirm, [witness, [a, 2, 1, 2, 2], ...rivals], a, 1)
const success = check(yes), failure = check(no)
assert.deepEqual(success.before, failure.before)
const costs = result => {
  const { C, Q, V, gain, saved } = result.after[0]
  return [result.before[0].spent, C, Q, V, gain, saved]
}
assert.deepEqual(costs(success), [3, 9, 2, 2, 3, 5])
assert.deepEqual(costs(failure), [3, 9, 2, 9, 0, -2])
const one = [[a, 1, 0, 0, 1], [b, 1, 1, 0, 2], [c, 2, 0, 1, 1]]
const alone = trace('Soglia', one, b)
const pair = v => diagnoseConfirmation([pos], [alone, v])
assert.deepEqual(pair(trace(confirm, one, b)).before[0].reasons, ['unica'])
assert.throws(() => pair(trace(confirm, [...one.slice(0, 2), [b, 2, 1, 2, 1], one[2]], b, 1)), /fase/)
assert.throws(() => check(trace(confirm, [witness, ...rivals])), /fase/)
assert.throws(() => check(trace(confirm, [witness, [a, 2, 3, 2, 1], [a, 4, 3, 2, 1]])), /fase/)
assert.throws(() => check(trace(confirm, [witness, [a, 2, 0, 2, 1]])), /risposta incompatibile/)
assert.throws(() => check(trace(confirm, [[a, 1, 1, 0, 3], [a, 2, 1, 2, 1], ...rivals], a, 1)), /Stato diverso/)
console.log('OK · prefisso, esiti della conferma, esclusione con rivale unica, saldi C − Q − V ed errori intenzionali')
