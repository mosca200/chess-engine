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
const admission = read('ammissione.json')
assert(admission.admitted && read('costo.json').within)
assert.equal(admission.measurements, read('misure.json').head)
const { games, audits } = verifyFlows(book)
const performance = timing(games)
const result = analyze(games, book)
const { markdown, pairsCsv, bootstrapCsv } = tables(result)
const data = { 'pilota.json': json(result), 'tempi.json': json(performance), 'controlli.json': json(audits),
  'partite.json': json(games), 'pilota.md': markdown, 'coppie.csv': pairsCsv, 'bootstrap.csv': bootstrapCsv }
for (const [file, value] of Object.entries(data)) {
  if (mode === 'salva') save(file, value)
  assert.equal(text(path(file)), value, file)
}
console.log('Serie', audits[0].head, 'partite', games.length, 'coppie', result.pairs.length,
  'mosse fuori libro', audits.reduce((s, a) => s + a.moves, 0))
console.log('V P S', result.wins, result.draws, result.losses, 'punti', result.points,
  'percentuale', result.percent, 'intervallo', result.ci)
console.log('Durata ms', performance.wallMs, 'in comune', performance.overlapMs,
  'PGN a quattro', performance.pgn.overlapMs, 'partite/min', performance.gamesPerMinute,
  'avvisi di carico', performance.load.flags.length)
