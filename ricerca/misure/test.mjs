import assert from 'node:assert/strict'
import { comparator, parse } from './controlli.mjs'
import { schedule, bootstrapSeed } from './piano.mjs'
import { verifyCoverage } from './verifica.mjs'
import { summarize } from './statistiche.mjs'

// Prove sintetiche del lettore, senza processi UCI.
const position = { id: 'a', fen: '7k/8/8/8/8/8/8/R3K3 w - - 0 1',
  legal: ['a1b1', 'a1a2'], terminal: false }
function trial(mode) {
  const threshold = mode === 'Soglia'
  const lines = threshold
    ? ['info string interval depth 1 lower 29995 upper 29999',
       'info depth 1 score mate 3 lowerbound nodes 31 time 4 pv a1b1']
    : ['info depth 1 score mate 2 nodes 35 time 4 pv a1b1']
  lines.push('info string total nodes 1024 qnodes 987 time 8 tthits 32 ttbytes 125829120 peakbytes 130478080' +
    ' mode ' + mode + ' probes 0 researches 0 evaluations 799 decisions 1 open ' +
    (threshold ? '1 questions 15 interrupted 1' : '0 questions 0 interrupted 0'), 'bestmove a1b1')
  return { id: 'a', mode, budget: 'n1024', rep: 1, slot: 1, wallMs: 8.25, lines }
}
const read = t => parse(t, position)
const check = comparator()
const reference = read(trial('AlphaBeta'))
assert.equal(reference.iterations[0].lower, 29997)
check(reference)
check(read(trial('PVS')))
check(read(trial('Soglia')))
function change(mode, before, after) {
  const t = trial(mode)
  t.lines = t.lines.map(line => line.replace(before, after))
  return t
}
const loss = read(change('PVS', 'mate 2', 'mate -2'))
assert.equal(loss.iterations[0].lower, -29996)
assert.throws(() => check(loss), /Discordanza/)
assert.throws(() => check(read(change('PVS', 'a1b1', 'a1a2'))), /Discordanza/)
assert.throws(() => check(read(change('PVS', 'nodes 35', 'nodes 36'))), /Discordanza/)
assert.throws(() => check(read(change('AlphaBeta', 'mate 2', 'mate 5'))), /Discordanza/)
const outside = change('Soglia', 'lower 29995', 'lower 29999')
outside.lines[1] = 'info depth 1 score mate 1 nodes 31 time 4 pv a1b1'
outside.lines[2] = outside.lines[2].replace('open 1', 'open 0')
const containment = comparator()
containment(reference)
assert.throws(() => containment(read(outside)), /Discordanza/)
assert.throws(() => read(change('Soglia', 'lowerbound ', '')), /Limite/)
assert.throws(() => read(change('PVS', 'bestmove a1b1', 'bestmove h8h7')), /illegale/)
assert.throws(() => read(change('PVS', 'bestmove a1b1', 'bestmove a1a2')), /ultima decisione/)
assert.throws(() => read(change('PVS', 'nodes 1024', 'nodes 1025')), /visite/)
const duplicate = trial('PVS')
duplicate.lines.push('bestmove a1b1')
assert.throws(() => read(duplicate), /un solo bestmove/)

// Tre FEN fittizie. I saldi delle tre repliche sono +1, 0 e -2.
// Su nove coppie a tempo, d2 è comune in sei, solo Soglia in una e solo PVS in due.
const cases = ['a', 'b', 'c'].map(id => ({ id, group: id === 'c' ? 'lunga' : 'breve', reference: 'a1b1' }))
const rows = schedule(cases).map(t => {
  const threshold = t.mode === 'Soglia'
  const depth = t.id === 'a' && !threshold && t.rep === 1 ? 1 :
    t.id === 'c' && threshold && t.rep !== 3 ? 1 : 2
  const iterations = Array.from({ length: depth }, (_, i) =>
    ({ depth: i + 1, nodes: (i + 1) * (threshold ? 20 : 25) }))
  return { ...t, depth, iterations, move: 'a1b1', timeMs: 47, wallMs: [50, 55, 55.01][t.rep - 1],
    nodes: 100, qnodes: 50, evaluations: 50, hits: 0, questions: 0, interrupted: 0, probes: 0,
    researches: 0, decisions: depth, open: 0 }
})
assert.equal(verifyCoverage(cases, rows).rotations, 18)
const broken = structuredClone(rows)
const timed = broken.filter(t => t.id === 'a' && t.mode === 'PVS' && t.budget === 't50')
timed[0].slot = timed[1].slot
assert.throws(() => verifyCoverage(cases, broken), /slot/)
assert.throws(() => summarize(cases, rows.slice(1), bootstrapSeed), /incompleta/)
const { data } = summarize(cases, rows, bootstrapSeed)
const { mean, ci95, positive, zero, negative } = data.primary
assert.equal(mean, -1 / 9)
assert.deepEqual([positive, zero, negative], [1, 1, 1])
assert.deepEqual(ci95, [-2 / 3, 1 / 3])
const find = r => r.budget === 't50' && r.group === 'totale'
const cost = data.costs.find(r => find(r) && r.depth === 2 && r.left === 'Soglia' && r.right === 'PVS')
assert.deepEqual([cost.both, cost.leftOnly, cost.rightOnly, cost.ratio], [6, 1, 2, 0.8])
assert.deepEqual([cost.fewer, cost.equal, cost.more], [6, 0, 0])
assert.deepEqual(data.examples.favorable[0].costs, [40, 50, 50])
const timing = data.methods.find(r => find(r) && r.mode === 'PVS').wallMs
assert.deepEqual(timing, { median: 55, p95: 55.01, over: 6, over110: 3 })
assert.deepEqual(summarize(cases, rows.toReversed(), bootstrapSeed).data, data)
console.log('OK · dialoghi UCI, errori intenzionali, rotazioni, ricampionamento, tempi e visite appaiate')
