import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, root } from '../misure/piano.mjs'
import { summarize } from '../ordine/statistiche.mjs'
import { diagnoseConfirmation, renderConfirmation } from '../ordine/conferma.mjs'
import { digests, json, lines, loadRun, protocol } from './protocollo.mjs'
import { diagnostics, pairData } from './analisi.mjs'
import { render } from './rapporto.mjs'

const [id, flag] = process.argv.slice(2)
assert.ok(!flag || flag === '--verifica')
const run = loadRun(id)
const { dir, manifest, rows, traces, manifestHash } = run
const { cases } = manifest
const diagnosis = diagnoseConfirmation(cases, traces)
const byLength = {}
for (const group of ['breve', 'lunga']) {
  const part = cases.filter(p => p.group === group)
  const ids = new Set(part.map(p => p.id))
  byLength[group] = diagnoseConfirmation(part, traces.filter(t => ids.has(t.id))).data
}
const { data, positions, paired } = pairData(cases, rows, diagnosis)
const stats = summarize(cases, rows, protocol.bootstrapSeed, 'SogliaConferma')
const extra = diagnostics(data, stats.data, traces)
const coverage = {
  positions: cases.length, rotations: cases.length * 3, completed: rows.length, levels: rows.length * 4,
  pairedLevels: cases.length * 3 * 4, identicalPrefixLevels: cases.length * 3 * 3,
  traces: traces.length, reconciled: diagnosis.data.confirmed.count,
  wholeLevel: diagnosis.data.noIntervention, mismatches: 0, incomplete: 0
}
const analysis = digests(root, ['replica/analisi.mjs', 'replica/riepilogo.mjs', 'replica/rapporto.mjs',
  'ordine/statistiche.mjs', 'ordine/diagnosi.mjs', 'ordine/conferma.mjs', '../laboratorio/alberi.mjs'])
const results = {
  id, manifestHash, collectionHash: hash(join(dir, 'raccolta.json')), analysis, coverage, ...stats.data,
  diagnosis: diagnosis.data, byLength, ...extra
}
// Riusa anche gli esempi estremi di T03-02. La decisione ha qui un
// requisito aggiuntivo sulla dimensione e una stima separata per il tempo.
const detail = renderConfirmation(diagnosis, stats.data).split('## Criterio del direttore')
assert.equal(detail.length, 2)
const report = render(run, results, stats.markdown, detail[0])
const products = {
  'prima.jsonl': lines(diagnosis.before), 'dopo.jsonl': lines(diagnosis.after),
  'posizioni.csv': positions, 'coppie.csv': paired, 'risultati.json': json(results), 'risultati.md': report
}
for (const [file, value] of Object.entries(products)) {
  const path = join(dir, file)
  if (flag) assert(readFileSync(path).equals(Buffer.from(value)), 'Differenze in ' + file)
  else writeFileSync(path, value)
}
console.log(id, flag ? 'verificati 6 file byte per byte' : 'ricostruiti 6 file', coverage,
  stats.data.primary, extra.results[0].time[0], extra.results[0].minimum, extra.decision)
