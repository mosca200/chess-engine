import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { cpus, release, totalmem } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { hash, root } from '../misure/piano.mjs'
import { checkBuild, compareLegal } from './build.mjs'
import { extract } from './campione.mjs'
import { archives, calendar, digests, flatten, frozen, json, lines, protocol, runs, scripts } from './protocollo.mjs'

const [existing, flag] = process.argv.slice(2)
assert.ok(!existing || flag === '--verifica')
const result = await extract()
const { sampling, history, exclusions, cases, preparation } = result
let id = existing
if (!existing) {
  const build = checkBuild()
  const generator = compareLegal([...cases, ...preparation])
  const plan = calendar(cases, preparation)
  id = new Date().toISOString().replaceAll(/[-:.]/g, '') + '-T03-03-d4'
  const dir = join(runs, id)
  mkdirSync(dir)
  const save = (name, value) => writeFileSync(join(dir, name), value, { flag: 'wx' })
  save('campione.json', json(sampling))
  for (const [name, list] of Object.entries({ storico: history, esclusioni: exclusions, generatore: generator,
    calendario: flatten(plan) })) save(name + '.jsonl.gz', gzipSync(lines(list)))
  const manifest = {
    id, build, protocol, scripts: digests(root, scripts), sha256: digests(dir, archives),
    environment: { os: process.platform, version: release(), arch: process.arch, cpu: cpus()[0].model.trim(),
      ram: totalmem(), node: process.version },
    frozen: new Date().toISOString(), preparation, cases
  }
  save('manifest.json', json(manifest))
  save('manifest.sha256', hash(join(dir, 'manifest.json')) + '  manifest.json\n')
}
const run = frozen(id)
assert.deepEqual(run.sampling, sampling)
assert.deepEqual(run.history, history)
assert.deepEqual(run.exclusions, exclusions)
assert.deepEqual(run.manifest.cases, cases)
assert.deepEqual(run.manifest.preparation, preparation)
console.log(id, existing ? 'estrazione verificata' : 'campione congelato', run.manifestHash)
console.log('Storico', history.length, 'bacino', sampling.pool, 'esaminate', sampling.examined,
  'escluse', exclusions.length, 'sovrapposizioni', sampling.overlaps)
console.log('Brevi', sampling.breve.n, 'lunghe', sampling.lunga.n, 'mosse concordi', sampling.legalMoves, protocol.expected)
