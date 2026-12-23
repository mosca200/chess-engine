import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { bootstrapSeed, hash, root, schedule, seed, warmup } from '../misure/piano.mjs'
import { comparator, parse } from '../misure/controlli.mjs'
import { approved, checkedSuite, directive } from './build.mjs'
import { keys, indexPositions } from './simmetrie.mjs'

export const runs = join(root, 'runs')
export const modes = ['PVS', 'Soglia', 'SogliaConferma']
export const expected = { riscaldamento: 6, misure: 8640, tracce: 1920 }
export const protocol = {
  command: 'go depth 4', modes, threads: 1, ttMiB: 120, coldGenerationPerGo: true, warmup,
  clock: 'process.hrtime.bigint, go -> bestmove', traceSeparateProcess: true,
  seed, rotation: 'T03-02', timedReplicas: 3, bootstrapSeed, resamples: 10000, expected,
  primary: '100 * (sum(SogliaConferma d4-d3) - sum(Soglia d4-d3)) / sum(Soglia d4-d3)',
  decision: '960 FEN, controlli superati, IC primario interamente negativo e tempo esterno totale <= Soglia'
}
export const read = path => JSON.parse(readFileSync(path))
export const json = x => JSON.stringify(x, null, 2) + '\n'
export const lines = items => items.map(p => JSON.stringify(p)).join('\n') + '\n'
export const records = path => gunzipSync(readFileSync(path)).toString().trimEnd().split('\n').map(s => JSON.parse(s))
export const scripts = [
  'replica/build.mjs', 'replica/simmetrie.mjs', 'replica/campione.mjs', 'replica/dati/fonte.json',
  'replica/congela.mjs', 'replica/protocollo.mjs', 'replica/misura.mjs',
  '../laboratorio/alberi.mjs', 'misure/piano.mjs', 'misure/sessione.mjs', 'misure/controlli.mjs',
  'ordine/diagnosi.mjs', 'ordine/conferma.mjs', 'ordine/statistiche.mjs'
]
export const digests = (dir, files) => Object.fromEntries(files.map(f => [f, hash(join(dir, f))]))
export const archives = ['campione.json', 'storico.jsonl.gz', 'esclusioni.jsonl.gz', 'generatore.jsonl.gz', 'calendario.jsonl.gz']

export function calendar(cases, preparation) {
  // Esattamente la stessa rotazione di T03-02, estesa a 960 FEN.
  const timed = schedule(cases, seed).filter(t => t.budget === 't50').map(t =>
    ({ ...t, mode: t.mode === 'AlphaBeta' ? 'SogliaConferma' : t.mode, budget: 'd4' }))
  const trials = (sample, methods) => sample.flatMap(({ id }) =>
    methods.map((mode, i) => ({ id, budget: 'd4', rep: 1, slot: i + 1, mode })))
  const plan = { riscaldamento: trials(preparation, modes), misure: timed, tracce: trials(cases, modes.slice(1)) }
  const slots = new Map()
  for (const [phase, rows] of Object.entries(plan)) assert.equal(rows.length, expected[phase])
  for (const t of timed) {
    const key = t.id + '/' + t.mode
    if (!slots.has(key)) slots.set(key, [])
    const seen = slots.get(key)
    assert.equal(t.rep, seen.length + 1)
    assert(!seen.includes(t.slot))
    seen.push(t.slot)
  }
  assert.equal(slots.size, 2880)
  return plan
}

export const flatten = plan => Object.entries(plan).flatMap(([phase, list]) => list.map(t => ({ phase, ...t })))

function validator(positions) {
  const compare = comparator(), counters = new Map()
  return function validate(trial, trace = false) {
    const position = positions.get(trial.id)
    const lines = trace ? trial.lines.filter(s => !/^info string (candidate|question) /.test(s)) : trial.lines
    const row = parse({ ...trial, lines }, position)
    compare(row)
    const key = row.id + '/' + row.mode
    const counts = [row.qnodes, row.evaluations, row.hits, row.questions, row.probes, row.researches, row.open]
    if (counters.has(key)) assert.deepEqual(counts, counters.get(key), key + ' contatori diversi')
    else counters.set(key, counts)
    return { ...row, lines: trial.lines }
  }
}

export function frozen(id) {
  assert.match(id ?? '', /^\d{8}T\d{9}Z-T03-03-d4$/, 'Indicare il campione congelato')
  const dir = join(runs, id)
  const manifestHash = hash(join(dir, 'manifest.json'))
  assert.equal(readFileSync(join(dir, 'manifest.sha256'), 'utf8'), manifestHash + '  manifest.json\n')
  const manifest = read(join(dir, 'manifest.json'))
  const { build, cases, preparation } = manifest
  assert.equal(manifest.id, id)
  assert.deepEqual(manifest.protocol, protocol)
  // La replica pubblicata identifica i sorgenti di a624484. Il manifesto
  // fissa gli hash originali anche dopo l'evoluzione del motore e del client.
  const archived = id === '20261223T230937570Z-T03-03-d4'
  if (archived) {
    assert.equal(manifestHash, '23e3954919f4d9f85344352d8aa73b7a0f91336ed2a71787e8f2a0a6f0288b2d')
    for (const file of scripts) {
      if (!['misure/sessione.mjs', 'replica/protocollo.mjs'].includes(file))
        assert.equal(hash(join(root, file)), manifest.scripts[file], file)
    }
  } else assert.deepEqual(manifest.scripts, digests(root, scripts))
  assert.deepEqual(manifest.sha256, digests(dir, archives))
  const { report, test } = checkedSuite(build.suite)
  assert.equal(build.approved, approved)
  assert.equal(build.directive, directive)
  assert.equal(build.suiteHash, hash(report))
  assert.equal(build.binary, test.sha256['build/motore.exe'])
  assert.equal(build.generator, test.sha256['build/regole.exe'])
  for (const [file, digest] of Object.entries(test.sha256)) {
    if (archived && (file.startsWith('src/') || file.startsWith('tests/'))) continue
    if (!file.startsWith('build/') && !file.includes('node_modules/')) assert.equal(hash(join(root, file)), digest, file)
  }

  const sampling = read(join(dir, 'campione.json'))
  const history = records(join(dir, 'storico.jsonl.gz'))
  const exclusions = records(join(dir, 'esclusioni.jsonl.gz'))
  assert.equal(history.length, 1760)
  assert.equal(sampling.sampleSeed, 30303)
  assert.deepEqual(sampling.source, read(join(root, 'replica/dati/fonte.json')))
  for (const s of [sampling.source, sampling.source.original, sampling.pilot]) assert.equal(hash(join(root, s.file)), s.sha256)
  for (const [file, s] of Object.entries(sampling.files)) assert.equal(hash(join(root, file)), s.sha256)
  assert.equal(cases.length, 960)
  assert.equal(sampling.examined, cases.length + exclusions.length)
  assert.deepEqual([...cases, ...exclusions].map(p => p.rank).sort((a, b) => a - b),
    Array.from({ length: sampling.examined }, (_, i) => i + 1))
  const past = indexPositions(history), current = indexPositions()
  for (const p of [...history, ...cases]) assert.deepEqual({ key: p.key, orbit: p.orbit }, keys(p.fen))
  for (const [i, p] of cases.entries()) {
    assert.equal(p.group, i < 480 ? 'breve' : 'lunga')
    assert(p.group === 'breve' ? p.plies === 4 : p.plies >= 6)
    assert(p.pieces >= 10 && p.legal.length >= 2 && p.legal.length === new Set(p.legal).size)
    assert.equal(past.collision(p), undefined, p.id)
    assert.equal(current.collision(p), undefined, p.id)
    current.add(p)
  }
  assert.deepEqual(preparation.map(p => p.fen), warmup)
  for (const p of preparation) assert(!current.orbits.has(keys(p.fen).orbit))
  const all = [...cases, ...preparation]
  assert.deepEqual(records(join(dir, 'generatore.jsonl.gz')), all.map(p => ({ id: p.id, moves: p.legal })))
  const positions = new Map(all.map(p => [p.id, p]))
  assert.equal(positions.size, 962)
  const plan = calendar(cases, preparation)
  assert.deepEqual(records(join(dir, 'calendario.jsonl.gz')), flatten(plan))
  return { dir, manifestHash, manifest, sampling, history, exclusions, plan, positions, validate: validator(positions) }
}

export function loadRun(id) {
  const frozenRun = frozen(id)
  const { dir, manifestHash, manifest, plan, validate, positions } = frozenRun
  const status = read(join(dir, 'raccolta.json'))
  assert.equal(status.manifestHash, manifestHash)
  assert.ok(status.ok, 'Raccolta incompleta, vedere anomalie.json e raccolta.json')
  assert.deepEqual(read(join(dir, 'anomalie.json')), [])
  assert.deepEqual(status.completed, expected)
  assert.deepEqual(status.greetings.misure, status.greetings.tracce)
  assert.equal(status.greetings.misure.at(-1), 'uciok')
  assert(status.greetings.misure.includes('option name TraceQuestions type check default false'))
  assert(manifest.frozen <= status.start && status.start <= status.endTiming && status.endTiming <= status.end)
  function load(phase) {
    const file = join(dir, phase + '.jsonl.gz')
    assert.equal(hash(file), status.sha256[phase], phase)
    const raw = records(file)
    assert.equal(raw.length, plan[phase].length, phase)
    return raw.map((trial, i) => {
      const { lines, wallMs, ...entry } = trial
      assert.deepEqual(entry, plan[phase][i], phase + ' riga ' + (i + 1))
      try {
        return validate(trial, phase === 'tracce')
      } catch (error) {
        throw new Error(phase + ' riga ' + (i + 1) + ' FEN ' + positions.get(entry.id).fen + '\n' +
          error.message, { cause: error })
      }
    })
  }
  load('riscaldamento')
  return { ...frozenRun, status, rows: load('misure'), traces: load('tracce') }
}
