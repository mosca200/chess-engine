import assert from 'node:assert/strict'
import { constants, copyFileSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { buildFile, hash, hashes, root, verifyBuild } from '../build-tools/provenienza.mjs'
import { environment } from '../qualita/base.mjs'
import { openings } from './aperture.mjs'
import { arbiter, calendar, check, commit, dir, exe, now, path, plan, save, sealed, tools } from './base.mjs'

const [old, toolchain] = process.argv.slice(2)
assert(old && toolchain, 'Indicare cartella ricerca del riferimento e toolchain')
openings()
const ref = JSON.parse(readFileSync(join(old, 'build/provenienza.json')))
const candidate = verifyBuild(resolve(toolchain))
assert.deepEqual(candidate.toolchain, ref.toolchain)
assert.deepEqual(candidate.versions, ref.versions)
assert.deepEqual(candidate.configuration.flags, ref.configuration.flags)
assert.equal(hash(buildFile), hash(path('suite/build.json')))
assert.equal(ref.artifacts['build/motore.exe'], plan.sha256)
assert.equal(hash(join(old, 'build/motore.exe')), plan.sha256)
assert.notEqual(candidate.artifacts['build/motore.exe'], plan.sha256)
const changed = new Set([...Object.keys(ref.inputs), ...Object.keys(candidate.inputs)])
const diff = [...changed].filter(name => ref.inputs[name] !== candidate.inputs[name])
assert.deepEqual(diff.filter(name => !name.startsWith('tests/')), ['src/engine/evaluation.cpp'])
const copy = (a, b) => copyFileSync(a, b, constants.COPYFILE_EXCL)
copy(join(old, 'build/provenienza.json'), path('riferimento.json'))
for (const [i, role] of plan.roles.entries())
  copy(join([old, root][i], 'build/motore.exe'), exe(role))
save('calendario.json', calendar())
save('congelamento.json', {
  time: now(), head: commit(), environment: environment(), diff,
  bin: Object.fromEntries(plan.roles.map(role => [role, hash(exe(role))])),
  fastchess: hash(arbiter), archive: hash(join(tools, plan.fastchess.archive)),
  files: hashes(dir, sealed)
})
console.log(check(true))
