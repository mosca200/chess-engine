import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { closeSync, constants, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { hash } from '../build-tools/provenienza.mjs'
import { check, clean, commit, exe, folder, git, now, path, plan, read, save, tools } from './base.mjs'
import { monitor } from './carico.mjs'
import { verifyCost } from './costo.mjs'
import { verify } from './congela.mjs'

const logs = ['arbitro.log', 'eventi.jsonl', 'stdout.log', 'stderr.log']
const binaries = { ...plan.bin, fastchess: plan.fastchess.exe }

function prepare({ instance, args }, seal) {
  const name = folder(instance), cwd = join(tools, name)
  const local = file => join(cwd, file)
  const file = item => name + '/' + item
  assert(!existsSync(path(file('serie.json'))))
  mkdirSync(cwd)
  for (const [role, digest] of Object.entries(binaries)) {
    const target = local(role + '.exe')
    copyFileSync(exe(role), target, constants.COPYFILE_EXCL)
    assert.equal(hash(target), digest)
  }
  copyFileSync(path(file('aperture.pgn')), local('aperture.pgn'), constants.COPYFILE_EXCL)
  const book = hash(local('aperture.pgn'))
  assert.equal(book, seal.files[file('aperture.pgn')])
  const log = { head: commit(), instance, bin: seal.bin, arbiter: seal.fastchess, args,
    book, processes: [], monitorErrors: [], files: {} }
  return { instance, cwd, local, file, log, out: openSync(local('stdout.log'), 'wx'), err: openSync(local('stderr.log'), 'wx') }
}

async function acquire(series, observer) {
  // Nessuna attesa tra gli avvii. Ogni esito, anche un errore, è conservato
  // solo dopo la chiusura dell'ultima istanza. Nessun recupero automatico.
  const base = process.hrtime.bigint()
  const ms = () => Number(process.hrtime.bigint() - base) / 1e6
  const children = series.map(({ log, local, cwd, out, err }) => new Promise(resolve => {
    const finish = status => {
      log.endMs = ms()
      log.end = now()
      log.durationMs = log.endMs - log.startMs
      log.status = status
      resolve()
    }
    log.start = now()
    log.startMs = ms()
    try {
      const child = spawn(local('fastchess.exe'), log.args, { cwd, windowsHide: true, stdio: ['ignore', out, err] })
      log.pid = child.pid
      child.once('error', e => { log.error = e.code })
      child.once('close', (code, signal) => finish({ code, signal }))
    } catch (e) { finish({ error: e.code }) }
    finally { closeSync(out); closeSync(err) }
  }))
  console.log(now(), 'PID arbitri', series.map(s => s.log.pid))
  let pending = Promise.resolve()
  async function observe() {
    try {
      const row = await observer.sample()
      if (row.flags.length) console.log(row.to, 'Avvisi', row.flags)
      for (const { instance, local, log } of series) {
        const processes = row.ours.filter(p => p.instance === instance)
        if (!log.processes.length && processes.length === 3) {
          log.observed = row.to
          log.processes = processes.map(p => ({ ...p, hash: hash(local(p.role + '.exe')) }))
          console.log(row.to, 'Istanza', instance, processes.map(p => [p.role, p.pid, p.priority]))
        }
      }
    } catch (e) {
      for (const { log } of series) log.monitorErrors.push({ time: now(), code: e.code ?? e.name })
    }
  }
  const probe = setInterval(() => { pending = pending.then(observe) }, plan.monitor.intervalMs)
  const progress = setInterval(() => console.log(now(), 'Partite per istanza', series.map(({ local }) => {
    const file = local('partite.pgn')
    return existsSync(file) ? (readFileSync(file, 'utf8').match(/^\[Result /gm) ?? []).length : 0
  })), 30000)
  await Promise.all(children)
  clearInterval(probe)
  clearInterval(progress)
  await pending
  await observe()
  save('carico.json', observer.samples)
  for (const { local, file, log } of series) {
    log.load = hash(path('carico.json'))
    for (const name of [...logs, 'partite.pgn']) {
      if (!existsSync(local(name))) continue
      const bytes = readFileSync(local(name)), raw = name === 'partite.pgn'
      const saved = raw ? name : name + '.gz'
      writeFileSync(path(file(saved)), raw ? bytes : gzipSync(bytes), { flag: 'wx' })
      log.files[saved] = { original: hash(local(name)), stored: hash(path(file(saved))) }
    }
    save(file('serie.json'), log)
    console.log(log.end, 'Istanza', log.instance, log.status, 'durata ms', log.durationMs)
  }
  check(true)
  for (const { log, local } of series) {
    for (const [role, digest] of Object.entries(binaries)) assert.equal(hash(local(role + '.exe')), digest)
    assert.equal(log.head, commit())
    assert.equal(log.status.code, 0)
    assert.equal(log.processes.length, 3)
  }
}

if (import.meta.main) {
  assert(process.argv.length === 3 && process.argv[2] === 'acquisisci')
  clean()
  assert(!existsSync(path('carico.json')))
  assert.equal(git('rev-parse', 'HEAD^'), read('misure.json').head)
  assert.equal(read('ammissione.json').admitted, true)
  verify()
  assert((await verifyCost()).within)
  const seal = check(true)
  const observer = monitor()
  try {
    await observer.ready()
    const series = plan.instances.map(item => prepare(item, seal))
    await acquire(series, observer)
  } finally { observer.close() }
}
