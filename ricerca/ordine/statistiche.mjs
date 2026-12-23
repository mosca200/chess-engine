import assert from 'node:assert/strict'

const groupNames = { totale: 'Totale', breve: 'Brevi', lunga: 'Lunghe' }
const resamples = 10000
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0
const sum = a => a.reduce((s, x) => s + x, 0)
const rank = (sorted, p) => sorted[Math.ceil(sorted.length * p) - 1]
const change = (a, b) => b ? 100 * (a - b) / b : null
const fourth = r => r.iterations[3].nodes - r.iterations[2].nodes

// Un solo conteggio per FEN dopo aver verificato le tre repliche.
function organize(cases, rows, modes) {
  const index = new Map(cases.map(({ id, group }) => [id, { id, group, [modes[0]]: [], Soglia: [], PVS: [] }]))
  assert(index.size && index.size === cases.length, 'Campione vuoto o ID duplicati')
  for (const r of rows) {
    const p = index.get(r.id)
    const context = r.id + ' ' + r.mode + ' replica ' + r.rep
    assert(p && modes.includes(r.mode) && [1, 2, 3].includes(r.rep) && !p[r.mode][r.rep - 1],
      'Prova inattesa o duplicata per ' + context)
    assert(r.depth === 4 && r.iterations.length === 4 && r.iterations[3].nodes === r.nodes &&
      fourth(r) > 0, 'd4 incompleta per ' + context)
    p[r.mode][r.rep - 1] = r
  }
  for (const p of index.values()) {
    for (const mode of modes) {
      const reps = p[mode]
      assert(reps[0] && reps[1] && reps[2], 'Terna incompleta per ' + p.id + ' ' + mode)
      for (const r of reps.slice(1)) {
        assert(r.iterations.every((it, i) => it.nodes === reps[0].iterations[i].nodes),
          'Visite non riproducibili per ' + p.id + ' ' + mode)
      }
    }
  }
  return [...index.values()].sort(byId)
}

// Mulberry32, come nella misura T02-01C. L'indice estratto è comune ai
// due metodi. La statistica è il rapporto delle somme in ciascun campione.
function bootstrap(a, b, seed) {
  const samples = new Float64Array(resamples)
  let state = seed
  for (let k = 0; k < resamples; k++) {
    let left = 0, right = 0
    for (let j = 0; j < a.length; j++) {
      state = (state + 0x6d2b79f5) >>> 0
      let t = Math.imul(state ^ (state >>> 15), state | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      const i = Math.floor(((t ^ (t >>> 14)) >>> 0) * a.length / 2 ** 32)
      left += a[i]
      right += b[i]
    }
    samples[k] = change(left, right)
  }
  samples.sort()
  return [rank(samples, 0.025), rank(samples, 0.975)]
}

function signs(values) {
  const fewer = values.filter(x => x < 0).length
  const more = values.filter(x => x > 0).length
  return { fewer, equal: values.length - fewer - more, more }
}

function visits(sample, left, right, count, seed) {
  const a = sample.map(p => count(p[left][0]))
  const b = sample.map(p => count(p[right][0]))
  const deltas = a.map((n, i) => n - b[i])
  const leftNodes = sum(a), rightNodes = sum(b)
  const ci95 = bootstrap(a, b, seed)
  return {
    leftNodes, rightNodes, delta: leftNodes - rightNodes,
    ratio: leftNodes / rightNodes, percent: change(leftNodes, rightNodes), ci95,
    verdict: ci95[1] < 0 ? 'risparmio' : ci95[0] > 0 ? 'aggravio' : 'inconcludente',
    savedNodes: Math.abs(sum(deltas.filter(d => d < 0))), addedNodes: sum(deltas.filter(d => d > 0)),
    ...signs(deltas)
  }
}

// I tempi provengono da hrtime.bigint() e da millisecondi interi del motore.
// Il confronto dei segni avviene sulla somma in ns, prima di dividere per tre.
function timing(sample, clock, left, right) {
  const ns = r => Math.round(r[clock] * 1e6)
  const values = sample.map(p => p[left].map((r, i) => ns(r) - (right ? ns(p[right][i]) : 0)))
  function profile(items, divisor = 1) {
    const scale = 1e6 * divisor
    const sorted = items.toSorted((a, b) => a - b)
    const n = sorted.length
    const total = sum(items) / scale
    const median = (sorted[(n - 1) >> 1] + sorted[n >> 1]) / (2 * scale)
    return { n, total, mean: total / n, median, p95: rank(sorted, 0.95) / scale,
      ...(right ? signs(items) : {}) }
  }
  return {
    ...profile(values.flat()),
    byRep: [0, 1, 2].map(i => ({ rep: i + 1, ...profile(values.map(v => v[i])) })),
    perFen: profile(values.map(sum), 3)
  }
}

function resources(sample, group, mode) {
  const first = sample.map(p => p[mode][0])
  const counters = ['nodes', 'qnodes', 'evaluations', 'hits', 'decisions', 'open',
    'questions', 'interrupted', 'probes', 'researches']
  const cost = Object.fromEntries(counters.map(key => [key, sum(first.map(r => r[key]))]))
  return {
    group, mode, positions: sample.length, d3: sum(first.map(r => r.iterations[2].nodes)),
    incremental: sum(first.map(fourth)), ...cost,
    wallMs: timing(sample, 'wallMs', mode), timeMs: timing(sample, 'timeMs', mode)
  }
}

function extremes(positions, sign, variant) {
  return positions.map(p => ({ id: p.id, delta: fourth(p[variant][0]) - fourth(p.Soglia[0]) }))
    .filter(x => sign * x.delta > 0)
    .sort((a, b) => sign * (b.delta - a.delta) || byId(a, b))
    .slice(0, 3).map(x => x.id)
}

export function summarize(cases, rows, seed = 123456789, variant = 'SogliaU3') {
  assert.ok(['SogliaU3', 'SogliaConferma'].includes(variant))
  const modes = [variant, 'Soglia', 'PVS']
  const pairs = [[variant, 'Soglia'], [variant, 'PVS'], ['Soglia', 'PVS']]
  assert.equal(seed >>> 0, seed, 'Seme non valido')
  const positions = organize(cases, rows, modes)
  const comparisons = [], methods = []
  for (const group of Object.keys(groupNames)) {
    const sample = positions.filter(p => group === 'totale' || p.group === group)
    if (!sample.length) continue
    const costs = modes.map(m => resources(sample, group, m))
    methods.push(...costs)
    for (const [left, right] of pairs) {
      const comparison = {
        group, left, right, positions: sample.length,
        incremental: visits(sample, left, right, fourth, seed),
        cumulative: visits(sample, left, right, r => r.nodes, seed)
      }
      for (const clock of ['wallMs', 'timeMs']) {
        const total = m => costs.find(c => c.mode === m)[clock].total
        comparison[clock] = timing(sample, clock, left, right)
        comparison[clock].percent = change(total(left), total(right))
      }
      comparisons.push(comparison)
    }
  }
  const { group, left, right, incremental } = comparisons[0]
  const data = {
    positions: positions.length, searches: rows.length, seed, generator: 'Mulberry32', resamples,
    primary: { group, left, right, positions: positions.length, ...incremental },
    comparisons, methods, savings: extremes(positions, -1, variant), increases: extremes(positions, 1, variant)
  }
  return { data, markdown: render(data) }
}

const formats = [0, 1, 2, 3, 4].map(digits => new Intl.NumberFormat('it-IT', {
  minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: 'always'
}))
const num = (x, digits = 0) => formats[digits].format(x)
const signed = (x, d = 0) => (x > 0 ? '+' : '') + num(x, d)
const pct = n => n === null ? '—' : signed(n, 4) + '%'
const range = x => pct(x.ci95[0]) + ' a ' + pct(x.ci95[1])
const balance = x => [x.fewer, x.equal, x.more].map(n => num(n)).join(' / ')
const pair = r => r.left + ' − ' + r.right
const times = t => num(t.median, 3) + ' / ' + num(t.p95, 3)

function render(data) {
  const p = data.primary
  const lines = [
    '## Visite del quarto livello', '',
    '**' + p.left + ' rispetto a Soglia** · ' + pct(p.percent) + ' con IC 95% da ' + range(p) +
      '. Esito **' + p.verdict + '**.', '',
    'Ogni FEN conta una volta. Si sottrae al cumulativo di d4 quello di d3 dopo aver verificato ' +
      'che le tre repliche concordino sulle visite di ogni livello. La variazione è 100 × (ΣA − ΣB) / ΣB. ' +
      'I valori negativi indicano un risparmio. Le colonne − / = / + contano le FEN con costo minore, ' +
      'uguale o maggiore per A.', '',
    'Per ciascun confronto si estraggono con rimpiazzo le FEN appaiate del gruppo e si ricalcola ' +
      'il rapporto delle somme in ciascuno dei ' + num(data.resamples) + ' campioni. ID in ordine ASCII, ' +
      data.generator + ' con seme ' + data.seed + '. Intervallo percentile al 2,5% e 97,5% con rango ' +
      'arrotondato per eccesso. Se include zero, il risultato è inconcludente. I confronti secondari sono descrittivi.', ''
  ]
  function table(header, rows) {
    const line = cells => '| ' + cells.join(' | ') + ' |'
    lines.push(line(header), line(header.map(() => '---')), ...rows.map(line), '')
  }
  for (const field of ['incremental', 'cumulative']) {
    if (field === 'cumulative') lines.push('## Visite cumulative fino a d4', '')
    table(['Gruppo', 'A − B', 'FEN', 'Visite A', 'Visite B', 'Δ visite', 'Variazione', 'IC 95%', '− / = / +'],
      data.comparisons.map(r => {
        const v = r[field]
        return [groupNames[r.group], pair(r), r.positions, num(v.leftNodes), num(v.rightNodes),
          signed(v.delta), pct(v.percent), range(v), balance(v)]
      }))
    if (field === 'incremental') lines.push('Sul quarto livello ' + p.left + ' risparmia complessivamente ' +
      num(p.savedNodes) + ' visite nelle posizioni dove costa meno di Soglia e ne aggiunge ' +
      num(p.addedNodes) + ' nelle altre. Il saldo è di ' + signed(p.delta) + ' visite.', '')
  }
  lines.push('## Lavoro per metodo', '',
    'I totali usano una sola replica per FEN. Le visite comprendono anche quelle ripetute e la quiescenza (Q). ' +
      'I contatori finali coprono tutti e quattro i livelli. I riusi TT sono quelli risolutivi.', '')
  table(['Gruppo', 'Metodo', 'Cumulativo d3', 'Solo d4', 'Cumulativo d4', 'Q', 'Valutazioni', 'Riusi TT',
    'Decisioni / aperte', 'Domande / interrotte', 'Sondaggi / seconde'],
    data.methods.map(r => [groupNames[r.group], r.mode, num(r.d3), num(r.incremental), num(r.nodes),
      num(r.qnodes), num(r.evaluations), num(r.hits), num(r.decisions) + ' / ' + num(r.open),
      num(r.questions) + ' / ' + num(r.interrupted), num(r.probes) + ' / ' + num(r.researches)]))

  lines.push('## Tempi fino a d4', '',
    'Tempi in ms su tutte le ricerche, dal comando `go` alla risposta `bestmove` per il tempo esterno ' +
      'e secondo il contatore del motore per quello interno. Per FEN si usa la media delle tre repliche. ' +
      'La mediana usa i due valori centrali quando il numero è pari. Il p95 usa il rango arrotondato per eccesso.', '')
  table(['Gruppo', 'Metodo', 'Ricerche', 'Esterno totale', 'Med. / p95', 'Per FEN med. / p95',
    'Interno totale', 'Med. / p95', 'Per FEN med. / p95'],
    data.methods.map(r => [groupNames[r.group], r.mode, num(r.wallMs.n),
      ...[r.wallMs, r.timeMs].flatMap(t => [num(t.total, 3), times(t), times(t.perFen)])]))
  lines.push('Ogni differenza confronta i tempi di A e B sulla stessa FEN nella stessa replica. La variazione ' +
    'percentuale confronta i tempi totali. Le distribuzioni riassumono prima le singole differenze e poi la loro ' +
    'media per FEN. Le colonne − / = / + contano i confronti più rapidi, uguali o più lenti per A.', '')
  for (const [clock, label] of [['wallMs', 'Tempo esterno'], ['timeMs', 'Tempo interno']]) {
    lines.push('### ' + label + ' · differenze appaiate in ms', '')
    table(['Gruppo', 'A − B', 'Δ totale', 'Variazione', 'Δ medio', 'Coppie med. / p95', 'Coppie − / = / +',
      'FEN med. / p95', 'FEN − / = / +'], data.comparisons.map(r => {
      const t = r[clock]
      return [groupNames[r.group], pair(r), signed(t.total, 3), pct(t.percent), signed(t.mean, 3),
        times(t), balance(t), times(t.perFen), balance(t.perFen)]
    }))
  }
  return lines.join('\n')
}
