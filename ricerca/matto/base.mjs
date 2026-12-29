import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, hashes, root } from '../build-tools/provenienza.mjs'
import { environment, json, now } from '../qualita/base.mjs'
import { plan as prior } from '../passati/base.mjs'
import { parseUnique } from '../banco/json.mjs'
import { calendar, sample } from './costo.mjs'
import { cases, caseCalendar } from './casi.mjs'

export { sample, now }
export const dir = join(root, 'runs/P02-08')
export const path = name => join(dir, name)
export const exe = role => join(root, '.tools', role + '.exe')
export const read = name => parseUnique(readFileSync(path(name), 'utf8'), name)
export const save = (name, data) => writeFileSync(path(name), json(data), { flag: 'wx' })
export const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
export const commit = () => git('rev-parse', 'HEAD')
export const plan = read('piano.json')
assert.equal(hash(path('piano.json')), '3f4bdf38aab0459f118bb58a2e90253f6a758f7b9947a48305de2e4f8902d1de')
for (const name of ['sampleSha256', 'sample', 'warmup', 'warmGo', 'roles', 'mode', 'threads',
  'ttBytes', 'options', 'timeoutMs', 'schedule']) assert.deepEqual(plan[name], prior[name])
assert.deepEqual(plan.blocks, prior.blocks.slice(0, 2))
assert.equal(plan.seed, prior.seeds.cost)

export const schedule = () => [
  ...plan.warmup.flatMap((position, warm) => plan.roles.map(role => ({ warm, position, go: plan.warmGo, role }))),
  ...caseCalendar(), ...calendar()
]

function files() {
  const files = ['piano.json', 'comandi.md', 'campione.json', 'casi.json', 'calendario.json',
    'compilazioni.log', 'suite.log', 'regressione.log']
  for (const name of ['suite', 'suite-iniziale', 'suite-intermedia']) {
    for (const file of readdirSync(path(name))) files.push(name + '/' + file)
  }
  return hashes(dir, files)
}

function scripts() {
  return hashes(root, ['matto/base.mjs', 'matto/misure.mjs', 'matto/casi.mjs', 'matto/costo.mjs',
    'passati/base.mjs', 'passati/diagnosi.mjs', 'qualita/base.mjs', 'qualita/uci.mjs',
    'qualita/campione.mjs', 'banco/sessione.mjs', 'banco/risposta.mjs', 'banco/cataloghi.mjs',
    'runs/P04-05/partite.pgn', 'runs/P04-05/posizioni.log'])
}

export function check(live = false) {
  const seal = read('congelamento.json')
  assert.deepEqual(files(), seal.files)
  assert.deepEqual(scripts(), seal.scripts)
  assert.equal(hash(path('campione.json')), plan.sampleSha256)
  assert.deepEqual(read('campione.json'), sample)
  assert.deepEqual(read('casi.json'), cases())
  assert.deepEqual(read('calendario.json'), schedule())
  const suite = read('suite/verifica.json'), build = read('suite/build.json')
  assert(suite.ok && suite.tests.every(t => t.code === 0 && !t.signal))
  assert.equal(suite.buildHash, seal.files['suite/build.json'])
  assert.equal(build.configuration.buildType, 'Release')
  assert.equal(suite.measurements.ttBytes, plan.ttBytes)
  assert.equal(suite.threadsRicerca, plan.threads)
  assert.equal(seal.bin.riferimento, plan.sha256)
  assert.equal(seal.bin.candidato, suite.sha256['build/motore.exe'])
  assert.equal(seal.bin.candidato, read('suite-iniziale/build.json').artifacts['build/motore.exe'])
  assert.equal(seal.bin.candidato, read('suite-intermedia/build.json').artifacts['build/motore.exe'])
  assert.notEqual(seal.bin.riferimento, seal.bin.candidato)
  if (live) {
    assert(!existsSync(path('errore.json')))
    assert.deepEqual(hashes(root, Object.keys(build.inputs)), build.inputs)
    assert.deepEqual(environment(), seal.environment)
    for (const role of plan.roles) assert.equal(hash(exe(role)), seal.bin[role])
  }
  return seal
}

if (import.meta.main) {
  assert(process.argv.length === 3 && ['congela', 'verifica'].includes(process.argv[2]))
  if (process.argv[2] === 'congela') {
    assert.equal(git('rev-parse', 'HEAD^'), plan.mandate)
    assert.equal(git('branch', '--show-current'), 'esperimenti/p02-08')
    assert.equal(git('status', '--porcelain', '--', '..', ':(top,exclude)ricerca/runs/P02-08'), '')
    save('calendario.json', schedule())
    save('casi.json', cases())
    const bin = Object.fromEntries(plan.roles.map(role => [role, hash(exe(role))]))
    save('congelamento.json', { head: commit(), time: now(), bin, environment: environment(),
      files: files(), scripts: scripts() })
  }
  const seal = check(process.argv[2] === 'congela')
  console.log(process.argv[2], seal.head, seal.bin)
  console.log('Campione', sample.length, 'casi', cases().length, 'richieste', schedule().length,
    'impronte', Object.keys(seal.files).length, Object.keys(seal.scripts).length)
}
