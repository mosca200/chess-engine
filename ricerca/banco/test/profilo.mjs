import assert from 'node:assert/strict'
import { profile } from '../profilo.mjs'
import { parse } from '../risposta.mjs'

const config = { codes: ['PVS', 'SogliaConferma'], details: ['a'], quantiles: [.5, .9, .95, .99, .999] }
const work = (generations, evaluations) => ({
  generations, legalMoves: generations * 10, orders: generations, orderedMoves: generations * 3, evaluations,
  generationNs: 100 * generations, orderNs: 40 * generations, evaluationNs: 50 * evaluations
})

function fixture(id = 'a', code = 'PVS') {
  const threshold = Number(code === 'SogliaConferma')
  const row = { id, code, details: config.details.includes(id) }
  const first = {
    depth: 1, ordinary: 1, ordinaryTT: 0, entries: 100, recursive: 9, qTT: 2, standPat: 28,
    checks: 3, evasions: 3, captures: 7, promotions: 1, histogram: [[1, 99], [10, 1]],
    ordinaryWork: work(2 - threshold, threshold), qWork: work(107, 100)
  }
  const second = {
    depth: 2, ordinary: 6, ordinaryTT: 1, entries: 2, recursive: 1, qTT: 1, standPat: 0,
    checks: 1, evasions: 1, captures: 1, promotions: 1, histogram: [[1, 1], [2, 1]],
    ordinaryWork: work(5 - threshold, 0), qWork: work(2, 1)
  }
  if (row.details) {
    first.example = { path: ['e2e4'], cost: 10, expanded: 9, maxPly: 4 }
    second.example = { path: ['e2e4', 'e7e5'], cost: 2, expanded: 1, maxPly: 3 }
  }
  const raw = { ns: 1234, lines: [
    'info depth 1 score cp 1 nodes 110 time 1 pv e2e4',
    'info depth 2 score cp 2 nodes 119 time 2 pv e2e4',
    'info string total nodes 119 qnodes 112 time 2 tthits 4 ttbytes 1024 peakbytes 1234 mode ' + code +
      ' probes 0 researches 0 evaluations ' + (101 + threshold) + ' decisions 2 open 0 questions 0 interrupted 0',
    'bestmove e2e4'
  ] }
  return { row, raw, first, second }
}

function add(p, { row, raw, first, second }) {
  raw.lines.unshift(...[first, second].filter(Boolean).map(data => 'info string profile ' + JSON.stringify(data)))
  p.add(row, raw, parse(raw, row.code))
}

const p = profile(config)
for (const id of ['a', 'b']) for (const code of config.codes) add(p, fixture(id, code))
const { summary, markdown } = p.finish()
assert.deepEqual(JSON.parse(JSON.stringify(summary)), summary)
assert.deepEqual([summary.positions, summary.searches, summary.levels], [2, 4, 8])
for (const { code, levels, total, examples } of summary.methods) {
  const d = levels[0].distribution
  assert.deepEqual(d.quantiles, { 0.5: 1, 0.9: 1, 0.95: 1, 0.99: 1, 0.999: 10 })
  assert.deepEqual(d.topOnePercent, { count: 2, visits: 20, percent: 2000 / 218 })
  assert.equal(d.mean, 1.09)
  assert.equal(d.max, 10)
  assert.equal(d.unitCount, 198)
  assert.deepEqual(total.histogram, [[1, 200], [2, 2], [10, 2]])
  assert.deepEqual(total.distribution.topOnePercent, { count: 3, visits: 22, percent: 2200 / 224 })
  assert.equal(total.nodes, 238)
  assert.equal(total.qnodes, 224)
  assert.equal(total.qPercent, 22400 / 238)
  assert.deepEqual(total.qWork, work(218, 202))
  assert.equal(total.ordinaryWork.generations, code === 'PVS' ? 14 : 10)
  assert.deepEqual(examples, [{ id: 'a', depth: 2, ...fixture().second.example }])
}
for (const text of ['wall time', 'CPU', 'p99,9', 'e2e4 e7e5']) assert(markdown.includes(text))

// Una radice con una sola mossa può concludere il livello senza entrare in Q.
const none = profile({ ...config, codes: ['SogliaConferma'] })
none.add({ id: 'a', code: 'SogliaConferma', details: true }, { lines: ['info string profile ' + JSON.stringify({
  depth: 1, ordinary: 1, entries: 0, recursive: 0, ordinaryTT: 0, qTT: 0, standPat: 0,
  checks: 0, evasions: 0, captures: 0, promotions: 0, histogram: [], ordinaryWork: work(1, 0), qWork: work(0, 0)
})] }, { mode: 'SogliaConferma', levels: [{ depth: 1, nodes: 1 }], nodes: 1, qnodes: 0, evaluations: 0, tthits: 0 })
const empty = none.finish().summary.methods[0]
assert.equal(empty.total.distribution.quantiles[.5], null)
assert.equal(empty.total.distribution.topOnePercent.percent, null)
assert.deepEqual(empty.examples, [])

assert.throws(() => add(p, fixture()), /duplicato/)
const partial = profile(config)
add(partial, fixture())
assert.throws(() => partial.finish(), /mancanti/)
for (const corrupt of [
  f => delete f.second, f => f.second.depth--, f => f.first.ordinary++,
  f => f.first.histogram.reverse(), f => f.first.histogram[1][0]++, f => f.first.histogram[0][1]--,
  f => f.first.qWork.generations++, f => f.first.ordinaryWork.generations--, f => f.second.qWork.orderNs = -1,
  f => f.second.evasions++, f => f.first.captures = 0, f => f.first.standPat = 101,
  f => delete f.first.example, f => f.first.example.maxPly = 1, f => f.second.example.path.pop(),
  f => f.second.example.cost--, f => f.row.id = 'b',
  f => f.raw.lines[0] = f.raw.lines[0].replace('110', '111'),
  ...['qnodes 112', 'tthits 4', 'evaluations 101'].map(field =>
    f => f.raw.lines[2] = f.raw.lines[2].replace(field, field.slice(0, -1) + '3'))
]) {
  const data = fixture()
  corrupt(data)
  assert.throws(() => add(profile(config), data), assert.AssertionError, corrupt.toString())
}
console.log('Profilo sintetico verificato per livello, metodo, distribuzione, esempi e controlli negativi.')
