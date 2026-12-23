import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { bootstrapSeed, hash, root, schedule, seed, warmup } from '../misure/piano.mjs'
import { comparator, parse } from '../misure/controlli.mjs'
import { verify } from '../misure/verifica.mjs'

export const runs = join(root, 'runs')
const suiteId = /^\d{8}T\d{9}Z-T03-0[12]$/
export const read = path => JSON.parse(readFileSync(path))
export const jsonLines = bytes => bytes.toString().trimEnd().split('\n').map(line => JSON.parse(line))
export const approvedU3 = '20261223T222011512Z-T03-01-d4'

// Il riepilogo usa solo gli archivi pubblicati. Prima di una nuova misura si
// controllano anche motore, sorgenti e dipendenze usati nella suite locale.
export function prepare(suite, live = false) {
  assert.match(suite ?? '', suiteId, 'Eseguire verifica.ps1 prima della misura')
  const report = join(runs, suite, 'verifica.json')
  const test = read(report)
  assert.ok(test.id === suite && test.ok && test.tests.length === 5 && test.tests.every(t => t.code === 0))
  assert.equal(test.measurements.ttBytes, 120 * 2 ** 20)
  if (live) {
    for (const [file, digest] of Object.entries(test.sha256)) assert.equal(hash(join(root, file)), digest, file)
    assert.match(readFileSync(join(root, 'build/CMakeCache.txt'), 'utf8'), /^CMAKE_BUILD_TYPE:STRING=Release\s*$/m)
  }
  const confirmation = suite.endsWith('T03-02')
  const variant = confirmation ? 'SogliaConferma' : 'SogliaU3'
  const modes = ['PVS', 'Soglia', variant]
  const previous = confirmation ? approvedU3 : '20261223T214130553Z-T02-01C'
  const old = confirmation ? loadRun(previous) : verify(previous)
  const { cases, sources } = confirmation ? old.config : old.manifest
  const generator = join(runs, suite, 'generatore.jsonl')
  const legal = new Map(jsonLines(readFileSync(generator)).map(p => [p.fen, p.moves]))
  for (const p of cases) assert.deepEqual(legal.get(p.fen), p.legal, p.id)
  const preparation = warmup.map((fen, i) => {
    assert.ok(legal.has(fen) && cases.every(p => p.fen.split(' ')[0] !== fen.split(' ')[0]))
    return { id: 'warmup-' + i, fen, legal: legal.get(fen), terminal: false }
  })
  const positions = new Map([...cases, ...preparation].map(p => [p.id, p]))
  // Una delle due rotazioni temporali di T02-01C. Si conserva lo stesso
  // ordine appaiato e lo slot di AlphaBeta passa alla variante.
  const timed = schedule(cases, seed).filter(t => t.budget === 't50').map(t =>
    ({ ...t, mode: t.mode === 'AlphaBeta' ? variant : t.mode, budget: 'd4' }))
  if (confirmation) {
    // Verifica direttamente sui registri T03-01 anche posto, replica e ordine delle FEN.
    const priorOrder = old.rows.map(({ id, budget, rep, slot, mode }) =>
      ({ id, budget, rep, slot, mode: mode === 'SogliaU3' ? variant : mode }))
    assert.deepEqual(timed, priorOrder)
  }
  const trials = (sample, methods) => sample.flatMap(({ id }) =>
    methods.map((mode, i) => ({ id, budget: 'd4', rep: 1, slot: i + 1, mode })))
  const plan = { riscaldamento: trials(preparation, modes), misure: timed, tracce: trials(cases, modes.slice(1)) }
  const expected = Object.fromEntries(Object.entries(plan).map(([key, rows]) => [key, rows.length]))
  assert.deepEqual(expected, { riscaldamento: 6, misure: 2880, tracce: 640 })

  // Un prefisso storico completo per ogni FEN e riferimento. Gli archivi
  // precedenti sono verificati sui loro dati grezzi prima del confronto.
  const refs = new Map(old.rows.filter(r => r.depth >= 4 && modes.includes(r.mode)).map(r => [r.id + '/' + r.mode, r]))
  assert.equal(refs.size, 640)
  const compare = comparator()
  const counters = new Map()
  const countsOf = r => [r.qnodes, r.evaluations, r.hits, r.questions, r.probes, r.researches, r.open]
  for (const [key, ref] of refs) {
    compare(ref)
    if (confirmation) counters.set(key, countsOf(ref))
  }
  function validate(trial, trace = false) {
    const position = positions.get(trial.id)
    const lines = trace ? trial.lines.filter(s => !/^info string (candidate|question) /.test(s)) : trial.lines
    const row = parse({ ...trial, lines }, position)
    compare(row)
    const key = row.id + '/' + row.mode
    const counts = countsOf(row)
    if (counters.has(key)) assert.deepEqual(counts, counters.get(key), key + ' contatori diversi')
    else counters.set(key, counts)
    return { ...row, lines: trial.lines }
  }
  const config = {
    protocolCommit: confirmation ? '6567e2359e7c8e5e9ed11aedb707cf574133ee48' : '66fc8764cae0759823999ddcb5accfe16118b385',
    approvedCommit: confirmation ? '46e50e9deef978fd2cbdd827ef7186151424aac4' : 'a22d6bf399e0fdb3af216e0312cabdff0e860874',
    previous, previousRawHash: confirmation ? old.status.sha256.misure : old.status.sha256,
    sources, suite, suiteHash: hash(report),
    moveFileHash: hash(generator), binary: test.sha256['build/motore.exe'],
    seed, rotation: confirmation ? 'T03-01 d4, SogliaU3 -> SogliaConferma' : 'T02-01C t50, AlphaBeta -> SogliaU3',
    bootstrapSeed, resamples: 10000,
    command: 'go depth 4', modes, threads: 1, ttMiB: 120, coldGenerationPerGo: true,
    build: 'Release -O3 -DNDEBUG C++20', clock: 'process.hrtime.bigint, go -> bestmove',
    warmup, timedReplicas: 3, traceSeparateProcess: true, expected, cases
  }
  return { config, plan, positions, validate }
}

// Confronta il calendario completo e ciascun dialogo, compresi riscaldamento
// e tracce. Il riepilogo storico e il controllo dei riferimenti usano la
// stessa lettura e non dipendono da risultati.json o da un binario locale.
export function loadRun(id) {
  const task = id?.match(/^\d{8}T\d{9}Z-(T03-0[12])-d4$/)?.[1]
  assert.ok(task, 'Indicare una raccolta T03-01-d4 o T03-02-d4')
  const dir = join(runs, id)
  const manifest = read(join(dir, 'manifest.json'))
  const status = read(join(dir, 'raccolta.json'))
  assert.equal(manifest.id, id)
  assert.ok(manifest.config.suite.endsWith(task), 'Incarico e suite diversi')
  assert.ok(status.ok, 'Raccolta incompleta, controllare anomalie.json e raccolta.json')
  assert.deepEqual(read(join(dir, 'anomalie.json')), [])
  const { plan, positions, config, validate } = prepare(manifest.config.suite)
  assert.deepEqual(manifest.config, config)
  assert.deepEqual(status.completed, config.expected)
  assert.deepEqual(status.greetings.misure, status.greetings.tracce)
  assert.equal(status.greetings.misure.at(-1), 'uciok')
  assert.ok(status.greetings.misure.includes('option name TraceQuestions type check default false'))
  function load(key) {
    const file = join(dir, key + '.jsonl.gz')
    assert.equal(hash(file), status.sha256[key], key)
    const raw = jsonLines(gunzipSync(readFileSync(file)))
    assert.equal(raw.length, plan[key].length, key)
    return raw.map((trial, i) => {
      const { lines, wallMs, ...entry } = trial
      assert.deepEqual(entry, plan[key][i], key + ' riga ' + (i + 1))
      try {
        return validate(trial, key === 'tracce')
      } catch (error) {
        throw new Error(key + ' riga ' + (i + 1) + ' FEN ' + positions.get(entry.id).fen + '\n' +
          error.message, { cause: error })
      }
    })
  }
  load('riscaldamento')
  return { dir, manifest, status, config, rows: load('misure'), traces: load('tracce') }
}
