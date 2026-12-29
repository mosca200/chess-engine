import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, root } from '../build-tools/provenienza.mjs'
import { json } from '../qualita/base.mjs'
import { parseUnique } from '../banco/json.mjs'
import { plan as prior, text } from '../conferma/replica/base.mjs'
import { bootstrapPlan } from './statistiche.mjs'

export { checkEnvironment, commit, exe, now, text, tools } from '../conferma/replica/base.mjs'
export const dir = join(root, 'runs/P04-05')
export const path = name => join(dir, name)
export const read = name => parseUnique(text(path(name)), name)
export const save = (name, data) => writeFileSync(path(name), json(data), { flag: 'wx' })
export const plan = read('piano.json')
assert.equal(hash(path('piano.json')), 'c7025233976a6d2c76b57638abb6e3749bee9002b3a816aefc8fa8b9c2bd3abc')
export const roles = Object.keys(plan.bin)
export const names = ['Andrea', 'Stockfish']
export const arbiter = join(root, '.tools/fastchess.exe')

assert.deepEqual(roles, ['andrea', 'stockfish'])
assert.equal(plan.bin.andrea, prior.bin.candidato)
assert.equal(plan.andrea, prior.candidate)
assert.equal(plan.fastchess.exe, prior.fastchess.exe)
for (const name of ['environment', 'source', 'threads', 'ttBytes'])
  assert.deepEqual(plan[name], prior[name])
const { unit, ...bootstrap } = plan.bootstrap
assert.deepEqual(bootstrap, bootstrapPlan)
assert.deepEqual(plan.families, bootstrap.order)
assert.equal(plan.families.length * plan.blocks, plan.rounds)

export function binaries() {
  const bin = Object.fromEntries(roles.map(role => [role, hash(join(root, '.tools/' + role + '.exe'))]))
  assert.deepEqual(bin, plan.bin)
  assert.equal(hash(arbiter), plan.fastchess.exe)
  return { bin, fastchess: plan.fastchess.exe }
}
