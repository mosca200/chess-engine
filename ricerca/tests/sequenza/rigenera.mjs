// Solo per la produzione degli attesi. La suite non importa questo modulo.
// Richiede un checkout separato di d1fe94f con il solo adattatore di test.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { hash, root } from '../../build-tools/provenienza.mjs'
import { cases, checkSet, sample, seed } from './casi.mjs'
import { readCases, sha256 } from './lettura.mjs'

const commit = 'd1fe94f0be34f6fd6b0b7ff5612db625d643c5e0'
const engine = 'fe6acb956923868ed1b8f8cdda9bd40b9e1bd0d70acb4d81310ee8548a6da7a8'
const [, , directory, tools] = process.argv
assert(directory, 'Uso node rigenera.mjs <clone del riferimento> [toolchain]')
const ref = realpathSync(join(directory, 'ricerca'))
assert.notEqual(ref, realpathSync(root), 'Richiesto un clone separato')
const git = (...args) => execFileSync('git', args, { cwd: ref, windowsHide: true, encoding: 'utf8' }).trim()
assert.equal(git('rev-parse', 'HEAD'), commit, 'Commit di riferimento inatteso')
assert.equal(git('diff', '--name-only', 'HEAD', '--', 'src', 'build-tools', 'runs/P01-01-suite/build.json'), '')
const { verifyBuild } = await import(pathToFileURL(join(ref, 'build-tools/provenienza.mjs')))
const build = verifyBuild(tools)
const frozen = JSON.parse(readFileSync(join(ref, 'runs/P01-01-suite/build.json')))
const inputs = { ...frozen.inputs }
for (const f of ['tests/regole.cpp', 'tests/sequenza/osserva.hpp']) inputs[f] = hash(join(root, f))
assert.deepEqual(build.inputs, inputs, 'Input diversi dal riferimento con adattatore')
assert.deepEqual(build.toolchain, frozen.toolchain)
assert.deepEqual(build.configuration, frozen.configuration)
assert.equal(build.artifacts['build/motore.exe'], engine)
assert.equal(hash(join(ref, sample)), hash(join(root, sample)))
console.log('Riferimento', commit, 'motore', engine)
console.log('Adattatore', build.artifacts['build/regole.exe'], 'registro', hash(join(ref, 'build/provenienza.json')))

function stable({ before, state, moves }) {
  assert.deepEqual(state, before)
  return { state, moves }
}

const lines = []
let moves = 0
for (const { test, actual } of readCases(join(ref, 'build/regole.exe'), cases())) {
  const parent = stable(actual.first)
  assert.equal(parent.state.fen, test.target, test.id)
  assert.deepEqual(stable(actual.again), parent)
  checkSet(test, parent)
  assert.equal(actual.branches.length, parent.moves.length)
  const children = actual.branches.map(({ made, undo }) => {
    assert.deepEqual(stable(undo), parent, test.id)
    return stable(made)
  })
  lines.push(JSON.stringify({ test, parent, children }))
  moves += children.length
}

const bytes = Buffer.from(lines.join('\n') + '\n')
const packed = gzipSync(bytes, { level: 9 })
writeFileSync(join(ref, 'build/attesi.jsonl.gz'), packed, { flag: 'wx' })
console.log('Seme', seed, 'casi', lines.length, 'mosse', moves)
console.log('JSONL', bytes.length, sha256(bytes))
console.log('gzip', packed.length, sha256(packed))
