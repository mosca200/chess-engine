import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { hashes } from '../build-tools/provenienza.mjs'
import { json } from '../qualita/base.mjs'
import { dir, path, read } from './base.mjs'
import { measure } from './misure.mjs'
import { analyzeCases } from './casi.mjs'
import { diagnostic, diagnosticText } from './costo.mjs'

const action = process.argv[2]
assert(process.argv.length === 3 && ['crea', 'verifica'].includes(action))
const seal = read('congelamento.json'), log = read('misure.json')
assert.equal(log.head, '5012c542e68ae93ee76ee64e1d82e20abc9bdbaf')
assert(seal.time <= log.start && log.start < log.end)
const entries = await measure()
const { rows, defenses, markdown } = analyzeCases(entries.slice(4, 34))
const { stats, csv } = await diagnostic(entries.slice(34).map(({ key, summary }) => ({ ...key, ...summary })))
const result = { seal: log.head, candidate: seal.head, defenses, rows, ...stats }
const output = {
  'risultati.json': json(result),
  'regressioni.md': markdown,
  'costo.md': diagnosticText(stats),
  'ricerche.csv': csv
}
const files = hashes(dir, [...Object.keys(seal.files), 'congelamento.json', 'preparazione.log',
  'misure.json', 'misure.jsonl.gz', 'acquisizione.log'])
for (const [file, s] of Object.entries(output))
  files[file] = createHash('sha256').update(s).digest('hex')
output.SHA256SUMS = Object.keys(files).sort().map(f => files[f] + '  ' + f + '\n').join('')

if (action === 'crea') {
  for (const f of Object.keys(output)) assert(!existsSync(path(f)), f)
  for (const [file, s] of Object.entries(output)) writeFileSync(path(file), s, { flag: 'wx' })
}
for (const [f, s] of Object.entries(output)) assert(readFileSync(path(f)).equals(Buffer.from(s)), f)
console.log(action, 'offline, impronte', Object.keys(files).length, 'ricerche', entries.length)
console.log('Difese contro matto entro due mosse avversarie', defenses)
console.log('Costo %', stats.cost, 'entro il limite', stats.within)
for (const b of stats.blocks) {
  console.log(b.go, 'coppie', b.n, 'perse', b.lost.length, 'recuperate', b.gained.length)
  for (const role of ['riferimento', 'candidato']) {
    const m = b[role]
    console.log(role, 'ns', m.ns, 'visite', m.nodes, 'profondita', m.depth,
      'accordi', m.agreements, 'riserve', m.reserves, 'sforamenti', m.overruns)
  }
}
