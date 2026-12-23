import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { codes, digests, hash, json, read, runs } from './piano.mjs'
import { loadRun } from './protocollo.mjs'
import { diagnostics, pairedFiles } from './coppie.mjs'
import { organize, summarize } from './statistiche.mjs'
import { render } from './rapporto.mjs'

const [id, flag] = process.argv.slice(2)
assert(!flag || flag === '--verifica')
const diag = diagnostics()
const run = await loadRun(id, diag.add)
const { dir, config, rows, status, manifestHash } = run
const data = organize(config.cases, rows)
const checks = read(join(dir, 'legali.json'))
const suite = read(join(runs, config.suite, 'verifica.json'))
assert.equal(checks.id, id)
assert.equal(checks.version, '1.4.0')
assert.equal(checks.moduleHash, suite.sha256['../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js'])
assert.equal(checks.tracesHash, status.sha256.tracce)
assert.equal(checks.differences, 0)
assert.equal(checks.coverage.traces, status.completed.tracce)
const entries = [...diag.records.values()]
const sum = k => entries.reduce((s, item) => s + item.total[k], 0)
assert.equal(checks.coverage.children, sum('calls'))
assert.equal(checks.coverage.offers, sum('ordered'))
assert.equal(checks.coverage.illegal, sum('illegal'))
assert.equal(checks.coverage.legal, sum('ordered') - sum('illegal'))
assert.equal(checks.coverage.changes, sum('changed'))

const stats = summarize(data, true)
const { byCode, extremes } = diag.finish(data, stats)
const coverage = {
  positions: data.length, completed: rows.length, traces: status.completed.tracce, rotations: data.length * codes.length,
  precedences: data.length * 12, levels: rows.length * 4, pairedLevels: data.length * 4 * 4,
  samePrefix: data.length * 4 * 2 * 3, historical: data.length * 2 * 4, incomplete: 0, mismatches: 0
}
const analysis = digests(['difese/tracce', 'difese/legali', 'difese/coppie', 'difese/statistiche',
  'difese/rapporto', 'difese/riepilogo'])
const result = { id, manifestHash, collectionHash: hash(join(dir, 'raccolta.json')),
  analysis, coverage, checks, ...stats, diagnosis: byCode }
const products = {
  ...pairedFiles(data, diag.records), 'estremi.json': json(extremes), 'risultati.json': json(result),
  'risultati.md': render(run, result, extremes)
}
for (const [file, value] of Object.entries(products)) {
  const path = join(dir, file)
  if (flag) assert(readFileSync(path).equals(Buffer.from(value)), 'Differenze in ' + file)
  else writeFileSync(path, value)
}
console.log(id, flag ? 'verificati 6 file byte per byte' : 'ricostruiti 6 file', coverage, stats.decision)
for (const c of stats.groups.totale.comparisons) {
  console.log(c.a, c.b, 'visite', c.d4.total, c.d4.estimate, c.d4.ci95,
    'tempo', c.wallMs.total, c.wallMs.estimate, c.wallMs.ci95)
}
console.log('Differenza in punti percentuali', stats.groups.totale.contrast.d4)
