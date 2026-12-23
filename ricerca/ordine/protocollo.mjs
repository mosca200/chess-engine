import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { bootstrapSeed, hash, root, schedule, seed, warmup } from '../misure/piano.mjs'
import { comparator, parse } from '../misure/controlli.mjs'
import { verify } from '../misure/verifica.mjs'

export const runs = join(root, 'runs')
export const suiteId = /^\d{8}T\d{9}Z-T03-01$/
export const read = path => JSON.parse(readFileSync(path))
export const jsonLines = bytes => bytes.toString().trimEnd().split('\n').map(line => JSON.parse(line))
export const modes = ['PVS', 'Soglia', 'SogliaU3']
const previous = '20261223T214130553Z-T02-01C'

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
  const old = verify(previous)
  const { cases, sources } = old.manifest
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
    ({ ...t, mode: t.mode === 'AlphaBeta' ? 'SogliaU3' : t.mode, budget: 'd4' }))
  const trials = (sample, methods) => sample.flatMap(({ id }) =>
    methods.map((mode, i) => ({ id, budget: 'd4', rep: 1, slot: i + 1, mode })))
  const plan = { riscaldamento: trials(preparation, modes), misure: timed, tracce: trials(cases, modes.slice(1)) }
  const expected = Object.fromEntries(Object.entries(plan).map(([key, rows]) => [key, rows.length]))
  assert.deepEqual(expected, { riscaldamento: 6, misure: 2880, tracce: 640 })

  // Un prefisso storico completo per ogni FEN e riferimento. verify ha
  // già richiesto concordanza di tutti i livelli comuni nei dati precedenti.
  const refs = new Map(old.rows.filter(r => r.depth >= 4 && modes.includes(r.mode)).map(r => [r.id + '/' + r.mode, r]))
  assert.equal(refs.size, 640)
  const compare = comparator()
  for (const ref of refs.values()) compare(ref)
  const counters = new Map()
  function validate(trial, trace = false) {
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
  const config = {
    protocolCommit: '66fc8764cae0759823999ddcb5accfe16118b385',
    approvedCommit: 'a22d6bf399e0fdb3af216e0312cabdff0e860874',
    previous, previousRawHash: old.status.sha256, sources, suite, suiteHash: hash(report),
    moveFileHash: hash(generator), binary: test.sha256['build/motore.exe'],
    seed, rotation: 'T02-01C t50, AlphaBeta -> SogliaU3', bootstrapSeed, resamples: 10000,
    command: 'go depth 4', modes, threads: 1, ttMiB: 120, coldGenerationPerGo: true,
    build: 'Release -O3 -DNDEBUG C++20', clock: 'process.hrtime.bigint, go -> bestmove',
    warmup, timedReplicas: 3, traceSeparateProcess: true, expected, cases
  }
  return { config, plan, positions, validate }
}
