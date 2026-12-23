import assert from 'node:assert/strict'
import { createReadStream, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { createGunzip, gunzipSync } from 'node:zlib'
import { parse } from '../misure/controlli.mjs'
import { replay, root as legalOrder } from '../ordine/diagnosi.mjs'
import { expected, flatten, hash, isQuestion, lines, prepare, read, runs } from './piano.mjs'

const level = ({ move, lower, upper, nodes }) => [move, lower, upper, nodes]
const equalCounts = r => [r.iterations.map(level), r.nodes, r.qnodes, r.evaluations, r.hits, r.probes,
  r.researches, r.questions, r.interrupted, r.open, r.decisions]
export const isDefense = s => s.startsWith('info string defense ')

export function validateLevels(row, reference, exact) {
  const name = row.id + ' ' + row.code
  if (reference) {
    // Confronto con i tre livelli storici anche ad opzione accesa.
    const n = row.reuse ? 3 : 4
    assert.deepEqual(row.iterations.slice(0, n).map(level), reference.iterations.slice(0, n).map(level), name)
    if (!row.reuse) assert.deepEqual(equalCounts(row), equalCounts(reference), name + ' contatori storici')
  }
  if (exact) {
    for (const [i, it] of row.iterations.entries()) {
      const pvs = exact.iterations[i]
      assert.equal(pvs.lower, pvs.upper)
      assert.equal(it.move, pvs.move, name + ' mossa d' + (i + 1))
      assert(it.lower <= pvs.lower && pvs.upper <= it.upper, name + ' valore d' + (i + 1))
      if (row.mode === 'PVS') assert.equal(it.lower, it.upper)
    }
  }
}

function validator({ positions, refs, questions }) {
  const seen = new Map(), warmup = new Map()
  return function validate(trial, trace = false) {
    const p = positions.get(trial.id)
    const raw = trial.lines
    const ordinary = trace ? raw.filter(s => !isDefense(s) && !isQuestion(s)) : raw
    const row = parse({ ...trial, lines: ordinary }, p)
    const key = row.id + '/' + row.code
    const reference = refs.get(row.id + '/' + row.mode)
    const exact = refs.get(row.id + '/PVS')
    if (p.group) {
      assert(reference && exact)
      validateLevels(row, reference, exact)
    } else {
      if (!warmup.has(row.id)) warmup.set(row.id, [])
      const group = warmup.get(row.id)
      group.push(row)
      if (group.length === 4) {
        for (const r of group) validateLevels(r, group.find(t => !t.reuse && t.mode === r.mode), group[2])
      }
    }
    if (trace) {
      assert(seen.has(key) && raw.some(isDefense), 'Traccia o misura mancante ' + key)
      if (row.mode === 'PVS') assert(!raw.some(isQuestion))
      else {
        replay(legalOrder(p), { ...row, lines: raw })
        const historical = questions.get(row.id)
        const prefix = s => !row.reuse || s.split(' ')[3] === '3'
        assert.deepEqual(raw.filter(isQuestion).filter(prefix), historical.filter(prefix), key + ' domande storiche')
      }
    }
    if (!seen.has(key)) seen.set(key, equalCounts(row))
    else assert.deepEqual(equalCounts(row), seen.get(key), key + ' conteggi non ripetibili')
    return { ...row, lines: raw }
  }
}

export function frozen(id, live = false) {
  assert.match(id ?? '', /^\d{8}T\d{9}Z-T03-04-d4$/, 'Indicare una raccolta T03-04-d4')
  const dir = join(runs, id)
  const manifest = read(join(dir, 'manifest.json'))
  const manifestHash = hash(join(dir, 'manifest.json'))
  assert.equal(manifest.id, id)
  assert.equal(readFileSync(join(dir, 'manifest.sha256'), 'utf8'), manifestHash + '  manifest.json\n')
  const setup = prepare(manifest.config.suite, live)
  assert.deepEqual(manifest.config, setup.config)
  const calendar = join(dir, 'calendario.jsonl.gz')
  assert.equal(hash(calendar), manifest.calendarHash)
  assert(gunzipSync(readFileSync(calendar)).equals(Buffer.from(lines(flatten(setup.plan)))))
  return { dir, manifest, manifestHash, ...setup, validate: validator(setup) }
}

// Anche la lettura delle tracce avviene per ricerca, senza tenere in memoria
// l'intero albero di tutte le configurazioni.
export async function loadRun(id, inspect) {
  const run = frozen(id)
  const { dir, manifest, manifestHash, plan, positions, validate } = run
  const status = read(join(dir, 'raccolta.json'))
  assert(status.ok, 'Raccolta incompleta, vedere anomalie.json e raccolta.json')
  assert.equal(status.manifestHash, manifestHash)
  assert.deepEqual(status.completed, expected)
  assert.deepEqual(read(join(dir, 'anomalie.json')), [])
  assert.deepEqual(status.greetings.misure, status.greetings.tracce)
  assert(status.greetings.misure.includes('option name ReuseDefense type check default false'))
  assert.equal(status.greetings.misure.at(-1), 'uciok')
  assert(manifest.frozen <= status.start && status.start <= status.startTiming &&
    status.startTiming <= status.endTiming && status.endTiming <= status.end)
  const rows = []
  for (const [phase, schedule] of Object.entries(plan)) {
    const file = join(dir, phase + '.jsonl.gz')
    assert.equal(hash(file), status.sha256[phase], phase)
    const input = createReadStream(file).pipe(createGunzip())
    let i = 0
    for await (const line of createInterface({ input, crlfDelay: Infinity })) {
      const trial = JSON.parse(line)
      const { lines, wallMs, ...item } = trial
      assert.deepEqual(item, schedule[i], phase + ' riga ' + (i + 1))
      const p = positions.get(trial.id)
      try {
        const row = validate(trial, phase === 'tracce')
        if (phase === 'misure') rows.push(row)
        if (phase === 'tracce') inspect(p, row, i + 1)
      } catch (error) {
        throw new Error(phase + ' riga ' + (i + 1) + ' ' + p.fen + '\n' + error.message, { cause: error })
      }
      i++
    }
    assert.equal(i, schedule.length)
  }
  return { ...run, status, rows }
}
