import assert from 'node:assert/strict'
import { random } from '../../laboratorio/alberi.mjs'
import { modes, protocol } from './protocollo.mjs'

const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0
const pct = (a, b) => 100 * (a - b) / b
const sum = a => a.reduce((s, x) => s + x, 0)
const total = (list, get) => sum(list.map(get))
const serialize = columns => columns.join(',')

export function pairData(cases, rows, diagnosis) {
  const groups = new Map()
  for (const row of rows) {
    const key = row.id + '/' + row.mode
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(row)
  }
  const csv = ['id,gruppo,fen,metodo,mossa,nodi_d3,nodi_d4,solo_d4,ms_1,ms_2,ms_3']
  const paired = ['id,gruppo,fen,prefisso_d4,coda_d4,esito,C,Q,V,delta_L,escluse,risparmio_d4,Soglia_d4,SogliaConferma_d4,PVS_d4,minimo_d4,ms_Soglia,ms_SogliaConferma,ms_PVS']
  const data = cases.map(({ id, group, fen }, i) => {
    const p = { id, group, visits: {}, ns: {} }
    for (const mode of modes) {
      const trials = groups.get(id + '/' + mode)
      assert.deepEqual(trials.map(t => t.rep), [1, 2, 3])
      assert.deepEqual(trials.map(t => t.slot).sort(), [1, 2, 3])
      const { move, iterations, nodes } = trials[0]
      const before = iterations[2].nodes
      p.visits[mode] = nodes - before
      p.ns[mode] = total(trials, t => Math.round(1e6 * t.wallMs))
      assert(p.visits[mode] > 0 && p.ns[mode] > 0)
      csv.push(serialize([id, group, fen, mode, move, before, nodes, p.visits[mode], ...trials.map(t => t.wallMs)]))
    }
    const a = diagnosis.after[i], b = diagnosis.before[i]
    const { Soglia, SogliaConferma, PVS } = p.visits
    assert.deepEqual([b.id, a.id, a.control, a.variant, a.saved], [id, id, Soglia, SogliaConferma, Soglia - SogliaConferma])
    paired.push(serialize([id, group, fen, b.spent, a.tail, a.outcome, a.C, a.Q, a.V, a.gain, a.removedCount,
      a.saved, Soglia, SogliaConferma, PVS, Math.min(Soglia, SogliaConferma),
      p.ns.Soglia / 1e6, p.ns.SogliaConferma / 1e6, p.ns.PVS / 1e6]))
    return p
  })
  return { data, positions: csv.join('\n') + '\n', paired: paired.join('\n') + '\n' }
}

// Un solo indice per FEN, comune ai due metodi e a tutte le repliche.
// Le somme in ns mantengono le differenze prima della conversione in ms.
export function relativeTime(sample, left, right) {
  const rng = random(protocol.bootstrapSeed)
  const sorted = sample.toSorted(byId)
  const a = sorted.map(p => p.ns[left]), b = sorted.map(p => p.ns[right])
  const n = sample.length
  assert(n > 0 && [...a, ...b].every(x => Number.isSafeInteger(x) && x > 0))
  const ratios = new Float64Array(protocol.resamples)
  for (let k = 0; k < ratios.length; k++) {
    let x = 0, y = 0
    for (let j = 0; j < n; j++) {
      const i = Math.floor(rng() * n)
      x += a[i]
      y += b[i]
    }
    ratios[k] = pct(x, y)
  }
  ratios.sort()
  return { left, right, n, leftNs: sum(a), rightNs: sum(b), percent: pct(sum(a), sum(b)),
    ci95: [ratios[Math.ceil(ratios.length * 0.025) - 1], ratios[Math.ceil(ratios.length * 0.975) - 1]] }
}

export function oracle(sample) {
  const best = total(sample, p => Math.min(p.visits.Soglia, p.visits.SogliaConferma))
  const costs = Object.fromEntries(modes.map(m => {
    const visits = total(sample, p => p.visits[m])
    return [m, { visits, delta: best - visits, percent: pct(best, visits) }]
  }))
  const gap = costs.Soglia.visits - costs.PVS.visits
  return { n: sample.length, best, costs, gap, residual: best - costs.PVS.visits }
}

export function verdict(complete, validated, ci95, time) {
  const visits = ci95[1] < 0 ? 'risparmio' : ci95[0] > 0 ? 'aggravio' : 'inconcludente'
  const noSlower = time.leftNs <= time.rightNs
  const proceed = complete && validated && visits === 'risparmio' && noSlower
  const timeEvidence = time.ci95[1] < 0 ? 'più rapida' : time.ci95[0] > 0 ? 'più lenta' : 'inconcludente'
  return { complete, validated, visits, noSlower, timeEvidence, proceed }
}

export function diagnostics(data, stats, traces) {
  const results = []
  for (const group of ['totale', 'breve', 'lunga']) {
    const sample = data.filter(p => group === 'totale' || p.group === group)
    const minimum = oracle(sample)
    const time = stats.comparisons.filter(r => r.group === group).map(r => {
      const paired = relativeTime(sample, r.left, r.right)
      assert(Math.abs(paired.percent - r.wallMs.percent) < 1e-10)
      assert.equal(Math.round(r.wallMs.total * 1e6), paired.leftNs - paired.rightNs)
      assert.equal(minimum.costs[r.left].visits, r.incremental.leftNodes)
      assert.equal(minimum.costs[r.right].visits, r.incremental.rightNodes)
      return paired
    })
    const control = stats.comparisons.find(r => r.group === group).incremental
    assert.equal(-minimum.costs.Soglia.delta, control.savedNodes)
    assert.equal(-minimum.costs.SogliaConferma.delta, control.addedNodes)
    results.push({ group, minimum, time })
  }
  const complete = stats.positions === 960 && stats.searches === protocol.expected.misure &&
    traces.length === protocol.expected.tracce && results.slice(1).every(g => g.minimum.n === 480)
  // L'analisi è raggiungibile solo dopo la convalida integrale di piano, dialoghi e tracce.
  const decision = verdict(complete, true, stats.primary.ci95, results[0].time[0])
  assert.equal(decision.visits, stats.primary.verdict)
  return { results, decision }
}
