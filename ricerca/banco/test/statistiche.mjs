import assert from 'node:assert/strict'
import { calendar, random } from '../piano.mjs'
import { costs } from '../statistiche.mjs'

const config = {
  codes: ['A', 'B'], warmup: ['x'], seed: 41001, sequences: ['ABDC', 'BCAD', 'CDBA', 'DACB'],
  marginPercent: 3, bootstrap: { seed: 123456789, resamples: 10000, percentile: [0.025, 0.975] }
}

function synthetic(settings, ids, time) {
  const plan = { time: settings, configurations: Object.fromEntries(settings.codes.map(code => [code, {}])) }
  const { time: slots } = calendar(plan, ids.map(id => ({ id })), ['time'])
  return slots.map(r => ({
    ...r, ns: time(r), nodes: 100 * (ids.indexOf(r.id) + 1), qnodes: 50,
    peakbytes: (r.engine === 'old' ? 100 : 150) + r.rep
  }))
}

// Variazioni −50% e +50%. Il rapporto delle somme dà +40%.
// Una distribuzione per giro al posto del ricampionamento per ID darebbe un altro IC.
const timings = {
  Z: { old: [1, 2, 3, 4], new: [1, 1, 1, 2] },
  a: { old: [10, 20, 30, 30], new: [15, 30, 40, 50] }
}
const rows = synthetic(config, ['a', 'Z'], ({ id, engine, code, rep }) =>
  timings[id][engine][rep - 1] * (code === 'A' ? 1e6 : 2e6))
const result = costs(rows, config)
const { summary, csv, markdown } = result
assert.deepEqual(costs(rows.toReversed(), config), result)
assert.deepEqual(JSON.parse(JSON.stringify(summary)), summary)
assert.equal(summary.searches, 32)
assert.equal(summary.pairs, 16)
assert.equal(summary.positions, 2)
assert.deepEqual(summary.processPeakBytes, { old: 104, new: 154 })
const [a, b] = summary.methods
assert.equal(a.percent, 40)
assert.equal(b.percent, 40)
assert.deepEqual(a.ci95, [-50, 50])
assert.deepEqual(b.ci95, a.ci95)
assert.equal(a.verdict, 'inconcludente')
assert.equal(a.old.totalMs, 100)
assert.equal(a.new.totalMs, 140)
assert.equal(a.old.medianMs, 7)
assert.equal(a.old.p95Ms, 30)
assert.equal(a.delta.totalNs, 40000000)
assert.equal(a.delta.medianMs, 2.5)
assert.equal(a.delta.p95Ms, 20)
assert.equal(a.perFen.medianMs, 5)
assert.equal(a.perFen.p95Ms, 11.25)
assert.deepEqual([a.delta.faster, a.delta.equal, a.delta.slower], [3, 1, 4])
assert.deepEqual([a.perFen.faster, a.perFen.equal, a.perFen.slower], [1, 0, 1])
assert.deepEqual(a.roundDeltaMs, [5, 9, 8, 18])
assert.equal(a.nodesPerPass, 300)
assert.equal(a.qnodesPerPass, 100)
assert.match(markdown, /Picco di memoria residente del processo/)
const lines = csv.trimEnd().split('\n').map(l => l.split(','))
assert.equal(lines.length, 5)
assert(lines.every(l => l.length === 23))
assert.deepEqual(lines[1].slice(0, 7), ['Z', 'A', '200', '50', '10000000', '5000000', '-5000000'])

// A parità di FEN i due tempi si scambiano nei due giri.
const single = { ...config, codes: ['solo'], sequences: ['AB', 'BA'], marginPercent: 1.5 }
const anti = synthetic(single, ['u', 'v', 'w'], ({ engine, rep }) =>
  (engine === 'old') === (rep === 1) ? 99000 : 1000)
const [zero] = costs(anti, single).summary.methods
assert.deepEqual(zero.ci95, [0, 0])
assert.equal(zero.perFen.equal, 3)
assert.equal(zero.delta.p95Ms, 0.098)

function verdict(effects, plan = config) {
  const data = synthetic(plan, ['x', 'y'], ({ id, engine }) =>
    1000000 + (engine === 'new' ? effects[id === 'x' ? 0 : 1] : 0))
  return costs(data, plan).summary.methods[0].verdict
}
assert.equal(verdict([20000, 30000]), 'superato')
assert.equal(verdict([30000, 40000]), 'inconcludente')
assert.equal(verdict([30001, 40000]), 'regressione')
assert.equal(verdict([-20000, 20000], single), 'inconcludente')

// Indici comuni fra metodi e ranghi percentili senza interpolazione.
// Calcolo di controllo separato, con somme diverse per ogni posizione.
const short = { ...config, bootstrap: { ...config.bootstrap, seed: 109, resamples: 99 } }
const ids = ['C', 'U', 'r', 'Z', 'B', 'd']
const varied = synthetic(short, ids, ({ id, engine, code, rep }) => {
  const n = ids.indexOf(id) + 1
  return rep * (engine === 'old' ? n : code === 'A' ? n * n : 15 - n)
})
const observed = costs(varied, short).summary.methods
const rng = random(short.bootstrap.seed)
const sets = Array.from({ length: 99 }, () =>
  ids.map(() => ids.toSorted()[Math.floor(rng() * ids.length)]))
for (const m of observed) {
  const ratios = sets.map(selection => {
    const times = engine => selection.flatMap(id =>
      varied.filter(r => r.engine === engine && r.code === m.code && r.id === id)).reduce((n, r) => n + r.ns, 0)
    return 100 * (times('new') - times('old')) / times('old')
  }).sort((x, y) => x - y)
  assert.deepEqual(m.ci95, [ratios[2], ratios[96]])
}

assert.throws(() => costs([], config))
assert.throws(() => costs(rows.slice(1), config), /mancanti/)
assert.throws(() => costs([...rows, rows[0]], config), /duplicata/)
for (const bad of [{ ns: 0 }, { rep: 0 }, { slot: 5 }, { code: 'X' }, { engine: 'other' },
  { nodes: 180 }, { qnodes: 51 }, { peakbytes: -1 }, { ns: Number.MAX_SAFE_INTEGER }]) {
  assert.throws(() => costs([{ ...rows[0], ...bad }, ...rows.slice(1)], config))
}
const wrong = structuredClone(rows)
wrong[0].slot = wrong[1].slot
assert.throws(() => costs(wrong, config), /Rotazione|Posto/)
console.log('OK · tempi appaiati, repliche unite, bootstrap comune, margine, memoria e controlli negativi')
