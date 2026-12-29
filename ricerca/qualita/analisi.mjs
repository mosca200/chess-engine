import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { plan } from './base.mjs'
import { judge } from './giudizio.mjs'

const budgets = plan.blocks.map(b => b.budget)
const cluster = row => row.family ? 'f:' + row.family : 'g:' + row.game
const count = (rows, predicate) => rows.filter(predicate).length
const rate = (net, n) => 100 * net / n

export function checkPairs(rows, sample) {
  const ids = new Set(sample.map(p => p.id))
  assert.equal(ids.size, sample.length)
  for (const key of ['game', 'orbit']) {
    assert(sample.every(p => p[key]))
    assert.equal(new Set(sample.map(p => p[key])).size, sample.length, key)
  }
  const due = new Set()
  for (const id of ids)
    for (const { budget, rounds } of plan.blocks)
      for (let rep = 1; rep <= rounds; rep++) due.add([id, budget, rep].join('/'))
  for (const p of rows) assert(due.delete([p.id, p.budget, p.rep].join('/')), 'Coppia duplicata o inattesa')
  assert.equal(due.size, 0, 'Coppie mancanti')
}

export function paired(index, answers) {
  const rows = [], sample = []
  for (const item of index.values()) {
    const { id, group, turn, game, family } = item.root
    sample.push(item.root)
    const solution = answers.get(id) ?? null
    if (group === 'tattica') assert(item.state.legal.includes(solution))
    else assert.equal(solution, null)
    for (const pair of item.pairs) {
      rows.push({ id, group, turn, game, family, budget: pair.budget, rep: pair.rep,
        PVS: pair.PVS.summary, SogliaConferma: pair.SogliaConferma.summary,
        ref: item.free.bestmove, solution, ...judge(item, pair) })
    }
  }
  assert.equal(sample.length, 400)
  assert.equal(answers.size, 200)
  checkPairs(rows, sample)
  return rows
}

// Il vettore estratto è comune ai tre budget. Si sommano prima i contributi
// e le numerosità di tutte le coppie della famiglia (incluse le repliche).
export function bootstrap(rows, rng) {
  const groups = Object.groupBy(rows, cluster)
  const blocks = Object.keys(groups).sort().map(key => budgets.map(b => {
    const pairs = groups[key].filter(row => row.budget === b)
    assert(pairs.length > 0)
    return { net: pairs.reduce((s, row) => s + row.sign, 0), n: pairs.length }
  }))
  const draws = budgets.map(() => [])
  const { resamples } = plan.analysis
  for (let i = 0; i < resamples; i++) {
    const net = budgets.map(() => 0), n = budgets.map(() => 0)
    for (let j = 0; j < blocks.length; j++) {
      const sample = blocks[Math.floor(rng() * blocks.length)]
      for (let k = 0; k < budgets.length; k++) {
        net[k] += sample[k].net
        n[k] += sample[k].n
      }
    }
    for (let k = 0; k < budgets.length; k++) draws[k].push(rate(net[k], n[k]))
  }
  const ci = {}
  for (const [k, budget] of budgets.entries()) {
    const sorted = draws[k].sort((a, b) => a - b)
    ci[budget] = [sorted[249], sorted[9749]]
  }
  return { clusters: blocks.length, ci }
}

function diagnostics(rows, mode) {
  const data = rows.map(r => r[mode])
  const mean = f => data.reduce((s, p) => s + f(p), 0) / data.length
  const ms = data.map(p => p.ns / 1e6).sort((a, b) => a - b)
  const pct = fraction => ms[Math.ceil(data.length * fraction) - 1]
  const depth = data.map(m => m.depth).sort((a, b) => a - b)
  return { meanDepth: mean(p => p.depth), p50Depth: depth[Math.ceil(data.length / 2) - 1],
    capped: count(data, p => p.depth === 128), meanNodes: mean(p => p.nodes), meanMs: mean(p => p.ns) / 1e6,
    p50Ms: pct(0.5), p95Ms: pct(0.95), maxMs: ms.at(-1), reserves: count(data, p => p.reserve),
    overruns: count(data, p => p.overrun), reference: count(rows, p => p[mode].bestmove === p.ref) }
}

export function balance(rows) {
  const n = rows.length
  assert(n > 0)
  const favorable = count(rows, p => p.sign === 1), unfavorable = count(rows, p => p.sign === -1)
  const same = count(rows, p => p.duel.status === 'uguali'), uncertain = count(rows, p => p.duel.status === 'incerto')
  const certain = count(rows, p => p.duel.status === 'certo'), estimated = count(rows, p => p.duel.status === 'stima')
  const neutral = count(rows, p => !p.sign && ['stima', 'certo'].includes(p.duel.status))
  assert.equal(same + uncertain + certain + estimated, n)
  assert.equal(favorable + unfavorable + neutral, certain + estimated)
  const net = favorable - unfavorable
  return { n, same, certain, estimated, favorable, unfavorable, neutral, uncertain, net,
    delta: rate(net, n), worst: rate(net - uncertain, n), best: rate(net + uncertain, n) }
}

function summary(rows, ci) {
  const common = rows.filter(r => ['cp', 'matto'].includes(r.common))
  const tactics = rows.filter(r => r.solution)
  const pvs = r => r.PVS.bestmove === r.solution
  const soglia = r => r.SogliaConferma.bestmove === r.solution
  const gap = r => Math.sign(r.SogliaConferma.depth - r.PVS.depth)
  const depth = {}
  for (const sign of [-1, 0, 1]) {
    const differing = rows.filter(r => r.duel.status !== 'uguali' && gap(r) === sign)
    if (differing.length) depth[sign] = balance(differing)
  }
  return {
    ...balance(rows), ci, depth,
    PVS: diagnostics(rows, 'PVS'), SogliaConferma: diagnostics(rows, 'SogliaConferma'),
    common: {
      cp: count(common, r => r.common === 'cp'), missedMate: count(common, r => r.common === 'matto'),
      n: common.length, roots: new Set(common.map(r => r.id)).size,
      same: count(common, r => r.duel.status === 'uguali'), certain: count(common, r => r.triple.status === 'certo'),
      mateAgainst: count(rows, r => r.common === 'matto-contrario'),
      uncertain: count(rows, r => r.common === 'incerto'), coincides: count(rows, r => r.triple.status === 'coincide')
    },
    solution: { n: tactics.length, PVS: count(tactics, pvs), SogliaConferma: count(tactics, soglia),
      both: count(tactics, p => pvs(p) && soglia(p)), neither: count(tactics, p => !pvs(p) && !soglia(p)),
      ref: count(tactics, p => p.ref === p.solution) }
  }
}

export function verdict({ t50, t200 }) {
  if (t50.delta >= 1 && t50.ci[0] > 0 && t50.worst > 0 && t200.delta > 0) return 'SogliaConferma promettente'
  if (t50.delta <= -1 && t50.ci[1] < 0 && t50.best < 0 && t200.delta < 0) return 'PVS promettente'
  return 'inconcludente'
}

export function analyse(rows, index) {
  const rng = random(plan.seeds.bootstrap)
  const groups = {}
  for (const name of ['totale', 'ordinaria', 'tattica']) {
    const subset = rows.filter(p => name === 'totale' || p.group === name)
    const { clusters, ci } = bootstrap(subset, rng)
    const group = { clusters }
    for (const { budget, rounds } of plan.blocks) {
      const pairs = subset.filter(p => p.budget === budget)
      assert.equal(pairs.length, rounds * (name === 'totale' ? 400 : 200))
      group[budget] = summary(pairs, ci[budget])
    }
    groups[name] = group
  }
  const items = [...index.values()]
  const children = items.flatMap(p => [...p.children.values()])
  const searches = items.map(p => 1 + p.children.size)
  assert(Math.max(...searches) <= plan.judge.limit)
  const judge = { free: items.length, forced: children.length, max: Math.max(...searches),
    terminal: count(children, c => c.terminal), claims: count(children, c => c.claim),
    rootClaims: count(items, p => p.state.claim),
    commonRoots: new Set(rows.filter(r => ['cp', 'matto'].includes(r.common)).map(r => r.id)).size }
  return { verdict: verdict(groups.totale), judge, groups }
}
