import assert from 'node:assert/strict'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { cpus, release, totalmem } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { expected, flatten, hash, json, lines, prepare, runs } from './piano.mjs'
import { frozen } from './protocollo.mjs'

const [existing, flag] = process.argv.slice(2)
assert.ok(!existing || flag === '--verifica')
let id = existing
if (!existing) {
  const suite = readdirSync(runs).filter(s => /^\d{8}T\d{9}Z-T03-04$/.test(s)).sort().at(-1)
  const { config, plan } = prepare(suite, true)
  id = new Date().toISOString().replaceAll(/[-:.]/g, '') + '-T03-04-d4'
  const dir = join(runs, id)
  mkdirSync(dir)
  const save = (name, data) => writeFileSync(join(dir, name), data, { flag: 'wx' })
  save('calendario.jsonl.gz', gzipSync(lines(flatten(plan))))
  save('manifest.json', json({
    id, config, calendarHash: hash(join(dir, 'calendario.jsonl.gz')),
    environment: { os: process.platform, version: release(), arch: process.arch, cpu: cpus()[0].model.trim(),
      ram: totalmem(), node: process.version },
    frozen: new Date().toISOString()
  }))
  save('manifest.sha256', hash(join(dir, 'manifest.json')) + '  manifest.json\n')
}
const run = frozen(id)
console.log(id, existing ? 'verificato' : 'congelato', run.manifestHash, expected)
console.log('Calendario', run.manifest.calendarHash, '320 FEN, 16 posti e 12 precedenze distinte per FEN')
