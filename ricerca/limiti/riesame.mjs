import assert from 'node:assert/strict'
import { json } from '../qualita/base.mjs'
import { read, sample, save, text } from './base.mjs'
import { collect } from './banco.mjs'
import { analyze, tables } from './analisi.mjs'

const mode = process.argv[2]
assert(process.argv.length === 3 && ['salva', 'verifica'].includes(mode))
const { rows, children } = await collect()
const report = await analyze(rows, children, sample)
const { markdown, csv } = tables(report)
const timings = rows => {
  const sums = field => rows.reduce((s, row) => s + row[field], 0)
  const stable = sums('nsA'), observed = sums('nsObserved')
  return { n: rows.length, stable, observed, percent: 100 * (observed / stable - 1) }
}
const counts = {
  head: read('misure.json').head,
  searches: read('misure.json').count,
  forced: read('giudice.json').count,
  equalTraces: rows.length,
  completedLevels: rows.reduce((s, row) => s + row.depth, 0),
  completedRootCalls: rows.reduce((s, row) => s + row.completed, 0),
  interruptedAtRoot: rows.filter(r => r.pending).length,
  timesNs: timings(rows),
  stableFirst: timings(rows.filter(r => r.first === 'stabile')),
  observedFirst: timings(rows.filter(r => r.first === 'osservato'))
}
assert.equal(counts.searches, 800)
assert.equal(counts.forced, 2 * report.changed)
const changes = report.rows.filter(r => r.a !== r.b)
const data = { 'controlli.json': json(counts), 'risultati.json': json(report),
  'cambi.json': json(changes), 'posizioni.csv': csv, 'risultati.md': markdown }
for (const [file, value] of Object.entries(data)) {
  if (mode === 'salva') save(file, value)
  assert.equal(text(file), value, file)
}
console.log(counts)
console.log('Favorevoli', report.favorable, 'sfavorevoli', report.unfavorable, 'neutri', report.neutral,
  'incerti', report.uncertain, 'saldo', report.net, 'per 100', report.delta, 'peggiore per 100', report.worst)
console.log('Concordanza tattica', report.tactical, 'segnale', report.verdict)
