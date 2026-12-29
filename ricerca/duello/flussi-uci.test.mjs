import assert from 'node:assert/strict'
import { test } from 'node:test'
import { andreaCounters, nodeReport, nodeSummary } from './flussi-uci.mjs'

const move = 'bestmove a2a4'
const level = (n, nodes) => 'info depth ' + n + ' score cp 1 nodes ' + nodes + ' time 1 pv a2a4'
const total = (decisions, nodes) => 'info string total nodes ' + nodes +
  ' qnodes 0 time 2 tthits 0 ttbytes 125829120 peakbytes 131399680 mode PVS probes 0 researches 0' +
  ' evaluations 10 decisions ' + decisions + ' open 0 questions 0 interrupted 0'
const count = lines => andreaCounters([...lines, move], 2e6)

test('conta dal solo ultimo livello cumulativo, anche in caso di interruzione', () => {
  const x = count([level(1, 10), level(2, 60), 'info string pvs interrupted probe', total(2, 100)])
  assert.deepEqual(x, { depth: 2, total: 100, last: 60, after: 40 })
  const y = count([level(1, 900), total(1, 900)])
  const z = count([total(0, 1000)])
  assert.deepEqual(z, { depth: 0, total: 1000, last: null, after: null })
  assert.deepEqual(nodeSummary([x, y, z]), { searches: 3, completed: 2, withoutDepth: 1,
    totalNodes: 1000, lastNodes: 960, afterNodes: 40, share: 0.04, percent: 4 })
  assert.equal(nodeSummary([z]).percent, null)
})

test('somma separata per versione e celle vuote in assenza di profondità', () => {
  const rows = [
    { version: 'stabile', instance: 1, localId: 1, opening: 1, ply: 9, ...count([level(1, 75), total(1, 100)]) },
    { version: 'scudo', instance: 2, localId: 1, opening: 1, ply: 9, ...count([total(0, 51)]) }
  ]
  const { nodes, nodesCsv, nodesMarkdown } = nodeReport(rows)
  assert.equal(nodes.stabile.percent, 25)
  assert.equal(nodes.scudo.withoutDepth, 1)
  assert.match(nodesMarkdown, /25,0000%/)
  assert.match(nodesCsv, /scudo,2,1,1,9,0,51,,\n$/)
})

test('rifiuta livelli mancanti, non cumulativi o oltre il totale e modalità diverse', () => {
  const bad = [
    [level(1, 20), total(2, 40)],
    [level(1, 20), level(2, 19), total(2, 40)],
    [level(1, 42), total(1, 40)],
    [level(1, 40), total(1, 40).replace('PVS', 'AlphaBeta')],
    [level(1, 40), total(1, 40).replace('125829120', '1000')],
    ['info string profile attivo', total(0, 100)]
  ]
  for (const lines of bad) assert.throws(() => count(lines), assert.AssertionError)
})
