import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { hashes } from '../build-tools/provenienza.mjs'
import { json } from '../qualita/base.mjs'
import { dir, path, read } from './base.mjs'
import { openings, sealed } from './aperture.mjs'
import { verifySeries } from './partite.mjs'
import { analyze } from './analisi.mjs'
import { overview, chart } from './tabelle.mjs'

const action = process.argv[2]
assert(process.argv.length === 3 && ['crea', 'verifica'].includes(action))
const book = openings()
const { games, audit, output } = verifySeries(book)
const report = analyze(games, book, audit, output)
const rows = ['coppia,famiglia,bianco,nero,punti,V,P,S,punti_cumulati,LL,LD,WL_DD,WD,WW,llr,limite']
for (const r of report.rows) rows.push([r.n, r.family, r.white, r.black, r.points, r.wins, r.draws, r.losses,
  r.total, ...r.counts, r.llr, r.boundary ?? ''].join(','))
const files = {
  'risultati.json': json(report), 'andamento.csv': rows.join('\n') + '\n',
  'risultati.md': overview(report), 'llr.svg': chart(report)
}
const manifest = hashes(dir, [...sealed, 'congelamento.json', 'serie.json', ...Object.keys(read('serie.json').files)])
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
console.log('Pentanomiale', report.distribution, 'LLR', report.llr, 'soglie ±', report.limit)
console.log('Arresto', audit.stop, 'selezione', report.verdict)
console.log('Finali', report.reasons, 'mosse PVS', audit.moves, 'avvisi', audit.warnings.length)
console.log('Famiglie', report.families.length, 'riepiloghi confrontati', report.printed.length)
