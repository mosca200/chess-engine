import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus, totalmem, release } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { buildFile, hash, hashes, moduleTests, root, verifyBuild } from '../build-tools/provenienza.mjs'

const { values } = parseArgs({ options: { id: { type: 'string' }, tools: { type: 'string' } } })
const id = values.id ?? new Date().toISOString().replaceAll(/[-:.]/g, '') + '-suite'
assert.match(id, /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/, 'ID della suite non valido')
const build = verifyBuild(values.tools)
const run = join(root, 'runs', id)
mkdirSync(join(root, 'runs'), { recursive: true })
mkdirSync(run)
copyFileSync(buildFile, join(run, 'build.json'))
const start = performance.now()
const wall = () => Math.round(performance.now() - start)
const record = {
  id, node: process.version, os: process.platform, version: release(), arch: process.arch,
  cpu: cpus()[0].model, ram: totalmem(), threadsRicerca: 1, sha256: {}, tests: [], ok: false,
  buildHash: hash(join(run, 'build.json'))
}

function test(name, exe, args = []) {
  const t = wall()
  const p = spawnSync(exe, args, { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 60000, maxBuffer: 8 * 2 ** 20 })
  const log = ((p.stdout ?? '') + (p.stderr ?? '') + (p.error ? p.error.message + '\n' : '')).replaceAll('\r\n', '\n')
  writeFileSync(join(run, name + '.log'), log)
  record.tests.push({ name, ms: wall() - t, code: p.status, signal: p.signal })
  if (p.status !== 0 || p.error) {
    console.error(log)
    throw new Error('Test fallito ' + name)
  }
  console.log(name + ' (' + (wall() - t) + ' ms)\n' +
    (name === 'minimax' ? log.trim().split('\n').at(-1) : log.trim()))
}

const exe = name => join(root, 'build', name + '.exe')
console.log('Run ' + run)
try {
  const files = [
    'runs/P01-01-suite/generatore.jsonl', '../laboratorio/tattica/node_modules/chess.js/package.json',
    '../laboratorio/tattica/package-lock.json', '../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js',
    ...['breve', 'lunga'].map(group => '../laboratorio/risultati/sfida-' + group + '-4096.jsonl.gz')]
  const data = hashes(root, files)
  record.sha256 = { ...build.inputs, ...build.artifacts, ...data }
  test('regole', exe('regole'))
  test('generatore', process.execPath, ['tests/generatore.mjs', exe('regole'), run])
  test('minimax', exe('minimax'))
  test('controllo', exe('controllo'))
  test('protocollo', process.execPath, ['tests/uci.mjs', exe('motore'), run])
  for (const name of moduleTests(build.inputs)) test(name, exe(name))
  const uci = JSON.parse(readFileSync(join(run, 'uci.json')))
  const ms = uci.searches.filter(s => s.go === 'go movetime 1' && s.move !== '0000').map(s => s.wallMs)
  const timed = uci.searches.filter(s => s.go === 'go movetime 50' || s.go.startsWith('go wtime'))
  const range = ms => [Math.min(...ms), Math.max(...ms)]
  record.measurements = {
    ttBytes: uci.ttBytes, peakBytes: uci.peakBytes,
    minimumWallMs: range(ms), over1ms: ms.filter(t => t > 1).length,
    stopWallMs: range(uci.searches.filter(s => s.stop).map(s => s.stopMs)),
    timed: timed.map(({ go, wallMs, timeMs, nodes }) => ({ go, wallMs, timeMs, nodes }))
  }
  console.log(JSON.stringify(record.measurements))
  assert.deepEqual(verifyBuild(values.tools), build, 'Build cambiata durante le prove')
  assert.equal(hash(buildFile), record.buildHash, 'Registro di build cambiato durante le prove')
  assert.deepEqual(hashes(root, files), data, 'Dati di controllo cambiati durante le prove')
  record.ok = true
} catch (error) {
  record.error = error.message
  console.error(error.message)
  process.exitCode = 1
} finally {
  record.ms = wall()
  writeFileSync(join(run, 'verifica.json'), JSON.stringify(record, null, 2) + '\n')
  console.log((record.ok ? 'OK ' : 'ERRORE ') + record.ms + ' ms ' + id)
}
