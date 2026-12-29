import assert from 'node:assert/strict'
import { closeSync, existsSync, openSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { hash } from '../build-tools/provenienza.mjs'
import { checkGreeting } from '../banco/cataloghi.mjs'
import { open } from '../banco/sessione.mjs'
import { child, records, rootState } from '../qualita/base.mjs'
import { validate } from '../qualita/uci.mjs'
import { calendar, check, clean, commit, exe, git, now, path, plan, read, sample, save } from './base.mjs'
import { inspect } from './prove.mjs'

const judge = plan.judge
const requests = () => calendar().flatMap(({ id, order }) => order.map(role => ({ id, role })))
function forced(rows) {
  return rows.filter(r => r.a !== r.b).flatMap(({ id, a, b }) =>
    [a, b].map(move => ({ id, role: judge.role, move })))
}

// Un membro gzip per risposta. Si conserva anche un eventuale prefisso
// interrotto, senza riaprire automaticamente la sessione o sostituire righe.
async function session(phase, keys, roots, live) {
  const freeze = check(live)
  const file = path(phase + '.jsonl.gz'), name = phase + '.json'
  const log = live ? { start: now(), head: commit(), bin: freeze.bin, greetings: {} } : read(name)
  const source = live || !keys.length ? [] : records(file)
  const engines = {}, results = []
  let pending, fd
  if (live) {
    if (phase === 'misure') clean()
    else {
      assert.equal(commit(), read('misure.json').head)
      assert.equal(git('diff', '--name-only', 'HEAD'), '')
      for (const line of git('status', '--porcelain', '--untracked-files=all').split('\n'))
        assert(['?? ricerca/runs/P02-03/misure.json', '?? ricerca/runs/P02-03/misure.jsonl.gz'].includes(line))
    }
    assert.equal(git('rev-parse', 'HEAD^'), freeze.head)
    assert(!existsSync(path(name)) && !existsSync(path('errore.json')))
    fd = openSync(file, 'wx')
    if (!keys.length) writeFileSync(fd, gzipSync(''))
  } else {
    assert.equal(log.hash, hash(file))
    assert.deepEqual(log.bin, freeze.bin)
    assert.equal(log.count, keys.length)
    assert.equal(source.length, keys.length)
    assert(log.start >= freeze.time && log.end >= log.start)
  }
  try {
    const roles = [...new Set(keys.map(k => k.role))]
    for (const role of roles) {
      if (live) {
        engines[role] = await open(exe(role), { timeoutMs: plan.timeoutMs, args: plan.args[role] })
        log.greetings[role] = engines[role].greeting
      }
      checkGreeting('profile', { new: log.greetings[role] }, { new: 'modern' })
    }
    assert.deepEqual(Object.keys(log.greetings), roles)
    if (roles.length === 2) assert.deepEqual(log.greetings.stabile, log.greetings.osservato)
    for (const [i, key] of keys.entries()) {
      const root = roots.get(key.id)
      const state = key.move ? child(root, key.move) : root
      const mode = key.move ? judge.mode : 'PVS'
      const options = plan.options.map(s => s.replace('SearchMode value PVS', 'SearchMode value ' + mode))
      const req = { options, position: state.position, go: key.move ? judge.go : plan.go }
      pending = { index: i + 1, key, req }
      const raw = live ? await engines[key.role].search(req) : source[i].raw
      const entry = { key, req, raw }
      if (live) writeFileSync(fd, gzipSync(JSON.stringify(entry) + '\n'))
      else assert.deepEqual(source[i], entry)
      if (key.move) results.push(validate(state, mode, judge.go, raw))
      else results.push(raw)
      pending = undefined
      if (live && (i + 1) % (key.move ? 10 : 100) === 0)
        console.log(now(), phase, i + 1, '/', keys.length)
    }
    if (live) {
      for (const engine of Object.values(engines)) await engine.close()
      closeSync(fd)
      fd = undefined
      check(true)
      assert.equal(commit(), log.head)
      save(name, { ...log, end: now(), count: results.length, hash: hash(file) })
    }
    return results
  } catch (error) {
    if (live) {
      save('errore.json', { ...log, phase, end: now(), completed: results.length, pending,
        message: error.message, exchange: error.exchange })
      for (const engine of Object.values(engines)) await engine.close().catch(() => {})
    }
    throw error
  } finally {
    if (fd !== undefined) closeSync(fd)
  }
}

export async function collect(live = false) {
  const roots = new Map(sample.map(p => [p.id, rootState(p)]))
  const keys = requests()
  assert.equal(keys.length, 800)
  const answers = await session('misure', keys, roots, live)
  const rows = []
  // Prima si chiude e si conserva l'intero flusso. Il giudice non viene
  // interrogato finché tutte le prove e tutte le parità non sono verificate.
  for (let i = 0; i < keys.length; i += 2) {
    const { id } = keys[i]
    const pair = { [keys[i].role]: answers[i], [keys[i + 1].role]: answers[i + 1] }
    let choice
    try { choice = inspect(roots.get(id), plan.go, pair.stabile, pair.osservato) }
    catch (error) { throw new Error('Divergenza di traccia o di prova per ' + id, { cause: error }) }
    rows.push({ id, ...choice, first: keys[i].role, nsA: pair.stabile.ns, nsObserved: pair.osservato.ns })
  }
  const changes = forced(rows)
  console.log('Parità su', rows.length, 'radici, cambi', changes.length / 2)
  const results = await session('giudice', changes, roots, live)
  const a = read('misure.json'), b = read('giudice.json')
  assert.equal(a.head, b.head)
  assert(a.end <= b.start)
  const children = new Map()
  for (const [i, { id, move }] of changes.entries()) {
    if (!children.has(id)) children.set(id, new Map())
    assert(!children.get(id).has(move))
    children.get(id).set(move, results[i])
  }
  return { rows, children }
}

if (import.meta.main) {
  assert(process.argv.length === 3 && process.argv[2] === 'acquisisci')
  await collect(true)
}
