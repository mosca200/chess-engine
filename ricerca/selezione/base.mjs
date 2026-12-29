import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, hashes, root } from '../build-tools/provenienza.mjs'
import { json } from '../qualita/base.mjs'
import { parseUnique } from '../banco/json.mjs'

export const dir = join(root, 'runs/P04-02')
export const tools = join(root, '.tools')
export const path = name => join(dir, name)
export const exe = role => join(tools, role + '.exe')
export const arbiter = join(tools, 'fastchess-windows-x86-64/fastchess.exe')
export const read = name => parseUnique(readFileSync(path(name), 'utf8'), name)
export const save = (name, data) => writeFileSync(path(name), json(data), { flag: 'wx' })
export const now = () => new Date().toISOString()
export const plan = read('piano.json')
assert.equal(hash(path('piano.json')), 'c4c93270ddfed1d32cd82aa4ddc8492f210745b2810b84bfbacb09d9bb5b8814')
assert.deepEqual(hashes(path('fonte'), Object.keys(plan.source.sha256)), plan.source.sha256)
export const roles = Object.keys(plan.bin)
export const commit = () => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()

export function binaries() {
  const bin = Object.fromEntries(roles.map(role => [role, hash(exe(role))]))
  assert.deepEqual(bin, plan.bin)
  assert.notEqual(bin.candidato, bin.riferimento)
  const fastchess = hash(arbiter), archive = hash(join(tools, plan.fastchess.archive))
  assert.equal(fastchess, plan.fastchess.exe)
  assert.equal(archive, plan.fastchess.zip)
  return { bin, fastchess, archive }
}
