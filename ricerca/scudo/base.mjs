import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, hashes, root } from '../build-tools/provenienza.mjs'
import { environment, json, now } from '../qualita/base.mjs'
import { parseUnique } from '../banco/json.mjs'
import { calendar, sample, plan as prior } from '../passati/base.mjs'
import { bootstrapPlan } from './statistiche.mjs'

export { sample, now }
export const dir = join(root, 'runs/P02-07')
export const tools = join(root, '.tools')
export const path = name => join(dir, name)
export const exe = role => join(tools, role + '.exe')
export const text = file => readFileSync(file, 'utf8')
export const read = name => parseUnique(text(path(name)), name)
export const save = (name, data) => writeFileSync(path(name), typeof data === 'string' ? data : json(data), { flag: 'wx' })
export const plan = read('piano.json')
export const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true, encoding: 'utf8' }).trim()
export const commit = () => git('rev-parse', 'HEAD')
export const orders = () => calendar().filter(k => plan.blocks.includes(k.go))
export const folder = i => 'istanza-' + i
export const scripts = () => readdirSync(join(root, 'scudo')).sort().map(f => 'scudo/' + f)
export const sealed = () => ['piano.json', 'comandi.md', 'campione.json', 'calendario.json', 'compilazione.log', 'suite.log',
  ...readdirSync(path('suite')).sort().map(f => 'suite/' + f), 'aperture.json', 'aperture.pgn', 'esclusioni.json',
  'separazione.json', 'benoni.json', ...plan.instances.map(p => folder(p.instance) + '/aperture.pgn')]

export function clean() {
  assert.equal(git('branch', '--show-current'), 'esperimenti/p02-07')
  assert.equal(git('status', '--porcelain'), '')
  assert.equal(git('diff', plan.mandate, '--', ':(top)ORCHESTRATORE.md'), '')
  assert.equal(git('diff', '--name-only', plan.ref, '--', 'src'), 'ricerca/src/engine/evaluation.cpp')
}

export function check(live = false) {
  const seal = read('congelamento.json')
  assert.deepEqual(seal.files, hashes(dir, sealed()))
  assert.deepEqual(seal.scripts, hashes(root, Object.keys(seal.scripts)))
  assert.deepEqual(seal.environment, plan.environment)
  assert.deepEqual(seal.bin, plan.bin)
  assert.equal(seal.fastchess, plan.fastchess.exe)
  assert.deepEqual(plan.bootstrap, bootstrapPlan)
  for (const key of ['roles', 'mode', 'threads', 'ttBytes', 'options', 'warmup', 'warmGo', 'sample', 'sampleSha256'])
    assert.deepEqual(plan[key], prior[key])
  assert.equal(plan.costSeed, prior.seeds.cost)
  assert.equal(seal.files['campione.json'], prior.sampleSha256)
  assert.deepEqual(read('campione.json'), sample)
  assert.deepEqual(plan.blocks, prior.blocks.slice(0, 2))
  assert.deepEqual(orders(), read('calendario.json'))
  const checkup = read('suite/verifica.json'), build = read('suite/build.json')
  assert(checkup.ok && checkup.tests.length === 13 && checkup.tests.every(t => t.code === 0 && !t.signal))
  assert.equal(checkup.buildHash, seal.files['suite/build.json'])
  assert.deepEqual(hashes(root, Object.keys(build.inputs)), build.inputs)
  assert.equal(checkup.measurements.ttBytes, plan.ttBytes)
  assert.equal(seal.bin.candidato, checkup.sha256['build/motore.exe'])
  assert.equal(seal.bin.candidato, build.artifacts['build/motore.exe'])
  assert.notEqual(seal.bin.riferimento, seal.bin.candidato)
  if (live) {
    assert(!existsSync(path('errore.json')))
    assert.deepEqual(environment(), seal.environment)
    for (const role of plan.roles) assert.equal(hash(exe(role)), seal.bin[role])
    assert.equal(hash(exe('fastchess')), seal.fastchess)
  }
  return seal
}
