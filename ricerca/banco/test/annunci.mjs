// Copie in memoria degli annunci e delle risposte R01, senza eseguibili.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { apri } from '../manifesto.mjs'
import { rileggi } from '../grezzi.mjs'
import { validatePlan } from '../piano.mjs'
import { checkGreeting, examiner } from '../resoconto.mjs'

const read = file => readFileSync(new URL('../../runs/20261224T104958708Z-R01/' + file, import.meta.url))
const rows = file => gunzipSync(read(file)).toString().trimEnd().split('\n').map(l => JSON.parse(l))
const historical = JSON.parse(read('finale/manifesto.json'))
const greetings = JSON.parse(read('finale/grezzi/indice.json')).greetings
const legacy = greetings.identity.old
const modern = greetings.identity.new

const dir = fileURLToPath(new URL('../../runs/20261229T140529307Z-R01-REV1/confronto', import.meta.url))
const rev1 = apri(dir)
const verify = await examiner(rev1)
const index = await rileggi(dir, rev1.digest, rev1.schedule, verify.check)
const original = structuredClone(verify.finish(index).products)
const catalogs = { old: 'modern', new: 'modern' }

// Si interviene dopo il controllo dei sigilli. Annotare anche i prodotti
// identici permette di riprodurre il falso positivo della base.
for (const groups of [['edges'], ['identity', 'edges']]) for (const roles of [['old'], ['old', 'new']]) {
  test('REV1 senza ProfileSearch in ' + groups.join('+') + ' per ' + roles.join('+'), () => {
    const copy = structuredClone(index)
    for (const group of groups) for (const role of roles) {
      const actual = copy.greetings[group][role]
      assert.deepEqual(actual, modern)
      actual.splice(5, 1)
    }
    const group = groups[0]
    const missed = []
    for (const [phase, check] of [
      ['acquisizione', () => checkGreeting(group, copy.greetings[group], catalogs)],
      ['rilettura', () => assert.deepEqual(verify.finish(copy).products, original)]
    ]) {
      try { check() } catch (error) {
        assert.match(error.message, new RegExp('Annuncio UCI ' + group + '/old'))
        continue
      }
      missed.push(phase)
    }
    assert.deepEqual(missed, [], 'Rimozione accettata in ' + missed.join(' e '))
  })
}

const v3 = { ...rev1.plan, version: 3, catalogs }
const { executables } = rev1.manifest
const unknown = { old: { sha256: 'a'.repeat(64) }, new: { sha256: 'b'.repeat(64) } }

test('Piano v3, attese esplicite e compatibili con binari, profilo e go mate', () => {
  const validate = plan => validatePlan(plan, rev1.sample, executables)
  validate(v3)
  for (const invalid of [undefined, null, {}, { old: 'modern' }, { new: 'modern' },
    { ...catalogs, edges: 'legacy' }, { ...catalogs, old: ['modern'] }, { ...catalogs, new: 'auto' }])
    assert.throws(() => validate({ ...v3, catalogs: invalid }), /Catalog.* UCI/)
  for (const role of ['old', 'new'])
    assert.throws(() => validate({ ...v3, catalogs: { ...catalogs, [role]: 'legacy' } }),
      new RegExp('incompatibile con il binario ' + role))
  assert.throws(() => validatePlan({ ...v3, catalogs: { old: 'modern', new: 'legacy' } },
    rev1.sample, unknown), /moderno richiesto/)
  assert.throws(() => validatePlan({ ...v3, catalogs: { old: 'legacy', new: 'legacy' },
    phases: { mini: ['profile'] } }, rev1.sample, unknown), /moderno richiesto/)
  assert.throws(() => validate({ ...v3, mate: { ...v3.mate, expect: { new: 'refused' } } }), /Attese go mate/)
  checkGreeting('profile', greetings.profile, catalogs)
  assert.throws(() => checkGreeting('profile', { new: legacy }, catalogs), /Annuncio UCI profile\/new/)
})

test('Piani v1 e v2, identità storiche e coerenza anche con un binario sconosciuto', async () => {
  const parity = JSON.parse(read('parita/manifesto.json'))
  for (const [manifest, pair] of [[parity, { old: legacy, new: legacy }], [historical, greetings.identity]]) {
    const plan = { ...rev1.plan, version: 1, mate: historical.plan.mate }
    // Solo due fasi del confronto minimo, per isolare gli annunci.
    const schedule = { identity: rev1.schedule.identity, edges: rev1.schedule.edges }
    const counts = { identity: 1, edges: 16 }
    const replay = await examiner({ plan, sample: rev1.sample, schedule, manifest: { ...manifest, calendar: { counts } } })
    for (const phase of Object.keys(schedule)) {
      const data = gunzipSync(readFileSync(dir + '/grezzi/' + phase + '.jsonl.gz')).toString()
      for (const line of data.trimEnd().split('\n')) {
        const { row, raw } = JSON.parse(line)
        replay.check(phase, row, raw)
      }
    }
    const phases = { identity: index.phases.identity, edges: index.phases.edges }
    const finish = hello => replay.finish({ phases, greetings: { identity: hello, edges: hello } })
    finish(pair)
    for (const role of ['old', 'new']) {
      const other = pair[role] === legacy ? modern : legacy
      assert.throws(() => finish({ ...pair, [role]: other }), new RegExp('Annuncio UCI identity/' + role))
    }
  }
  const replay = await examiner({ ...rev1, manifest: { ...rev1.manifest, executables: unknown } })
  const copy = await rileggi(dir, rev1.digest, rev1.schedule, replay.check)
  replay.finish(copy)
  copy.greetings.edges.old = legacy
  assert.throws(() => replay.finish(copy), /Annuncio UCI edges\/old/)
})

for (const [old, candidate] of [['legacy', 'legacy'], ['legacy', 'modern'], ['modern', 'modern']]) {
  test('Piano v3, acquisizione e rilettura ' + old + '/' + candidate, async () => {
    const plan = { ...v3, catalogs: { old, new: candidate } }
    validatePlan(plan, rev1.sample, unknown)
    const replay = await examiner({ ...rev1, plan, manifest: { ...rev1.manifest, plan, executables: unknown } })
    const copy = await rileggi(dir, rev1.digest, rev1.schedule, replay.check)
    const groups = ['identity', 'edges', 'mate']
    const pair = { old: old === 'legacy' ? legacy : modern, new: candidate === 'legacy' ? legacy : modern }
    for (const group of groups) {
      checkGreeting(group, pair, plan.catalogs)
      copy.greetings[group] = structuredClone(pair)
    }
    replay.finish(copy)
    const missing = structuredClone(copy)
    delete missing.greetings.mate
    assert.throws(() => replay.finish(missing), /Sessioni UCI/)

    let rejected = 0
    for (const targets of [...groups.map(group => [group]), groups]) {
      for (const roles of [['old'], ['new'], ['old', 'new']]) {
        const optionCount = Math.min(...roles.map(role => pair[role].length - 3))
        for (let i = 2; i < 2 + optionCount; i++) {
          for (const alter of [l => l.toSpliced(i, 0, l[i]), l => l.toSpliced(i, 1),
            l => l.with(i, l[i].replace(/default \w+/, 'default inatteso'))]) {
            const bad = structuredClone(copy)
            for (const group of targets) for (const role of roles) bad.greetings[group][role] = alter(pair[role])
            const reason = new RegExp('Annuncio UCI ' + targets[0] + '/' + roles[0])
            assert.throws(() => checkGreeting(targets[0], bad.greetings[targets[0]], plan.catalogs), reason)
            assert.throws(() => replay.finish(bad), reason)
            rejected++
          }
        }
      }
    }
    console.log(old + '/' + candidate, rejected, 'alterazioni respinte sia in acquisizione sia in rilettura')
  })
}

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
