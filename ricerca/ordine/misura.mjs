import assert from 'node:assert/strict'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { cpus, release, totalmem } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { hash, root } from '../misure/piano.mjs'
import { session } from '../misure/sessione.mjs'
import { prepare, runs } from './protocollo.mjs'

const suite = readdirSync(runs).filter(name => /^\d{8}T\d{9}Z-T03-02$/.test(name)).sort().at(-1)
const { config, plan, positions, validate } = prepare(suite, true)
const exe = join(root, 'build/motore.exe')
const start = new Date().toISOString()
const id = start.replaceAll(/[-:.]/g, '') + '-T03-02-d4'
const dir = join(runs, id)
mkdirSync(dir)
const save = (name, value) => writeFileSync(join(dir, name), JSON.stringify(value, null, 2) + '\n')
const scripts = ['ordine/misura', 'ordine/protocollo', 'misure/piano', 'misure/controlli', 'misure/sessione', 'misure/verifica']
  .map(s => s + '.mjs')
save('manifest.json', {
  id, start, config, scripts: Object.fromEntries(scripts.map(s => [s, hash(join(root, s))])),
  environment: { os: process.platform, version: release(), arch: process.arch, cpu: cpus()[0].model.trim(),
    ram: totalmem(), node: process.version }
})
console.log(id, config.expected)
const status = { ok: false, completed: {}, sha256: {}, greetings: {} }
const anomalies = []
let engine, trial, phase
async function collect(key) {
  phase = key
  const trace = key === 'tracce'
  const raw = []
  try {
    for (const item of plan[key]) {
      trial = { ...item }
      await engine.search(positions.get(trial.id).fen, trial)
      // Il timer è già fermo quando si esegue il primo controllo.
      validate(trial, trace)
      raw.push(JSON.stringify(trial))
      if (raw.length % 320 === 0) console.log(key, raw.length, '/', plan[key].length)
    }
  } finally {
    const file = join(dir, key + '.jsonl.gz')
    writeFileSync(file, gzipSync(raw.join('\n') + '\n'))
    status.sha256[key] = hash(file)
    status.completed[key] = raw.length
  }
}
try {
  engine = session(exe)
  status.greetings.misure = await engine.init({ u3: true, confirmation: true })
  await collect('riscaldamento')
  await collect('misure')
  await engine.quit()
  status.endTiming = new Date().toISOString()
  console.log('Misure complete, inizio delle tracce separate')
  assert.equal(hash(exe), config.binary)
  engine = session(exe)
  status.greetings.tracce = await engine.init({ u3: true, confirmation: true, trace: true })
  await collect('tracce')
  await engine.quit()
  assert.equal(hash(exe), config.binary)
  assert.deepEqual(status.completed, config.expected)
  status.ok = true
} catch (error) {
  anomalies.push({ phase, fen: positions.get(trial?.id)?.fen, trial, previous: error.previous,
    last: engine?.abort(), error: error.stack })
  console.error(error.message)
  process.exitCode = 1
} finally {
  status.end = new Date().toISOString()
  save('anomalie.json', anomalies)
  save('raccolta.json', status)
  console.log(id, status.ok ? 'OK' : 'ERRORE', status.completed)
}
