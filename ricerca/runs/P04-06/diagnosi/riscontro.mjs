import assert from 'node:assert/strict'
import { json } from '../../../qualita/base.mjs'
import { read, save, text, path } from '../../../duello/base.mjs'
import { verify } from '../../../duello/congela.mjs'
import { analyze, tables } from '../../../duello/statistiche.mjs'
import { verifyInvalid } from './flussi-diagnosi.mjs'
import { timing } from './tempi-diagnosi.mjs'
import { pauses } from './pause.mjs'

// Il controllo preregistrato si arresta al primo timeout. Questa verifica
// successiva descrive esclusivamente la serie respinta, senza rigiocarla.
const mode = process.argv[2]
assert(process.argv.length === 3 && ['salva', 'verifica'].includes(mode))
const book = verify()
const gaps = pauses(book)
const { invalid, incidents, games, audits, nodes, nodesCsv, nodesMarkdown } = verifyInvalid(book)
assert.equal(invalid, true)
assert.deepEqual(incidents.map(x => x.instance), gaps.rejected)
assert.equal(audits.length, 8)
assert(audits.every(a => a.head === '86e17d915d43a9aa586da2488f8bf6306dee5be8'))
const schedule = read('calendario.json')
assert.equal(games.length, schedule.length)
for (const [i, g] of games.entries()) {
  const opening = book[g.opening - 1]
  const actual = { ...g, block: opening.block, family: opening.family, group: (g.opening - 1) % 4 }
  for (const [k, value] of Object.entries(schedule[i])) assert.equal(actual[k], value, i + ' ' + k)
}
const performance = timing(games)
assert.equal(performance.valid, false)
for (const [i, incident] of incidents.entries()) {
  const t = performance.timeouts[i]
  for (const k of ['id', 'instance', 'localId', 'engine', 'move', 'overrunMs', 'recorded'])
    assert.equal(t[k], incident[k])
}
// I totali e il ricampionamento sono puramente descrittivi e includono
// tutti i risultati assegnati dall'arbitro. Il verdetto tecnico prevale.
const raw = analyze(games, book)
const r = { ...raw, valid: false, verdict: 'confronto tecnicamente non valido' }
const { markdown, pairsCsv, bootstrapCsv } = tables(r)
const note = '# Serie tecnicamente non valida · dati grezzi\n\n' +
  'Tutti i 384 esiti ufficiali, incluse due sconfitte per tempo. I calcoli documentano il campione respinto. ' +
  'Gli intervalli non consentono di stabilire un vantaggio di forza. [Rapporto](../RAPPORTO.md)\n\n'
const data = { 'grezzi.json': json(r), 'tempi.json': json(performance), 'pause.json': json(gaps),
  'controlli.json': json({ valid: false, incidents, audits }), 'partite.json': json(games),
  'grezzi.md': note + markdown, 'coppie.csv': pairsCsv, 'bootstrap.csv': bootstrapCsv,
  'nodi.json': json(nodes), 'nodi.csv': nodesCsv, 'nodi.md': note + nodesMarkdown }
for (const [file, value] of Object.entries(data)) {
  const name = 'diagnosi/' + file
  if (mode === 'salva') save(name, value)
  assert.equal(text(path(name)), value, name)
}
const sum = key => audits.reduce((s, a) => s + a[key], 0)
console.log(r.verdict, 'istanze respinte', gaps.rejected, 'distanza avvisi in µs', gaps.distanceUs)
console.log('Serie', audits[0].head, 'partite', games.length, 'aperture', r.pairs.length,
  'mosse fuori libro', sum('moves'), 'avvisi PV Stockfish', sum('pvWarnings'))
for (const name of ['stabile', 'scudo']) {
  const g = r[name]
  console.log(name, 'V P S', g.wins, g.draws, g.losses, 'punti grezzi', g.points, 'percentuale', g.percent)
  console.log('Nodi', nodes[name])
}
console.log('Differenza grezza in punti percentuali', r.difference)
console.log('Durata ms', performance.wallMs, 'arbitri', performance.overlapMs,
  'PGN a otto', performance.pgn.overlapMs, 'tracce a otto', performance.trace.overlapMs,
  'partite/min', performance.gamesPerMinute, 'avvisi di carico', performance.load.flags.length)
