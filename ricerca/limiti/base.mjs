import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { hash, hashes, root } from '../build-tools/provenienza.mjs'
import { parseUnique } from '../banco/json.mjs'
import { environment, file, json, now } from '../qualita/base.mjs'

export { now }
export const dir = join(root, 'runs/P02-03')
export const path = name => join(dir, name)
export const exe = role => join(root, '.tools', role + '.exe')
export const text = name => readFileSync(path(name), 'utf8')
export const read = name => parseUnique(text(name), name)
export const save = (name, data) => writeFileSync(path(name), typeof data === 'string' ? data : json(data), { flag: 'wx' })
export const plan = read('piano.json')
export const sample = read('campione.json')
export const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true, encoding: 'utf8' }).trim()
export const commit = () => git('rev-parse', 'HEAD')
export const scripts = () => readdirSync(join(root, 'limiti')).sort().map(f => 'limiti/' + f)
export const sealed = ['piano.json', 'comandi.md', 'campione.json', 'calendario.json', 'compilazione.log', 'suite.log',
  'test.log', ...readdirSync(path('suite')).sort().map(f => 'suite/' + f)]
export const calendar = () => sample.map(({ id }, index) => ({ id, order: index % 2 ?
  ['osservato', 'stabile'] : ['stabile', 'osservato'] }))

export function clean() {
  assert.equal(git('branch', '--show-current'), 'esperimenti/p02-03')
  assert.equal(git('status', '--porcelain'), '')
  assert.equal(git('diff', plan.mandate, '--', ':(top)ORCHESTRATORE.md'), '')
  assert.equal(git('diff', plan.reference, plan.mandate, '--', 'src', 'tests'), '')
}

export function binaries() {
  assert.deepEqual(environment(), plan.environment)
  const bin = Object.fromEntries(plan.roles.map(k => [k, hash(exe(k))]))
  assert.deepEqual(bin, plan.bin)
  return bin
}

export function check(live = false) {
  const seal = read('congelamento.json')
  assert.deepEqual(seal.files, hashes(dir, sealed))
  assert.deepEqual(seal.scripts, hashes(root, scripts()))
  assert.deepEqual(seal.environment, plan.environment)
  assert.deepEqual(seal.bin, plan.bin)
  assert.equal(seal.files['campione.json'], plan.sampleSha256)
  assert.equal(hash(file('campione.json')), plan.sampleSha256)
  assert.equal(sample.length, 400)
  for (const key of ['id', 'game', 'orbit']) assert.equal(new Set(sample.map(p => p[key])).size, 400)
  assert.deepEqual(read('calendario.json'), calendar())
  const suite = read('suite/verifica.json'), build = read('suite/build.json')
  assert(suite.ok && suite.tests.some(t => t.name === 'modulo_evidence'))
  assert(suite.tests.every(t => !t.signal && t.code === 0))
  assert.equal(suite.buildHash, seal.files['suite/build.json'])
  assert.deepEqual(hashes(root, Object.keys(build.inputs)), build.inputs)
  assert.equal(suite.measurements.ttBytes, plan.ttBytes)
  assert.equal(build.artifacts['build/motore.exe'], plan.bin.osservato)
  assert.equal(suite.sha256['build/motore.exe'], plan.bin.osservato)
  assert.notEqual(plan.bin.osservato, plan.bin.stabile)
  if (live) binaries()
  return seal
}

if (import.meta.main) {
  const mode = process.argv[2]
  assert(process.argv.length === 3 && ['congela', 'verifica'].includes(mode))
  if (mode === 'congela') {
    clean()
    assert.equal(git('rev-parse', 'HEAD^'), plan.mandate)
    const bin = binaries()
    save('calendario.json', calendar())
    save('congelamento.json', { head: commit(), time: now(), environment: environment(),
      bin, scripts: hashes(root, scripts()), files: hashes(dir, sealed) })
  }
  const seal = check(mode === 'congela')
  console.log('Sorgenti', seal.head, 'radici', sample.length, 'SHA-256', seal.files['campione.json'])
}
