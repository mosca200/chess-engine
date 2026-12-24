import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { clocks, mate } from './orologi.mjs'
import { games } from './partite.mjs'
import { crea } from './grezzi.mjs'
import { apri } from './manifesto.mjs'
import { open } from './sessione.mjs'
import { examiner, checkGreeting } from './resoconto.mjs'

const now = () => new Date().toISOString()

// Sessioni distinte per le fasi. Solo il riscaldamento e il cronometro
// condividono i due processi. Non si apre il riferimento per il profilo.
async function withEngines(trial, group, greetings, callback) {
  const sessions = {}
  let failed
  try {
    const engines = group === 'mate' ? [] : group === 'profile' ? ['new'] : ['old', 'new']
    for (const key of engines)
      sessions[key] = await open(trial.executables[key], { timeoutMs: trial.plan.timeoutMs })
    if (engines.length) {
      const hello = Object.fromEntries(engines.map(key => [key, sessions[key].greeting]))
      checkGreeting(group, hello, trial.schedule)
      greetings[group] = hello
    }
    await callback(sessions)
  } catch (error) {
    failed = error
    throw error
  } finally {
    const closed = await Promise.allSettled(Object.values(sessions).map(s => s.close()))
    const fault = closed.find(result => result.status === 'rejected')
    if (!failed && fault) throw fault.reason
  }
}

export async function collect(dir) {
  const trial = apri(dir, true)
  const { schedule, digest, plan, executables } = trial
  const verify = await examiner(trial)
  const sink = await crea(dir, digest, schedule)
  const meta = { start: now(), greetings: {}, phases: {} }
  let pending
  async function run(phase, sessions) {
    const list = schedule[phase]
    const start = now()
    console.log(start, phase, list.length)
    for (const [i, row] of list.entries()) {
      pending = { phase, index: i + 1, row }
      let raw
      if (phase === 'mate') raw = await mate(executables[row.engine], plan.mate.timeoutMs)
      else if (phase === 'clocks') raw = await clocks(sessions, plan.clocks)
      else if (phase === 'games') raw = await games(sessions, plan.games)
      else {
        pending.request = verify.pair.request(phase, row)
        raw = await verify.pair.collect(sessions, phase, row)
      }
      pending.raw = raw
      verify.check(phase, row, raw)
      await sink.scrivi(phase, row, raw)
      pending = undefined
      if ((i + 1) % 320 === 0) console.log(now(), phase, i + 1, '/', list.length)
    }
    meta.phases[phase] = { start, end: now(), rows: list.length }
  }
  try {
    for (const group of Object.keys(schedule)) {
      if (group === 'warmup') continue
      await withEngines(trial, group, meta.greetings, async sessions => {
        if (group === 'time') await run('warmup', sessions)
        await run(group, sessions)
      })
    }
    assert.equal(apri(dir, true).digest, digest, 'Manifesto cambiato durante la prova')
    return await sink.chiudi({ ...meta, end: now() })
  } catch (error) {
    const { message, difference, partial, exchange, clocks, games } = error
    const record = { digest, ...meta, end: now(), message, difference, pending, partial, exchange, clocks, games }
    writeFileSync(join(dir, 'prima-divergenza.json'), JSON.stringify(record, null, 2) + '\n', { flag: 'wx' })
    await sink.annulla(error)
    throw error
  }
}
