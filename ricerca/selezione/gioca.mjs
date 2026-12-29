import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { closeSync, constants, copyFileSync, existsSync, openSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { hash } from '../build-tools/provenienza.mjs'
import { openings } from './aperture.mjs'
import * as selection from './base.mjs'

if (import.meta.main) {
  assert(process.argv.length === 3 && process.argv[2] === 'acquisisci')
  await acquire(selection, openings)
}

export async function acquire(settings, checkBook) {
  const { arbiter, binaries, commit, dir, exe, now, path, plan, read, roles, save, tools } = settings
  const freeze = read('congelamento.json')
  const live = binaries()
  assert.deepEqual(freeze.bin, live.bin)
  assert.equal(freeze.fastchess, live.fastchess)
  assert.equal(freeze.archive, live.archive)
  assert.equal(freeze.head, plan.merge)
  assert.notEqual(commit(), freeze.head)
  assert.equal(execFileSync('git', ['status', '--porcelain'], { cwd: dir, encoding: 'utf8' }).trim(), '')
  checkBook()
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

  // Confronta i percorsi dei processi vivi con i file congelati. I log UCI
  // conservano inoltre le opzioni e la modalità effettiva di ogni ricerca.
  let attempts = 0
  const probe = setInterval(() => {
    try {
      const command = 'Get-Process -Name candidato,riferimento -ErrorAction SilentlyContinue | ' +
        'Where-Object { $_.Path } | Select-Object Id,Path | ConvertTo-Json -Compress'
      const result = execFileSync('powershell.exe', ['-NoProfile', '-Command', command],
        { cwd: tools, windowsHide: true, encoding: 'utf8' })
      const found = [JSON.parse(result)].flat()
      const active = roles.map(role => {
        const row = found.find(r => r.Path.toLowerCase() === exe(role).toLowerCase())
        return row && { role, pid: row.Id, hash: hash(exe(role)) }
      })
      if (active.every(Boolean)) {
        log.processes = active
        log.observed = now()
        console.log(now(), 'Processi verificati', active)
        clearInterval(probe)
      }
    } catch {
      // Conserva l'assenza di evidenza se il sistema non consente l'ispezione.
    }
    if (++attempts >= 3) clearInterval(probe)
  }, 4000)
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
  assert.equal(log.processes.length, 2)
}
