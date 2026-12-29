import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, hashes, root } from '../../build-tools/provenienza.mjs'
import { json } from '../../qualita/base.mjs'
import { parseUnique } from '../../banco/json.mjs'
import * as previous from '../base.mjs'
import { bootstrapPlan } from './statistiche.mjs'

export { arbiter, binaries, checkEnvironment, commit, exe, now, roles, text, tools } from '../base.mjs'
export const dir = join(root, 'runs/P04-04')
export const path = name => join(dir, name)
export const read = name => parseUnique(previous.text(path(name)), name)
export const save = (name, data) => writeFileSync(path(name), json(data), { flag: 'wx' })
export const plan = read('piano.json')
assert.equal(hash(path('piano.json')), 'b0820a0afb2067ed8621a975e0f3894e0f72b847e093227e80938357c9e87d16')

// I parametri sono quelli della conferma. Cambiano l'evento e il contenuto
// di aperture.pgn. Le copie di lavoro dei binari sono verificate da binaries().
const prior = previous.plan
const seal = previous.read('congelamento.json')
assert.deepEqual(hashes(root, Object.keys(seal.scripts)), seal.scripts)
assert.deepEqual(hashes(previous.dir, Object.keys(seal.files)), seal.files)
const run = previous.read('serie.json')
assert.deepEqual(run.args, prior.fastchess.args)
assert.deepEqual(run.bin, plan.bin)
assert.equal(run.arbiter, plan.fastchess.exe)
const args = run.args.with(run.args.indexOf('-event') + 1, 'P04-04')
assert(!args.includes('-sprt'))
assert.deepEqual(plan.fastchess, { ...prior.fastchess, args })
for (const name of ['candidate', 'reference', 'bin', 'options', 'mode', 'threads', 'ttBytes',
  'environment', 'source', 'rounds', 'series', 'validity', 'decision'])
  assert.deepEqual(plan[name], prior[name])
const { unit, ...bootstrap } = plan.bootstrap
assert.deepEqual(bootstrap, bootstrapPlan)
assert.deepEqual(plan.families, bootstrap.order)
assert.equal(plan.families.length * plan.blocks, plan.rounds)
