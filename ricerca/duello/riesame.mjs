import assert from 'node:assert/strict'
import { json } from '../qualita/base.mjs'
import { path, read, save, text } from './base.mjs'
import { verify } from './congela.mjs'
import { verifyFlows } from './flussi.mjs'
import { timing } from './tempi.mjs'
import { analyze, tables } from './statistiche.mjs'

const mode = process.argv[2]
assert(process.argv.length === 3 && ['salva', 'verifica'].includes(mode))
const book = verify()
const { games, audits, nodes, nodesCsv, nodesMarkdown } = verifyFlows(book)
const schedule = read('calendario.json')
for (const [i, g] of games.entries()) {
  const opening = book[g.opening - 1]
  const actual = { ...g, block: opening.block, family: opening.family, group: (g.opening - 1) % 4 }
  for (const [k, value] of Object.entries(schedule[i])) assert.equal(actual[k], value, i + ' ' + k)
}
const performance = timing(games)
const result = analyze(games, book)
const { markdown, pairsCsv, bootstrapCsv } = tables(result)
const data = { 'risultati.json': json(result), 'tempi.json': json(performance), 'controlli.json': json(audits),
  'partite.json': json(games), 'risultati.md': markdown, 'coppie.csv': pairsCsv, 'bootstrap.csv': bootstrapCsv,
  'nodi.json': json(nodes), 'nodi.csv': nodesCsv, 'nodi.md': nodesMarkdown }
for (const [file, value] of Object.entries(data)) {
  if (mode === 'salva') save(file, value)
  assert.equal(text(path(file)), value, file)
}
const sum = key => audits.reduce((s, a) => s + a[key], 0)
console.log('Serie', audits[0].head, 'partite', games.length, 'aperture', result.pairs.length,
  'mosse fuori libro', sum('moves'), 'avvisi PV Stockfish', sum('pvWarnings'))
for (const name of ['stabile', 'scudo']) {
  const r = result[name]
  console.log(name, 'V P S', r.wins, r.draws, r.losses, 'punti', r.points, 'percentuale', r.percent, 'IC', r.ci)
  console.log('Nodi', nodes[name])
}
console.log('Differenza in punti percentuali', result.difference, 'IC', result.ci, result.verdict)
console.log('Durata ms', performance.wallMs, 'arbitri', performance.overlapMs,
  'PGN a otto', performance.pgn.overlapMs, 'tracce a otto', performance.trace.overlapMs,
  'partite/min', performance.gamesPerMinute, 'avvisi di carico', performance.load.flags.length)
