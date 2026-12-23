import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { hash, root } from '../misure/piano.mjs'
import { session } from '../misure/sessione.mjs'
import { diagnoseConfirmation } from '../ordine/conferma.mjs'
import { checkBuild } from './build.mjs'
import { expected, frozen, json } from './protocollo.mjs'

const id = process.argv[2]
const { dir, manifestHash, manifest, plan, positions, validate } = frozen(id)
const { build } = manifest
assert.deepEqual(checkBuild(build.suite), build)
const exe = join(root, 'build/motore.exe')
const status = { manifestHash, start: new Date().toISOString(), ok: false, completed: {}, sha256: {}, greetings: {} }
// La creazione esclusiva impedisce di ripartire dallo stesso manifesto dopo un arresto.
const report = join(dir, 'raccolta.json')
writeFileSync(report, json(status), { flag: 'wx' })
console.log(id, manifestHash, expected)
const anomalies = []
let engine, trial, phase
async function collect(key) {
  phase = key
  const trace = key === 'tracce'
  const raw = []
  let previous
  try {
    for (const item of plan[key]) {
      trial = { ...item }
      const position = positions.get(item.id)
      await engine.search(position.fen, trial)
      // L'orologio è già fermo. Nessuna traccia nella fase cronometrata.
      const row = validate(trial, trace)
      if (trace) {
        if (row.mode === 'Soglia') previous = row
        else diagnoseConfirmation([position], [previous, row])
      }
      raw.push(JSON.stringify(trial))
      if (raw.length % 480 === 0) console.log(key, raw.length, '/', plan[key].length)
    }
  } finally {
    const file = join(dir, key + '.jsonl.gz')
    writeFileSync(file, gzipSync(raw.join('\n') + '\n'), { flag: 'wx' })
    status.sha256[key] = hash(file)
    status.completed[key] = raw.length
  }
}
try {
  engine = session(exe)
  status.greetings.misure = await engine.init({ u3: true, confirmation: true })
  await collect('riscaldamento')
  status.startTiming = new Date().toISOString()
  await collect('misure')
  await engine.quit()
  status.endTiming = new Date().toISOString()
  console.log('Misure complete, inizio delle tracce separate')
  assert.equal(hash(exe), build.binary)
  engine = session(exe)
  status.greetings.tracce = await engine.init({ u3: true, confirmation: true, trace: true })
  await collect('tracce')
  await engine.quit()
  assert.equal(hash(exe), build.binary)
  assert.deepEqual(status.completed, expected)
  status.ok = true
} catch (error) {
  anomalies.push({ phase, fen: positions.get(trial?.id)?.fen, trial, previous: error.previous,
    last: engine?.abort(), error: error.stack })
  console.error(error.message)
  process.exitCode = 1
} finally {
  status.end = new Date().toISOString()
  writeFileSync(join(dir, 'anomalie.json'), json(anomalies), { flag: 'wx' })
  writeFileSync(report, json(status))
  console.log(id, status.ok ? 'OK' : 'ERRORE', status.completed)
}
