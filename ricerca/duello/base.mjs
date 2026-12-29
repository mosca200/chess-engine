import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, hashes, root } from '../build-tools/provenienza.mjs'
import { environment, json, now } from '../qualita/base.mjs'
import { parseUnique } from '../banco/json.mjs'
import { dir as priorDir, plan as prior } from '../esterno/base.mjs'

export { now, prior, priorDir }
export const dir = join(root, 'runs/P04-06')
export const tools = join(root, '.tools')
export const path = name => join(dir, name)
export const exe = role => join(tools, role + '.exe')
export const text = file => readFileSync(file, 'utf8')
export const read = name => parseUnique(text(path(name)), name)
export const save = (name, data) => writeFileSync(path(name), typeof data === 'string' ? data : json(data), { flag: 'wx' })
export const plan = read('piano.json')
export const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true, encoding: 'utf8' }).trim()
export const commit = () => git('rev-parse', 'HEAD')
export const folder = i => 'istanza-' + i
export const names = ['Andrea', 'Stockfish']
export const roles = ['andrea', 'stockfish']
export const scripts = () => readdirSync(join(root, 'duello')).sort().map(f => 'duello/' + f)
export const sealed = ['piano.json', 'comandi.md', 'compilazione.log', 'build-scudo.json', 'test.log',
  'aperture.json', 'aperture.pgn', 'calendario.json', ...plan.instances.map(p => folder(p.instance) + '/aperture.pgn')]

export function clean() {
  assert.equal(git('branch', '--show-current'), 'esperimenti/p04-06')
  assert.equal(git('status', '--porcelain'), '')
  assert.equal(git('rev-parse', plan.merge + '^1'), plan.mandate)
  assert.equal(git('rev-parse', plan.merge + '^2'), plan.merged)
  assert.equal(git('diff', plan.mandate, '--', ':(top)ORCHESTRATORE.md'), '')
  assert.equal(git('diff', plan.commits.scudo, '--', 'src', 'tests'), '')
  assert.equal(git('diff', plan.commits.stabile, plan.mandate, '--', 'src'), '')
  assert.equal(git('diff', plan.merge, '--', 'esterno', 'scudo', 'runs/P04-05', 'runs/P02-07'), '')
}

export function binaries() {
  assert.deepEqual(environment(), plan.environment)
  const bin = Object.fromEntries(Object.keys(plan.bin).map(k => [k, hash(exe(k))]))
  assert.deepEqual(bin, plan.bin)
  const fastchess = hash(exe('fastchess'))
  assert.equal(fastchess, plan.fastchess.exe)
  return { bin, fastchess }
}

export function check(live = false) {
  const seal = read('congelamento.json')
  assert.deepEqual(seal.files, hashes(dir, sealed))
  assert.deepEqual(seal.scripts, hashes(root, scripts()))
  assert.deepEqual(seal.environment, plan.environment)
  assert.deepEqual(seal.bin, plan.bin)
  assert.equal(seal.fastchess, plan.fastchess.exe)
  const build = read('build-scudo.json')
  assert.equal(build.artifacts['build/motore.exe'], plan.bin.scudo)
  assert.deepEqual(hashes(root, Object.keys(build.inputs)), build.inputs)
  const previous = JSON.parse(text(join(root, 'runs/P02-07/congelamento.json')))
  assert.equal(previous.head, plan.commits.scudo)
  assert.equal(previous.bin.candidato, seal.bin.scudo)
  assert.equal(previous.bin.riferimento, seal.bin.stabile)
  assert.equal(seal.bin.stabile, prior.bin.andrea)
  assert.equal(seal.bin.stockfish, prior.bin.stockfish)
  assert.equal(seal.fastchess, prior.fastchess.exe)
  if (live) binaries()
  return seal
}
