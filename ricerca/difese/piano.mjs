import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { random } from '../../laboratorio/alberi.mjs'
import { bootstrapSeed, hash, root, warmup } from '../misure/piano.mjs'
import { jsonLines, loadRun, read, runs } from '../ordine/protocollo.mjs'

export { hash, root, read, runs }
export const codes = ['S0', 'S1', 'P0', 'P1']
const configurations = {
  S0: { mode: 'SogliaConferma', reuse: false }, S1: { mode: 'SogliaConferma', reuse: true },
  P0: { mode: 'PVS', reuse: false }, P1: { mode: 'PVS', reuse: true }
}
const sequences = ['ABDC', 'BCAD', 'CDBA', 'DACB']
export const expected = { riscaldamento: 8, misure: 5120, tracce: 1280 }
export const protocol = {
  directive: '6feb410bacf215fa029b7b8d3e9b8a411de12f29', approved: 'a6244845730f36ebb4586ee310cd940b997820b6',
  previous: '20261223T224025893Z-T03-02-d4', seed: 30304, generator: 'Mulberry32', sequences,
  configurations, repetitions: 4, command: 'go depth 4', threads: 1, ttMiB: 120, freshGenerationPerGo: true,
  warmup, clock: 'process.hrtime.bigint, go -> bestmove', traceSeparateProcess: true, expected,
  bootstrapSeed, resamples: 10000, percentile: [0.025, 0.975],
  primary: '100 * (sum(S1 d4-d3) - sum(S0 d4-d3)) / sum(S0 d4-d3)',
  contrast: 'variazione percentuale S1/S0 meno variazione percentuale P1/P0, indici comuni',
  decision: '320 FEN, controlli superati, IC primario sotto zero e tempo esterno totale S1 <= S0'
}
const scripts = ['difese/piano', 'difese/congela', 'difese/misura', 'difese/protocollo',
  'misure/piano', 'misure/sessione', 'misure/controlli', 'misure/verifica',
  'ordine/protocollo', 'ordine/diagnosi', '../laboratorio/alberi']
export const digests = names => Object.fromEntries(names.map(s => [s + '.mjs', hash(join(root, s + '.mjs'))]))
export const json = x => JSON.stringify(x, null, 2) + '\n'
export const lines = items => items.map(v => JSON.stringify(v)).join('\n') + '\n'

function trial(id, code, rep, slot) {
  return { id, code, ...configurations[code], budget: 'd4', rep, slot }
}

export function calendar(cases, preparation) {
  const rand = random(protocol.seed)
  function shuffle(items) {
    const list = [...items]
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  const assignment = new Map(cases.map(p => [p.id, shuffle(codes)]))
  const timed = sequences.flatMap((order, rep) => shuffle(cases).flatMap(({ id }) =>
    [...order].map((letter, i) => trial(id, assignment.get(id)['ABCD'.indexOf(letter)], rep + 1, i + 1))))
  const once = items => items.flatMap(p => codes.map((c, i) => trial(p.id, c, 1, i + 1)))
  const plan = { riscaldamento: once(preparation), misure: timed, tracce: once(cases) }
  for (const [phase, rows] of Object.entries(plan)) assert.equal(rows.length, expected[phase])
  verifyBalance(cases, timed)
  return plan
}

// Verifica indipendente dalla generazione. Le precedenze sono interne
// al blocco di quattro ricerche sulla stessa posizione.
export function verifyBalance(cases, timed) {
  const seen = new Map(cases.map(p => [p.id, { pairs: new Set(), slots: new Set(), reps: new Set() }]))
  assert.equal(seen.size, cases.length)
  assert.equal(timed.length, 16 * seen.size)
  for (let i = 0; i < timed.length; i += 4) {
    const block = timed.slice(i, i + 4)
    const { id, rep } = block[0]
    const entry = seen.get(id)
    assert(entry && !entry.reps.has(rep) && rep === 1 + Math.floor(i / (4 * cases.length)))
    entry.reps.add(rep)
    assert.deepEqual(block.map(t => t.code).sort(), codes.toSorted())
    for (const [j, t] of block.entries()) {
      assert.deepEqual(t, trial(id, t.code, rep, j + 1))
      entry.slots.add(t.code + t.slot)
      if (j) entry.pairs.add(block[j - 1].code + t.code)
    }
  }
  for (const [id, entry] of seen) assert.deepEqual([entry.slots.size, entry.pairs.size, entry.reps.size],
    [16, 12, 4], 'Rotazioni o precedenze sbilanciate per ' + id)
}

export function prepare(suite, live = false) {
  assert.match(suite ?? '', /^\d{8}T\d{9}Z-T03-04$/)
  const report = join(runs, suite, 'verifica.json')
  const test = read(report)
  assert(test.ok && test.id === suite && test.tests.every(t => !t.signal && t.code === 0))
  assert.deepEqual(test.tests.map(t => t.name), ['regole', 'generatore', 'minimax', 'controllo', 'protocollo'])
  assert.equal(test.threadsRicerca, 1)
  assert.equal(test.measurements.ttBytes, protocol.ttMiB * 2 ** 20)
  if (live) {
    for (const [file, digest] of Object.entries(test.sha256)) assert.equal(hash(join(root, file)), digest, file)
    assert.match(readFileSync(join(root, 'build/CMakeCache.txt'), 'utf8'), /^CMAKE_BUILD_TYPE:STRING=Release\s*$/m)
  }
  const old = loadRun(protocol.previous)
  const generator = join(runs, suite, 'generatore.jsonl')
  const legal = new Map(jsonLines(readFileSync(generator)).map(p => [p.fen, p.moves]))
  const cases = old.config.cases.map(({ id, fen, length, group, legal: moves }) => {
    assert.deepEqual(legal.get(fen), moves, id)
    return { id, fen, group, length, legal: moves }
  })
  for (const g of ['breve', 'lunga']) assert.equal(cases.filter(p => p.group === g).length, 160)
  const preparation = warmup.map((fen, i) => {
    assert(legal.has(fen) && cases.every(p => p.fen.split(' ')[0] !== fen.split(' ')[0]))
    return { id: 'warmup-' + i, fen, legal: legal.get(fen) }
  })
  const plan = calendar(cases, preparation)
  const config = {
    protocol, suite, suiteHash: hash(report), generatorHash: hash(generator),
    binary: test.sha256['build/motore.exe'], build: 'Release -O3 -DNDEBUG C++20',
    previousRawHash: old.status.sha256.misure, previousTraceHash: old.status.sha256.tracce,
    scripts: digests(scripts), preparation, cases
  }
  const refs = new Map(old.rows.filter(r => r.rep === 1).map(r => [r.id + '/' + r.mode, r]))
  const questions = new Map(old.traces.filter(r => r.mode === 'SogliaConferma').map(r => [r.id, r.lines.filter(isQuestion)]))
  const positions = new Map([...cases, ...preparation].map(p => [p.id, p]))
  return { config, plan, positions, refs, questions }
}

export const isQuestion = s => /^info string (candidate|question) /.test(s)
export const flatten = plan => Object.entries(plan).flatMap(([phase, trials]) => trials.map(t => ({ phase, ...t })))
