import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { hashes } from '../build-tools/provenienza.mjs'
import { json } from '../qualita/base.mjs'
import { verifySeries } from '../selezione/partite.mjs'
import * as settings from './base.mjs'
import { openings, sealed } from './aperture.mjs'
import { analyze } from './statistiche.mjs'
import { chart, overview } from './tabelle.mjs'

// I riepiloghi di fastchess sono un controllo dopo la fine della serie.
// Ogni 2 coppie si confrontano i conteggi cumulativi e le cinque celle.
function checkReports(output, games) {
  const reports = output.split('\n').filter(s => /^(Games: |Ptnml\(0-2\): )/.test(s))
  assert.equal(reports.length, games.length / 2)
  assert(!/^LLR:/m.test(output) && /^Finished match$/m.test(output))
  const penta = [0, 0, 0, 0, 0]
  let wins = 0, losses = 0, draws = 0
  for (const [i, g] of games.entries()) {
    if (g.points === 1) wins++
    else if (g.points === 0) losses++
    else { assert.equal(g.points, 0.5); draws++ }
    if (i % 2) penta[2 * (g.points + games[i - 1].points)]++
    if ((i + 1) % 4) continue
    const index = (i + 1) / 2
    const m = reports[index - 2].match(/^Games: (\d+), Wins: (\d+), Losses: (\d+), Draws: (\d+), Points: ([\d.]+)/)
    assert.deepEqual(m.slice(1).map(Number), [i + 1, wins, losses, draws, wins + draws / 2])
    assert.deepEqual(JSON.parse(reports[index - 1].match(/\[[^\]]+\]/)[0]), penta)
  }
  return reports.length / 2
}

function checked(book, settings, seal) {
  const { games, audit, output } = verifySeries(book, settings)
  assert.equal(audit.head, seal)
  assert.equal(audit.stop, 'completed')
  assert.equal(games.length, settings.plan.rounds * 2)
  assert.equal(audit.stderr, '')
  assert.deepEqual(audit.warnings, [])
  assert(audit.minMs > 0 && audit.wallMs > 0)
  audit.plies = games.reduce((sum, g) => sum + g.plies, 0)
  audit.bookPlies = 2 * book.reduce((sum, r) => sum + r.moves.length, 0)
  assert.equal(audit.plies, audit.bookPlies + audit.moves)
  audit.summaries = checkReports(output, games)
  audit.reasons = Object.fromEntries(Object.entries(Object.groupBy(games, g => g.reason))
    .map(([reason, group]) => [reason, group.length]))
  return { games, audit }
}

// Entrambe le prove usano la stessa verifica di integrità e lo stesso formato.
export function recalculate({ settings, seal, openings, sealed, analyze, label }) {
  const { dir, plan, path, read } = settings
  const action = process.argv[2]
  assert(process.argv.length === 3 && ['crea', 'verifica'].includes(action))
  const book = openings()
  const { games, audit } = checked(book, settings, seal)
  const report = { audit, ...analyze(games, book), games }
  const { bootstrap: b } = report

  const samples = ['campione,mezzi_punti,punti,percentuale']
  for (const [i, n] of b.halfPoints.entries())
    samples.push([i + 1, n, n / 2, 100 * (n / 2) / report.n].join(','))
  const pairs = ['coppia,blocco,famiglia,bianco,nero,punti']
  for (const p of report.pairs)
    pairs.push([p.opening, book[p.opening - 1].block, p.family, p.white, p.black, p.points].join(','))
  const files = {
    'risultati.json': json(report), 'risultati.md': overview(report, plan, label),
    'famiglie.svg': chart(report, plan, label), 'coppie.csv': pairs.join('\n') + '\n',
    'bootstrap.csv': samples.join('\n') + '\n'
  }

  const manifest = hashes(dir, [...sealed, 'congelamento.json', 'preparazione.log', 'serie.json',
    'acquisizione.log', ...Object.keys(read('serie.json').files)])
  for (const [name, content] of Object.entries(files))
    manifest[name] = createHash('sha256').update(content).digest('hex')
  files.SHA256SUMS = Object.keys(manifest).sort().map(name => manifest[name] + '  ' + name + '\n').join('')

  if (action === 'crea') {
    for (const name of Object.keys(files)) assert(!existsSync(path(name)), name)
    for (const [name, text] of Object.entries(files)) writeFileSync(path(name), text, { flag: 'wx' })
  }
  for (const [name, text] of Object.entries(files))
    assert(readFileSync(path(name)).equals(Buffer.from(text)), 'Contenuto discordante ' + name)

  console.log(action, 'offline, impronte verificate', Object.keys(manifest).length)
  console.log('PGN', report.n, 'V/P/S', report.wins, report.draws, report.losses, 'punti', report.points)
  console.log('Risultato %', report.percent, 'IC 95%', report.ci, label.toLowerCase(), report.verdict)
  console.log('Ranghi', b.ranks, 'mezzi punti', b.boundsHalfPoints, 'campioni', b.samples)
  console.log('Coppie per punteggio', report.distribution, 'riepiloghi', audit.summaries)
  console.log('Finali', audit.reasons, 'mosse PVS', audit.moves, 'avvisi', audit.warnings.length)
  console.log('Durata ms', audit.wallMs, 'residuo minimo ms', audit.minMs, 'fine', audit.stop)
}

if (import.meta.main) recalculate({ settings, openings, sealed, analyze,
  seal: 'e9b1f835ed9098a53875f85622b5c476874d8564', label: 'Conferma' })
