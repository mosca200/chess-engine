// Copie in memoria degli annunci e delle risposte R01, senza eseguibili.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { validatePlan } from '../piano.mjs'
import { checkGreeting, examiner } from '../resoconto.mjs'

const read = file => readFileSync(new URL('../../runs/20261224T104958708Z-R01/' + file, import.meta.url))
const rows = file => gunzipSync(read(file)).toString().trimEnd().split('\n').map(l => JSON.parse(l))
const historical = JSON.parse(read('finale/manifesto.json'))
const greetings = JSON.parse(read('finale/grezzi/indice.json')).greetings
const legacy = greetings.identity.old
const modern = greetings.identity.new

test('Annunci in acquisizione e rilettura con R01 su entrambi i lati', async () => {
  const [{ row, raw }] = rows('finale/grezzi/identity.jsonl.gz')
  const schedule = { identity: [row] }
  const manifest = { stage: 'finale', calendar: { counts: { identity: 1 } } }
  const verify = await examiner({ plan: historical.plan, sample: [historical.sample[0]], schedule, manifest })
  verify.check('identity', row, raw)
  const collect = pair => checkGreeting('identity', pair, schedule)
  const replay = pair => verify.finish({ phases: { identity: { rows: 1 } }, greetings: { identity: pair } })
  for (const check of [collect, replay]) {
    check({ old: modern, new: modern })
    check({ old: legacy, new: legacy })
    check(greetings.identity)
    assert.throws(() => check({ old: modern, new: legacy }))
    for (const i of [2, 3, 4, 5]) {
      const altered = modern[i].replace(/default \w+/, 'default inatteso')
      for (const bad of [modern.toSpliced(i, 0, modern[i]), modern.toSpliced(i, 1), modern.with(i, altered)]) {
        assert.throws(() => check({ old: modern, new: bad }))
        // La sola rimozione di ProfileSearch dal riferimento riproduce l'annuncio storico.
        if (i !== 5 || bad.length !== legacy.length) {
          assert.throws(() => check({ old: bad, new: modern }))
          assert.throws(() => check({ old: bad, new: bad }))
        }
      }
    }
  }
})

test('Profilo obbligatorio per il candidato quando previsto dal calendario', () => {
  const schedule = { profile: [{}] }
  checkGreeting('profile', greetings.profile, schedule)
  assert.throws(() => checkGreeting('identity', { old: legacy, new: legacy }, schedule))
  assert.throws(() => checkGreeting('profile', { new: legacy }, schedule))
  assert.throws(() => checkGreeting('profile', { new: modern.with(3, modern[4]) }, schedule))
})

const bothStopped = rows('parita/grezzi/mate.jsonl.gz').map(r => r.raw)
const [stopped, refused] = rows('finale/grezzi/mate.jsonl.gz').map(r => r.raw)
const planFor = expect => ({ ...historical.plan, version: 2, phases: { mini: ['mate'] },
  mate: { ...historical.plan.mate, expect } })
const probe = async (plan, stage) => {
  const { check } = await examiner({ plan, sample: [], schedule: {}, manifest: { stage } })
  return (engine, raw) => check('mate', { engine }, raw)
}

test('go mate 1 in v1 conserva timeout/timeout in parita e timeout/refused in finale', async () => {
  const parity = await probe(historical.plan, 'parita')
  parity('old', bothStopped[0])
  parity('new', bothStopped[1])
  assert.throws(() => parity('new', refused))
  const final = await probe(historical.plan, 'finale')
  final('old', stopped)
  final('new', refused)
  assert.throws(() => final('old', refused), error => {
    console.log('V1, secondo record di finale/grezzi/mate.jsonl.gz come old ·', error.message)
    return error.message === 'Comportamento storico inatteso'
  })
  assert.throws(() => final('new', stopped))
})

for (const [old, current] of [['timeout', 'timeout'], ['timeout', 'refused'], ['refused', 'refused']]) {
  test('go mate 1 in v2 esige ' + old + '/' + current + ', inclusi stop, diagnostica e ripartenza', async () => {
    const plan = planFor({ old, new: current })
    const check = await probe(plan, 'mini')
    for (const [engine, expected] of Object.entries(plan.mate.expect)) {
      const fixed = expected === 'refused'
      const raw = fixed ? refused : stopped
      check(engine, raw)
      assert.throws(() => check(engine, fixed ? stopped : refused))
      const bad = structuredClone(raw)
      if (fixed) bad.response.lines[0] = 'info string errore generico'
      else bad.response.stopNs = null
      assert.throws(() => check(engine, bad))
      assert.throws(() => check(engine, { ...raw, recovery: stopped.response }))
    }
    validatePlan(plan, historical.sample)
  })
}

test('Il piano v2 rifiuta attese mancanti, ambigue o sconosciute', () => {
  for (const expect of [{ old: 'timeout' }, { new: 'timeout' }, { mini: 'refused' },
    { old: 'refused', new: 'altro' }, { old: 'refused', new: 'refused', mini: 'timeout' }])
    assert.throws(() => validatePlan(planFor(expect), historical.sample))
})
