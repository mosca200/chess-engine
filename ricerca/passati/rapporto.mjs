import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { hashes } from '../build-tools/provenienza.mjs'
import { json } from '../qualita/base.mjs'
import { check, dir, path, read } from './base.mjs'
import { diagnostic, diagnosticText } from './diagnosi.mjs'
import { pilot } from './partite.mjs'
import { pilotText } from './riepilogo.mjs'
import { admissible } from './statistiche.mjs'

const action = process.argv[2]
assert(process.argv.length === 3 && ['crea', 'verifica'].includes(action))
assert(!existsSync(path('errore.json')))
const seal = check(), timed = read('misure.json'), played = read('pilota.json')
assert(seal.time <= timed.start && timed.start < timed.end && timed.end <= played.start && played.start < played.end)
assert.equal(played.head, timed.head)
const { stats, csv } = await diagnostic()
const results = pilot()
const validPairs = results.pairs.length
const suite = read('suite/verifica.json').ok
const faults = results.games.filter(g => g.minMs < 0).length
const eligible = admissible(suite, stats.within, validPairs, faults)
const verdict = { suite, cost: stats.cost, within: stats.within, validPairs, faults, eligible }
const outputs = {
  'ricerche.csv': csv,
  'diagnosi.md': diagnosticText(stats),
  'pilota.md': pilotText(results),
  'risultati.json': json({ verdict, stats, results })
}
const names = ['piano.json', 'aperture.pgn', 'riferimento.json', 'congelamento.json', 'calendario.json',
  'misure.json', 'misure.jsonl.gz', 'pilota.json', ...Object.keys(played.files)]
for (const test of ['suite', 'suite-iniziale'])
  for (const name of readdirSync(path(test))) names.push(test + '/' + name)
const manifest = hashes(dir, names)
for (const [name, content] of Object.entries(outputs))
  manifest[name] = createHash('sha256').update(content).digest('hex')
outputs.SHA256SUMS = Object.keys(manifest).sort().map(name => manifest[name] + '  ' + name + '\n').join('')

if (action === 'crea') {
  for (const name of Object.keys(outputs)) assert(!existsSync(path(name)), name)
  for (const [name, text] of Object.entries(outputs)) writeFileSync(path(name), text, { flag: 'wx' })
}
for (const [name, text] of Object.entries(outputs))
  assert(readFileSync(path(name)).equals(Buffer.from(text)), 'Contenuto discordante ' + name)

console.log(action, 'senza eseguibili, hash verificati', Object.keys(manifest).length)
console.log(verdict)
console.log('PGN', results.n, 'V/P/S', results.wins, results.draws, results.losses,
  'punti %', results.percent, 'IC', results.ci, 'coppie', results.distribution)
console.log('Finali', results.reasons, 'mosse PVS', results.moves, 'avvisi', results.warnings.length)
