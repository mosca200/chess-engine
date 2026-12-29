import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, hashes, root } from '../build-tools/provenienza.mjs'
import { dir as previous, environment, json, shuffler } from '../qualita/base.mjs'
import { parseUnique } from '../banco/json.mjs'

export const dir = join(root, 'runs/P02-06')
export const tools = join(root, '.tools/p02-06')
export const path = name => join(dir, name)
export const exe = role => join(tools, role + '.exe')
export const arbiter = join(tools, 'fastchess-windows-x86-64/fastchess.exe')
export const read = name => parseUnique(readFileSync(path(name), 'utf8'), name)
export const save = (name, data) => writeFileSync(path(name), json(data), { flag: 'wx' })
export const now = () => new Date().toISOString()
export const plan = read('piano.json')
assert.equal(hash(path('piano.json')), '61b4d01179a686f0654c7b264571d042ad71153bc183bd5730885c0540e71c74')
assert.equal(hash(path('aperture.pgn')), plan.openingsSha256)
assert.equal(hash(join(previous, 'campione.json')), plan.sampleSha256)
assert.equal(hash(join(previous, 'coppie.csv')), plan.pairsSha256)
export const sample = JSON.parse(readFileSync(join(previous, 'campione.json')))
export const commit = () => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()

export function calendar() {
  const shuffle = shuffler(plan.seeds.cost), rows = []
  for (const go of plan.blocks) {
    const pairs = []
    for (const group of ['ordinaria', 'tattica']) for (const turn of ['w', 'b']) {
      const stratum = sample.filter(p => p.group === group && p.turn === turn)
      assert.equal(stratum.length, 100)
      for (const [i, p] of shuffle(stratum).entries()) pairs.push({ id: p.id, first: Number(i >= 50) })
    }
    const order = shuffle(pairs)
    for (let rep = 1; rep <= 2; rep++) for (const { id, first } of order)
      for (let slot = 1; slot <= 2; slot++)
        rows.push({ id, go, rep, slot, role: plan.roles[(first + slot + rep) % 2] })
  }
  assert.equal(rows.length, 4800)
  return rows
}

export const sealed = ['piano.json', 'aperture.pgn', 'calendario.json', 'riferimento.json',
  'suite/build.json', 'suite/verifica.json']

export function check(live = false) {
  const seal = read('congelamento.json')
  assert.deepEqual(seal.files, hashes(dir, sealed))
  assert.deepEqual(calendar(), read('calendario.json'))
  const checkup = read('suite/verifica.json')
  assert(checkup.ok && checkup.tests.every(t => t.code === 0 && !t.signal))
  assert.equal(checkup.buildHash, seal.files['suite/build.json'])
  assert.equal(checkup.measurements.ttBytes, plan.ttBytes)
  assert.equal(seal.bin.riferimento, plan.sha256)
  assert.equal(seal.bin.candidato, checkup.sha256['build/motore.exe'])
  assert.notEqual(seal.bin.riferimento, seal.bin.candidato)
  assert.equal(seal.fastchess, plan.fastchess.exe)
  assert.equal(seal.archive, plan.fastchess.zip)
  if (live) {
    assert(!existsSync(path('errore.json')))
    assert.deepEqual(environment(), seal.environment)
    for (const role of plan.roles) assert.equal(hash(exe(role)), seal.bin[role])
    assert.equal(hash(arbiter), seal.fastchess)
    assert.equal(hash(join(tools, plan.fastchess.archive)), seal.archive)
  }
  return seal
}
