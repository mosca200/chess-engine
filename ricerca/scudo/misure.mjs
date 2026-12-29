import assert from 'node:assert/strict'
import { closeSync, existsSync, openSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { checkGreeting } from '../banco/cataloghi.mjs'
import { positionData } from '../banco/piano.mjs'
import { open } from '../banco/sessione.mjs'
import { hash } from '../build-tools/provenienza.mjs'
import { records, rootState } from '../qualita/base.mjs'
import { validate } from '../qualita/uci.mjs'
import { check, clean, git, commit, exe, now, path, plan, read, sample, save } from './base.mjs'

const rawFile = path('misure.jsonl.gz')

export async function measure(live = false) {
  const freeze = check(live)
  const roots = new Map(sample.map(p => [p.id, rootState(p)]))
  const calendar = read('calendario.json')
  const warm = plan.warmup.flatMap((position, warm) => plan.roles.map(role =>
    ({ warm, position, go: plan.warmGo, role })))
  const engines = {}, rows = []
  let fd, source, pending, i = 0
  const log = live ? { start: now(), head: commit(), bin: freeze.bin, greetings: {} } : read('misure.json')
  if (live) {
    clean()
    assert.equal(git('rev-parse', 'HEAD^'), freeze.head)
    assert(!existsSync(path('misure.json')))
    fd = openSync(rawFile, 'wx')
  } else {
    assert.equal(hash(rawFile), log.hash)
    assert.deepEqual(log.bin, freeze.bin)
    source = records(rawFile)
    assert.equal(source.length, 3204)
    assert.equal(source.length, log.count)
  }
  try {
    for (const role of plan.roles) {
      if (live) {
        engines[role] = await open(exe(role), { timeoutMs: plan.timeoutMs })
        log.greetings[role] = engines[role].greeting
      }
      checkGreeting('profile', { new: log.greetings[role] }, { new: 'modern' })
    }
    for (const key of [...warm, ...calendar]) {
      const state = key.id ? roots.get(key.id) :
        { ...positionData(key.position), terminal: null, claim: false, history: new Map() }
      const req = { options: plan.options, position: state.position, go: key.go }
      pending = { index: i + 1, key, req }
      const raw = live ? await engines[key.role].search(req) : source[i].raw
      pending.raw = raw
      const { summary } = validate(state, plan.mode, key.go, raw)
      const entry = { key, req, raw, summary }
      if (live) writeFileSync(fd, gzipSync(JSON.stringify(entry) + '\n'))
      else assert.deepEqual(source[i], entry)
      if (key.id) rows.push({ ...key, ...summary })
      i++
      pending = undefined
      if (live && key.id && rows.length % 200 === 0) console.log(now(), key.go, rows.length, '/ 3200')
    }
    assert.equal(rows.length, 3200)
    if (live) {
      for (const engine of Object.values(engines)) await engine.close()
      closeSync(fd)
      fd = undefined
      check(true)
      assert.equal(commit(), log.head)
      save('misure.json', { ...log, end: now(), count: i, hash: hash(rawFile) })
    }
    return rows
  } catch (error) {
    if (live) {
      save('errore.json', { ...log, end: now(), completed: i, pending,
        message: error.message, exchange: error.exchange })
      for (const engine of Object.values(engines)) await engine.close().catch(() => {})
    }
    throw error
  } finally {
    if (fd !== undefined) closeSync(fd)
  }
}

if (import.meta.main) {
  assert(process.argv.length === 3 && process.argv[2] === 'acquisisci')
  await measure(true)
}
