import assert from 'node:assert/strict'
import { codes, protocol } from './piano.mjs'
import { categories, combine, inspect, scopes } from './tracce.mjs'

const sum = list => list.reduce((s, v) => s + v, 0)
const cost = list => sum(list.map(e => e.nodes))
const key = (id, code) => id + '/' + code
const sign = { lowest: -1, highest: 1 }

function example(off, on, direction) {
  const { id, mode, fen, move } = on
  const indices = new Map(on.events.map(e => [e.start, e]))
  const rootCosts = new Map()
  for (const [phase, item] of [['off', off], ['on', on]]) {
    for (const e of item.roots) {
      if (!rootCosts.has(e.move)) rootCosts.set(e.move, { move: e.move, off: 0, on: 0 })
      rootCosts.get(e.move)[phase] += e.nodes
    }
  }
  const impact = [...rootCosts.values()].map(item => ({ ...item, delta: item.on - item.off }))
  const delta = on.d4 - off.d4
  assert.equal(sum(impact.map(e => e.delta)), delta)
  const largest = impact.sort((a, b) => direction * (b.delta - a.delta))[0]
  // Alla prima risposta realmente anticipata si entra ancora dalla
  // stessa storia. Nei rami successivi l'ordine e la TT possono divergere.
  const earliest = on.events.filter(e => e.cost).sort((a, b) => a.attempt - b.attempt)[0]
  let first = null
  if (earliest) {
    const source = on.events.findLast(e => e.parent === earliest.parent && e.start < earliest.start &&
      e.move === earliest.source && e.cut === earliest.reply)
    const control = off.events.find(e => e.start === earliest.start)
    const path = []
    for (let e = earliest; e; e = indices.get(e.parent)) path.unshift(e.move)
    assert(source && control && earliest.ply === path.length)
    for (const k of ['parent', 'start', 'ply', 'move', 'tt', 'alpha', 'beta'])
      assert.equal(control[k], earliest[k], id + ' prima anticipazione ' + k)
    first = { path, source, control, active: earliest }
  } else assert.equal(delta, 0)
  return {
    id, mode, fen, move, delta, first, largest,
    off: { line: off.lineNumber, d4: off.d4, roots: off.roots },
    on: { line: on.lineNumber, d4: on.d4, roots: on.roots, counts: on.total,
      distinctFailedVisits: on.distinctFailedVisits }
  }
}

function aggregate(items) {
  const breakdown = {}
  for (const scope of scopes) {
    const byType = {}
    for (const type of categories) {
      const { calls, same, ...rest } = combine(items.map(r => r.stats[scope][type]))
      byType[type] = rest
    }
    breakdown[scope] = { total: combine(items.map(r => r.stats[scope].total)), byType }
  }
  return { ...breakdown, total: combine(items.map(r => r.total)),
    d4: sum(items.map(r => r.d4)), quiescence: sum(items.map(r => r.quiescence)),
    byPly: [1, 2, 3].map(ply => sum(items.map(r => r.byPly[ply - 1]))),
    distinctFailedVisits: sum(items.map(r => r.distinctFailedVisits)),
    positionsChanged: items.filter(r => r.total.changed > 0).length,
    positionsTried: items.filter(r => r.total.tried > 0).length }
}

// Conserva i conteggi per FEN, i dettagli dei quattro estremi e una sola
// coppia di tracce alla volta. Tutta la selezione è successiva alla misura.
export function diagnostics() {
  const records = new Map(), extremes = { S1: {}, P1: {} }
  let off
  function add(p, row, lineNumber) {
    const trace = inspect(p, row, lineNumber)
    const { events, roots, ...summary } = trace
    const code = row.code
    const d4 = row.nodes - row.iterations[2].nodes
    assert.equal(1 + cost(roots), d4)
    const k = key(p.id, code)
    assert(!records.has(k))
    // Le sole visite non coperte dai record dei figli ordinari sono la
    // radice e i sottoalberi di quiescenza dopo il terzo ply.
    const byPly = [0, 0, 0]
    let quiescence = 0
    for (const e of events) {
      ++byPly[e.ply - 1]
      if (e.ply === 3) quiescence += e.nodes - 1
    }
    assert.equal(1 + sum(byPly) + quiescence, d4)
    records.set(k, { ...summary, d4, byPly, quiescence })
    Object.assign(trace, { d4, mode: row.mode, move: row.move, fen: p.fen })
    if (!row.reuse) {
      off = trace
      return
    }
    assert(off && off.id === p.id && off.mode === row.mode && off.move === row.move)
    const delta = d4 - off.d4
    for (const [name, direction] of Object.entries(sign)) {
      const prior = extremes[code][name]
      if (!prior || direction * (delta - prior.delta) > 0 || (delta === prior.delta && p.id < prior.id))
        extremes[code][name] = example(off, trace, direction)
    }
    off = null
  }

  function finish(data, stats) {
    assert.equal(records.size, protocol.expected.tracce)
    const byCode = {}
    for (const code of codes) {
      const items = data.map(p => records.get(key(p.id, code)))
      assert.equal(items.length, 320)
      byCode[code] = aggregate(items)
      if (!protocol.configurations[code].reuse) continue
      for (const p of data) {
        const base = code[0] + '0'
        const q = variant => p[variant].trials[0].qnodes - records.get(key(p.id, variant)).quiescence
        assert.equal(q(code), q(base), 'Quiescenza d1-d3 diversa ' + p.id)
      }
      const reference = stats.groups.totale.comparisons.find(c => c.a === code)
      for (const name of Object.keys(sign)) {
        const { id, delta } = extremes[code][name]
        assert.deepEqual({ id, delta }, reference[name])
      }
    }
    return { byCode, extremes }
  }
  return { add, finish, records }
}

export function pairedFiles(data, records) {
  const pairs = ['id,gruppo,fen,metodo,mossa,d3,spento_d4,acceso_d4,delta_d4,spento_cumulativo,acceso_cumulativo,spento_ms,acceso_ms,delta_ms,cambi,tentativi,tagli,falliti,visite_falliti,visite_distinte_falliti']
  const positions = ['id,gruppo,fen,config,mossa,L,U,d3,d4,cumulativo,ms1,ms2,ms3,ms4,posto1,posto2,posto3,posto4,riga_traccia']
  const costs = []
  for (const p of data) {
    for (const code of codes) {
      const o = p[code], r = o.trials[0], t = records.get(key(p.id, code))
      assert.equal(o.d4, t.d4)
      positions.push([p.id, p.group, p.fen, code, r.move, r.iterations[3].lower, r.iterations[3].upper,
        r.iterations[2].nodes, o.d4, o.nodes, ...o.trials.map(t => t.wallMs), ...o.trials.map(t => t.slot), t.lineNumber].join(','))
      if (!r.reuse) continue
      const base = p[code[0] + '0']
      assert.equal(base.nodes - base.d4, o.nodes - o.d4)
      const d = t.total
      pairs.push([p.id, p.group, p.fen, r.mode, r.move, o.nodes - o.d4, base.d4, o.d4, o.d4 - base.d4,
        base.nodes, o.nodes, base.ns / 1e6, o.ns / 1e6, (o.ns - base.ns) / 1e6, d.changed, d.tried, d.cuts,
        d.failed, d.failedVisits, t.distinctFailedVisits].join(','))
      for (const scope of scopes) {
        for (const type of ['total', ...categories]) {
          const g = t.stats[scope][type]
          if (!costs.length) costs.push(['id', 'config', 'scope', 'type', ...Object.keys(g)].join(','))
          const values = { ...g }
          if (type !== 'total') values.calls = values.same = ''
          costs.push([p.id, code, scope, type, ...Object.values(values)].join(','))
        }
      }
    }
  }
  const csv = items => items.join('\n') + '\n'
  return { 'posizioni.csv': csv(positions), 'coppie.csv': csv(pairs), 'difese.csv': csv(costs) }
}
