import assert from 'node:assert/strict'
import { random } from '../../laboratorio/alberi.mjs'
import { codes, protocol } from './piano.mjs'

const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0
const sum = a => a.reduce((s, v) => s + v, 0)
const change = (a, b) => 100 * (a - b) / b
const rank = (sorted, p) => sorted[Math.ceil(sorted.length * p) - 1]
const pairs = [['S1', 'S0'], ['P1', 'P0'], ['S0', 'P0'], ['S1', 'P1']]
const fields = ['d4', 'nodes', 'ns']
const fourth = r => r.nodes - r.iterations[2].nodes
const ns = r => Math.round(r.wallMs * 1e6)
const values = (a, b) => a.map((v, i) => v - b[i])

function profile(values, unit = 1) {
  const sorted = values.toSorted((a, b) => a - b)
  const n = values.length
  assert(n && values.every(Number.isSafeInteger))
  const total = sum(values) / unit
  const median = (sorted[(n - 1) >> 1] + sorted[n >> 1]) / (2 * unit)
  return { n, total, mean: total / n, median, p95: rank(sorted, 0.95) / unit }
}

function differences(deltas, unit = 1) {
  const fewer = deltas.filter(d => d < 0), more = deltas.filter(d => d > 0)
  return { ...profile(deltas, unit), fewer: fewer.length, equal: deltas.length - fewer.length - more.length,
    more: more.length, saved: Math.abs(sum(fewer)) / unit, added: sum(more) / unit }
}

export function organize(cases, rows) {
  const groups = new Map(cases.map(p => [p.id, { id: p.id, group: p.group, fen: p.fen,
    ...Object.fromEntries(codes.map(c => [c, { trials: [] }])) }]))
  assert(groups.size && groups.size === cases.length)
  for (const r of rows) {
    const p = groups.get(r.id)
    assert(p && codes.includes(r.code))
    const { trials } = p[r.code]
    assert.equal(r.rep, trials.length + 1)
    assert(r.depth === 4 && r.nodes === r.iterations[3].nodes && fourth(r) > 0 && ns(r) > 0)
    if (trials.length) assert.deepEqual(r.iterations.map(x => x.nodes), trials[0].iterations.map(x => x.nodes))
    trials.push(r)
  }
  for (const p of groups.values()) {
    for (const code of codes) {
      const o = p[code], r = o.trials[0]
      assert.deepEqual(o.trials.map(t => t.slot).sort(), [1, 2, 3, 4], p.id + ' ' + code)
      o.nodes = r.nodes
      o.d4 = fourth(r)
      o.ns = sum(o.trials.map(ns))
    }
  }
  return [...groups.values()].sort(byId)
}

// Ogni indice estrae contemporaneamente le quattro configurazioni, tutti
// i costi e le quattro repliche della FEN. Niente medie di percentuali.
function estimates(totals) {
  const result = pairs.map(([a, b]) => change(totals[codes.indexOf(a)], totals[codes.indexOf(b)]))
  result.push(result[0] - result[1])
  return result
}

export function bootstrap(sample) {
  const rng = random(protocol.bootstrapSeed)
  const matrix = sample.toSorted(byId).map(p => fields.flatMap(f => codes.map(c => p[c][f])))
  const size = codes.length * fields.length
  assert(matrix.length && matrix.every(row => row.every(x => Number.isSafeInteger(x) && x > 0)))
  const total = new Float64Array(size)
  const samples = fields.map(() => Array.from({ length: pairs.length + 1 }, () => new Float64Array(protocol.resamples)))
  for (let k = 0; k < protocol.resamples; k++) {
    total.fill(0)
    for (let j = 0; j < matrix.length; j++) {
      const row = matrix[Math.floor(rng() * matrix.length)]
      for (let i = 0; i < size; i++) total[i] += row[i]
    }
    for (let m = 0; m < fields.length; m++) {
      const effects = estimates(total.subarray(4 * m, 4 * (m + 1)))
      effects.forEach((v, i) => { samples[m][i][k] = v })
    }
  }
  return Object.fromEntries(fields.map((f, m) => {
    const points = estimates(codes.map(code => sum(sample.map(p => p[code][f]))))
    return [f, samples[m].map((items, i) => {
      items.sort()
      const ci95 = protocol.percentile.map(q => rank(items, q))
      return { estimate: points[i], ci95 }
    })]
  }))
}

function costs(sample, code) {
  const group = sample.map(p => p[code])
  const first = group.map(o => o.trials[0])
  const ms = group.map(o => o.trials.map(ns))
  const keys = ['qnodes', 'hits', 'evaluations', 'probes', 'researches', 'questions', 'open']
  return { code, n: group.length, d3: sum(group.map(o => o.nodes - o.d4)),
    d4: profile(group.map(o => o.d4)), nodes: profile(group.map(o => o.nodes)),
    wallMs: profile(ms.flat(), 1e6), perFenMs: profile(group.map(o => o.ns), 4e6),
    byRepMs: [0, 1, 2, 3].map(i => profile(ms.map(t => t[i]), 1e6)),
    ...Object.fromEntries(keys.map(k => [k, sum(first.map(r => r[k]))])) }
}

function comparison(sample, i, intervals) {
  const [a, b] = pairs[i]
  const visits = f => {
    const x = sample.map(p => p[a][f]), y = sample.map(p => p[b][f])
    return { ...differences(values(x, y)), left: sum(x), right: sum(y), ...intervals[f][i] }
  }
  const time = sample.map(p => values(p[a].trials.map(ns), p[b].trials.map(ns)))
  const wallMs = { ...differences(time.flat(), 1e6), ...intervals.ns[i],
    left: sum(sample.map(p => p[a].ns)) / 1e6, right: sum(sample.map(p => p[b].ns)) / 1e6,
    byRep: [0, 1, 2, 3].map(r => differences(time.map(v => v[r]), 1e6)),
    perFen: differences(time.map(sum), 4e6) }
  const d4 = visits('d4')
  const ordered = sample.map(p => ({ id: p.id, delta: p[a].d4 - p[b].d4 }))
    .sort((x, y) => x.delta - y.delta || byId(x, y))
  return { a, b, d4, cumulative: visits('nodes'), wallMs,
    lowest: ordered[0], highest: ordered.find(p => p.delta === ordered.at(-1).delta) }
}

export function verdict(effect) {
  return effect.ci95[1] < 0 ? 'risparmio' : effect.ci95[0] > 0 ? 'aggravio' : 'inconcludente'
}

export function decide(comparison, complete, validated) {
  const visits = verdict(comparison.d4)
  const noSlower = comparison.wallMs.total <= 0
  return { visits, noSlower, time: verdict(comparison.wallMs),
    replicate: complete && validated && visits === 'risparmio' && noSlower }
}

export function summarize(data, validated) {
  const groups = {}
  for (const group of ['totale', 'breve', 'lunga']) {
    const sample = data.filter(p => group === 'totale' || p.group === group)
    const intervals = bootstrap(sample)
    const comparisons = pairs.map((_, i) => comparison(sample, i, intervals))
    const contrast = Object.fromEntries(fields.map(f => [f, intervals[f].at(-1)]))
    const methods = codes.map(c => costs(sample, c))
    groups[group] = { n: sample.length, comparisons, contrast, methods }
  }
  const complete = groups.totale.n === 320 && groups.breve.n === 160 && groups.lunga.n === 160
  const { comparisons, contrast } = groups.totale
  const decision = { complete, validated,
    SogliaConferma: decide(comparisons[0], complete, validated), PVS: decide(comparisons[1], complete, validated),
    greaterForThreshold: contrast.d4.ci95[1] < 0 }
  return { groups, decision }
}
