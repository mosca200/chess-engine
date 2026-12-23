import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { hash, root } from '../misure/piano.mjs'

export const approved = 'e0cf4288832bb07e155dcabf8f8004ee9c0e6a80'
export const directive = '4024c727b7ee2f5d3649572261a5df1b00e3b6de'
const reference = '20261223T223835200Z-T03-02'
const suiteId = /^\d{8}T\d{9}Z-T03-02$/
const workspace = resolve(root, '..')

function git(...args) {
  return execFileSync('git', ['-c', 'safe.directory=' + workspace.replaceAll('\\', '/'), ...args],
    { cwd: workspace, windowsHide: true })
}

export function checkedSuite(suite) {
  assert.match(suite, suiteId)
  const report = join(root, 'runs', suite, 'verifica.json')
  const test = JSON.parse(readFileSync(report))
  assert.equal(test.id, suite)
  assert.ok(test.ok && test.tests.every(t => t.code === 0 && !t.signal))
  assert.deepEqual(test.tests.map(t => t.name), ['regole', 'generatore', 'minimax', 'controllo', 'protocollo'])
  assert.equal(test.threadsRicerca, 1)
  assert.equal(test.measurements.ttBytes, 120 * 2 ** 20)
  return { suite, report, test }
}

// Solo prima di usare i programmi locali. Per gli archivi bastano i file versionati.
export function checkBuild(suite = readdirSync(join(root, 'runs')).filter(s => suiteId.test(s)).sort().at(-1)) {
  const { report, test } = checkedSuite(suite)
  const paths = ['src', 'tests', 'CMakeLists.txt', 'compila.ps1', 'toolchain.ps1', 'verifica.ps1']
    .map(name => 'ricerca/' + name)
  git('diff', '--exit-code', approved, '--', ...paths)
  assert.equal(git('ls-files', '--others', '--exclude-standard', '--', ...paths).length, 0)
  const tree = git('rev-parse', approved + ':ricerca/src').toString().trim()
  assert.equal(git('rev-parse', 'HEAD:ricerca/src').toString().trim(), tree)
  if (suite === reference) {
    assert(git('show', approved + ':ricerca/runs/' + suite + '/verifica.json').equals(readFileSync(report)))
  }
  const cache = readFileSync(join(root, 'build/CMakeCache.txt'), 'utf8')
  assert.match(cache, /^CMAKE_BUILD_TYPE:STRING=Release\s*$/m)
  assert.match(cache, /^CMAKE_CXX_FLAGS_RELEASE:STRING=-O3 -DNDEBUG\s*$/m)
  for (const [file, digest] of Object.entries(test.sha256)) {
    assert.equal(hash(join(root, file)), digest, file)
  }
  return {
    approved, directive, tree, suite, suiteHash: hash(report), binary: test.sha256['build/motore.exe'],
    generator: test.sha256['build/regole.exe'], verifiedFiles: Object.keys(test.sha256).length,
    groups: test.tests.map(t => t.name), flags: 'Release -O3 -DNDEBUG C++20'
  }
}

export function compareLegal(positions) {
  const result = execFileSync(join(root, 'build/regole.exe'), ['--legal'], {
    input: positions.map(p => p.fen + '\n').join(''), encoding: 'utf8', windowsHide: true,
    timeout: 30000, maxBuffer: 8 * 2 ** 20
  })
  const lines = result.split(/\r?\n/)
  assert.equal(lines.pop(), '')
  assert.equal(lines.length, positions.length)
  return positions.map(({ id, fen, legal }, i) => {
    const moves = lines[i].split(' ').sort()
    assert.deepEqual(moves, legal, id + ' ' + fen)
    return { id, moves }
  })
}
