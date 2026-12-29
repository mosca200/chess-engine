import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, root } from '../build-tools/provenienza.mjs'
import { json, environment } from '../qualita/base.mjs'
import { parseUnique } from '../banco/json.mjs'
import * as previous from '../selezione/base.mjs'
import { bootstrapPlan } from './statistiche.mjs'

export { arbiter, binaries, commit, exe, now, roles, tools } from '../selezione/base.mjs'
export const dir = join(root, 'runs/P04-03')
export const path = name => join(dir, name)
export const text = file => readFileSync(file, 'utf8')
export const read = name => parseUnique(text(path(name)), name)
export const save = (name, data) => writeFileSync(path(name), json(data), { flag: 'wx' })
export const plan = read('piano.json')
assert.equal(hash(path('piano.json')), '07043d7fa05ab02360f61800443eaa5c38d8550d8b3e836c7ad7b33b3f80f83e')

// I parametri preesistenti sono vincolati anche al registro di esecuzione.
// Nessun punteggio delle vecchie serie entra nella conferma.
const prior = previous.plan
const priorRun = previous.read('serie.json')
assert.deepEqual(priorRun.args, prior.fastchess.args)
assert.deepEqual(priorRun.bin, plan.bin)
assert.equal(priorRun.arbiter, plan.fastchess.exe)
const args = [...priorRun.args]
assert.deepEqual(args.splice(args.indexOf('-sprt'), 6),
  ['-sprt', 'elo0=0', 'elo1=30', 'alpha=0.05', 'beta=0.05', 'model=logistic'])
args[args.indexOf('-event') + 1] = 'P04-03'
args[args.indexOf('-rounds') + 1] = '288'
assert.deepEqual(plan.fastchess, { ...prior.fastchess, args })
assert.deepEqual(plan.source, { ...prior.source, dir: 'ricerca/runs/P04-02/fonte' })
for (const name of ['candidate', 'reference', 'bin', 'options', 'mode', 'threads', 'ttBytes'])
  assert.deepEqual(plan[name], prior[name])
assert.deepEqual(plan.environment, previous.read('congelamento.json').environment)
const { unit, ...bootstrap } = plan.bootstrap
assert.deepEqual(bootstrap, bootstrapPlan)
assert.deepEqual(plan.families.toSorted(), bootstrap.order)

export function checkEnvironment() {
  const local = environment()
  assert.deepEqual(local, plan.environment)
  return local
}
