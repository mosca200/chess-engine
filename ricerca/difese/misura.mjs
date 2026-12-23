import assert from 'node:assert/strict'
import { appendFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { session } from '../misure/sessione.mjs'
import { expected, hash, json, root } from './piano.mjs'
import { frozen } from './protocollo.mjs'

const id = process.argv[2]
const { dir, manifestHash, config, plan, positions, validate } = frozen(id, true)
const exe = join(root, 'build/motore.exe')
const report = join(dir, 'raccolta.json')
const status = { manifestHash, start: new Date().toISOString(), ok: false, completed: {}, sha256: {}, greetings: {} }
writeFileSync(report, json(status), { flag: 'wx' })
console.log(id, manifestHash, expected)
const anomalies = []
let engine, trial, phase
async function collect(key) {
  phase = key
  const trace = key === 'tracce'
  const path = join(dir, key + '.jsonl.gz')
  writeFileSync(path, '', { flag: 'wx' })
  let raw = []
  function flush() {
    if (raw.length) appendFileSync(path, gzipSync(raw.join('\n') + '\n'))
    raw = []
  }
  status.completed[key] = 0
  try {
    for (const item of plan[key]) {
      trial = { ...item }
      await engine.search(positions.get(trial.id).fen, trial)
      // bestmove e la barriera readyok sono arrivati. Nessun accesso al
      // disco tra go e bestmove. Le tracce usano un processo successivo.
      validate(trial, trace)
      raw.push(JSON.stringify(trial))
      const n = ++status.completed[key]
      if (trace && n % 32 === 0) flush()
      if (n % (trace ? 160 : 320) === 0) console.log(key, n, '/', plan[key].length)
    }
  } finally {
    flush()
    status.sha256[key] = hash(path)
  }
}
try {
  const options = { u3: true, confirmation: true, defense: true }
  engine = session(exe)
  status.greetings.misure = await engine.init(options)
  await collect('riscaldamento')
  status.startTiming = new Date().toISOString()
  await collect('misure')
  await engine.quit()
  status.endTiming = new Date().toISOString()
  console.log('Misure complete, inizio tracce separate')
  assert.equal(hash(exe), config.binary)
  engine = session(exe)
  status.greetings.tracce = await engine.init({ ...options, trace: true })
  await collect('tracce')
  await engine.quit()
  assert.equal(hash(exe), config.binary)
  assert.deepEqual(status.completed, expected)
  status.ok = true
} catch (error) {
  anomalies.push({ phase, fen: positions.get(trial?.id)?.fen, trial, last: engine?.abort(), error: error.stack })
  console.error(error.message)
  process.exitCode = 1
} finally {
  status.end = new Date().toISOString()
  writeFileSync(join(dir, 'anomalie.json'), json(anomalies), { flag: 'wx' })
  writeFileSync(report, json(status))
  console.log(id, status.ok ? 'OK' : 'ERRORE', status.completed)
}
