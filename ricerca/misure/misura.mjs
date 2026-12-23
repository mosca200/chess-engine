import assert from 'node:assert/strict'
import { appendFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, release, totalmem } from 'node:os'
import { gzipSync } from 'node:zlib'
import { bootstrapSeed, hash, modes, root, sample, schedule, seed, warmup } from './piano.mjs'
import { session } from './sessione.mjs'
import { comparator, parse } from './controlli.mjs'

const runs = join(root, 'runs')
const exe = join(root, 'build/motore.exe')
const suite = readdirSync(runs).filter(name => /^\d{8}T\d{9}Z-T02-01B$/.test(name)).sort().at(-1)
assert.ok(suite, 'Eseguire verifica.ps1 prima della misura')
const readSuite = name => JSON.parse(readFileSync(join(runs, name, 'verifica.json')))
const verified = readSuite(suite)
const baseline = readSuite('20261223T212825939Z-T02-01B')
assert.ok(verified.ok && verified.tests.length === 5 && verified.tests.every(t => t.code === 0))
for (const [file, digest] of Object.entries(baseline.sha256)) {
  if (file.startsWith('build/')) continue
  assert.equal(verified.sha256[file], digest, file)
  assert.equal(hash(join(root, file)), digest, file)
}
const binary = hash(exe)
assert.equal(verified.sha256['build/motore.exe'], binary)
const { cases, sources } = sample()
const moveFile = join(runs, suite, 'generatore.jsonl')
const legal = new Map(readFileSync(moveFile, 'utf8').trim().split('\n').map(line => {
  const row = JSON.parse(line)
  return [row.fen, row.moves]
}))
const key = fen => fen.split(' ').slice(0, 4).join(' ')
const seen = new Set()
const excluded = { duplicate: [], terminal: [], uniqueMove: [] }
for (const p of cases) {
  // La suite confronta questi insiemi con chess.js. Le radici del pilota
  // contengono materiale sufficiente anche dopo una cattura e nessuna storia.
  p.legal = legal.get(p.fen)
  assert.ok(p.legal?.includes(p.reference), p.id)
  const fields = p.fen.split(' ')
  assert.ok((fields[0].match(/[pPrRqQ]/g) ?? []).length >= 2 && Number(fields[4]) < 150, p.id)
  p.terminal = p.legal.length === 0
  if (p.terminal) excluded.terminal.push(p.id)
  if (p.legal.length === 1) excluded.uniqueMove.push(p.id)
  if (seen.has(key(p.fen))) excluded.duplicate.push(p.id)
  seen.add(key(p.fen))
}
assert.deepEqual(excluded, { duplicate: [], terminal: [], uniqueMove: [] }, 'Campione diverso dal protocollo')
assert.ok(warmup.every(fen => !seen.has(key(fen))))
const plan = schedule(cases)
const positions = new Map(cases.map(p => [p.id, p]))
const start = new Date().toISOString()
const id = start.replaceAll(/[-:.]/g, '') + '-T02-01C'
const dir = join(runs, id)
mkdirSync(dir)
const save = (name, obj) => writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + '\n')
const scripts = Object.fromEntries(['misura', 'piano', 'sessione', 'controlli'].map(name =>
  [name + '.mjs', hash(join(root, 'misure', name + '.mjs'))]))
const manifest = {
  id, start, sourceCommit: '57d1db927f0fbacc5d54528f18218fbf6da71702',
  protocolCommit: '4ed5a663c60eed8a36dd5efaa7a48c7aa0548bfa',
  suite, binary, sources, scripts, moveFileHash: hash(moveFile),
  environment: { os: process.platform, version: release(), arch: process.arch, cpu: cpus()[0].model.trim(),
    ram: totalmem(), node: process.version, build: 'Release -O3 -DNDEBUG C++20', threads: 1,
    processes: 1, ttMiB: 120, coldGenerationPerGo: true, options: { SearchMode: modes } },
  seed, bootstrapSeed, resamples: 10000, warmup, warmupBudget: 'n4096',
  budgets: { n1024: 1, n4096: 1, t50: 3, t200: 3 }, expected: plan.length,
  clock: 'process.hrtime.bigint, go -> bestmove', excluded, cases
}
save('manifest.json', manifest)
console.log(id, cases.length, 'FEN', excluded, 'ricerche', plan.length)
const engine = session(exe)
const check = comparator()
const raw = join(dir, 'misure.jsonl.gz')
const anomalies = []
let trial, position, completed = 0, pending = ''
function flush() {
  if (pending) appendFileSync(raw, gzipSync(pending))
  pending = ''
}

try {
  const greeting = await engine.init()
  const preparation = []
  for (const [i, fen] of warmup.entries()) {
    position = { id: 'warmup-' + i, fen, legal: legal.get(fen), terminal: false }
    for (const mode of modes) {
      trial = { id: position.id, budget: manifest.warmupBudget, mode }
      await engine.search(fen, trial)
      check(parse(trial, position))
      preparation.push(trial)
    }
  }
  save('riscaldamento.json', { greeting, preparation })
  console.log('Riscaldamento completato')
  for (trial of plan) {
    position = positions.get(trial.id)
    await engine.search(position.fen, trial)
    const row = parse(trial, position)
    check(row)
    pending += JSON.stringify(trial) + '\n'
    completed++
    if (completed % 60 === 0) flush()
    if (completed % 240 === 0) console.log(new Date().toISOString(), completed, '/', plan.length)
  }
  await engine.quit()
  assert.equal(hash(exe), binary)
} catch (error) {
  anomalies.push({ message: error.message, fen: position?.fen, trial,
    previous: error.previous, lastExchange: engine.abort() })
  console.error(error.message)
  process.exitCode = 1
} finally {
  flush()
  save('anomalie.json', anomalies)
  save('raccolta.json', { completed, expected: plan.length, end: new Date().toISOString(),
    ok: !anomalies.length && completed === plan.length, sha256: completed ? hash(raw) : null })
  console.log(id, 'completate', completed, 'anomalie', anomalies.length)
}
