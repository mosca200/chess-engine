import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { cpus, totalmem, release } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const id = new Date().toISOString().replaceAll(/[-:.]/g, '') + '-T03-02'
const run = join(root, 'runs', id)
mkdirSync(run, { recursive: true })
const start = performance.now()
const wall = () => Math.round(performance.now() - start)
const record = {
  id, node: process.version, os: process.platform, version: release(), arch: process.arch,
  cpu: cpus()[0].model, ram: totalmem(), threadsRicerca: 1, sha256: {}, tests: [], ok: false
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
  const files = ['CMakeLists.txt', 'compila.ps1', 'toolchain.ps1', 'verifica.ps1',
    ...['src', 'tests'].flatMap(dir => readdirSync(join(root, dir)).map(file => dir + '/' + file)),
    ...['motore', 'regole', 'minimax', 'controllo'].map(name => 'build/' + name + '.exe'),
    '../laboratorio/tattica/package-lock.json', '../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js',
    ...['breve', 'lunga'].map(group => '../laboratorio/risultati/sfida-' + group + '-4096.jsonl.gz')]
  for (const file of files) {
    record.sha256[file] = createHash('sha256').update(readFileSync(join(root, file))).digest('hex')
  }
  test('regole', exe('regole'))
  test('generatore', process.execPath, ['tests/generatore.mjs', exe('regole'), run])
  test('minimax', exe('minimax'))
  test('controllo', exe('controllo'))
  test('protocollo', process.execPath, ['tests/uci.mjs', exe('motore'), run])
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
