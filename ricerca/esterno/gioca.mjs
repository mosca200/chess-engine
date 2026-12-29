import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { closeSync, constants, copyFileSync, existsSync, openSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { hash } from '../build-tools/provenienza.mjs'
import { openings } from './aperture.mjs'
import { arbiter, binaries, checkEnvironment, commit, dir, exe, now, path, plan, read, save, tools } from './base.mjs'
import { monitor } from './carico.mjs'

const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()

if (import.meta.main) {
  assert(process.argv.length === 3 && process.argv[2] === 'acquisisci')
  assert.equal(git('branch', '--show-current'), 'esperimenti/p04-05')
  assert.equal(git('rev-parse', 'HEAD^'), plan.mandate)
  assert.equal(git('status', '--porcelain'), '')
  assert.equal(git('diff', plan.mandate, '--', ':(top)ORCHESTRATORE.md'), '')
  openings()
  checkEnvironment()
  const live = binaries()
  const observer = monitor()
  try {
    await observer.ready()
    await acquire(live, observer)
  } finally { observer.close() }
}

async function acquire(live, observer) {
  const freeze = read('congelamento.json')
  const local = name => join(tools, name)
  const logs = ['arbitro.log', 'eventi.jsonl', 'stdout.log', 'stderr.log']
  for (const name of [...logs, 'partite.pgn', 'aperture.pgn', 'config.json']) assert(!existsSync(local(name)), name)
  assert(!existsSync(path('partite.pgn')) && !existsSync(path('serie.json')))
  copyFileSync(path('aperture.pgn'), local('aperture.pgn'), constants.COPYFILE_EXCL)
  const out = openSync(local('stdout.log'), 'wx'), err = openSync(local('stderr.log'), 'wx')
  const log = { head: commit(), start: now(), bin: freeze.bin, arbiter: hash(arbiter), args: plan.fastchess.args,
    book: hash(local('aperture.pgn')), processes: [], files: {} }
  assert.equal(log.book, freeze.files['aperture.pgn'])
  const start = process.hrtime.bigint()
  const child = spawn(arbiter, log.args, { cwd: tools, windowsHide: true, stdio: ['ignore', out, err] })
  log.pid = child.pid
  closeSync(out)
  closeSync(err)

  // Solo osservazione dopo l'avvio. Anche in caso di avvisi si conserva
  // l'intera serie e si lascia all'arbitro il controllo delle partite.
  let pending = Promise.resolve()
  log.monitorErrors = []
  async function observe() {
    try {
      const row = await observer.sample()
      if (row.flags.length) console.log(row.to, 'Avvisi di carico', row.flags)
      if (!log.processes.length && row.ours.length === 3) {
        log.observed = row.to
        log.processes = row.ours.map(p => ({ ...p, hash: hash(exe(p.role)) }))
        console.log(row.to, 'Processi verificati', log.processes)
      }
    } catch (e) {
      log.monitorErrors.push({ time: now(), code: e.code ?? e.name })
    }
  }
  const probe = setInterval(() => { pending = pending.then(observe) }, plan.monitor.intervalMs)
  let n = 0
  const progress = setInterval(() => {
    if (!existsSync(local('partite.pgn'))) return
    const pgn = readFileSync(local('partite.pgn'), 'utf8')
    const count = (pgn.match(/^\[Result /gm) ?? []).length
    if (count > n) console.log(now(), 'PGN', n = count, '/', 2 * plan.rounds)
  }, 30000)

  const status = await new Promise(resolve => {
    child.on('error', e => resolve({ error: e.code }))
    child.on('close', (code, signal) => resolve({ code, signal }))
  })
  clearInterval(probe)
  clearInterval(progress)
  log.durationMs = Number(process.hrtime.bigint() - start) / 1e6
  log.end = now()
  log.status = status
  await pending
  await observe()
  save('carico.json', observer.samples)
  log.load = hash(path('carico.json'))
  for (const name of [...logs, 'partite.pgn']) {
    if (!existsSync(local(name))) continue
    const bytes = readFileSync(local(name))
    const raw = name === 'partite.pgn'
    const saved = raw ? name : name + '.gz'
    writeFileSync(path(saved), raw ? bytes : gzipSync(bytes), { flag: 'wx' })
    log.files[saved] = { original: hash(local(name)), stored: hash(path(saved)) }
  }
  save('serie.json', log)
  console.log(log.end, 'Fine serie', status, 'durata ms', log.durationMs)
  assert.deepEqual(binaries(), live)
  assert.equal(log.head, commit())
  assert.equal(status.code, 0)
  assert.equal(log.processes.length, 3)
}
