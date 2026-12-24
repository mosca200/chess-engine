import assert from 'node:assert/strict'
import { isProfile } from './risposta.mjs'

const counts = ['ordinary', 'entries', 'recursive', 'ordinaryTT', 'qTT', 'standPat',
  'checks', 'evasions', 'captures', 'promotions']
const work = ['generations', 'legalMoves', 'orders', 'orderedMoves', 'evaluations',
  'generationNs', 'orderNs', 'evaluationNs']
const regions = ['ordinaryWork', 'qWork']
const zero = keys => Object.fromEntries(keys.map(k => [k, 0]))
const empty = depth => ({ depth, ...zero(counts), ordinaryWork: zero(work), qWork: zero(work), histogram: new Map() })
const valid = n => Number.isSafeInteger(n) && n >= 0
const pct = (n, d) => d ? 100 * n / d : null

function check(p, delta, mode, details) {
  assert(counts.every(k => valid(p[k])) && regions.every(r => work.every(k => valid(p[r][k]))))
  const q = p.entries + p.recursive
  assert.equal(p.ordinary + q, delta, 'Visite del livello')
  assert(p.ordinary > p.ordinaryTT && p.qTT <= q)
  const root = Number(p.depth === 1) - Number(mode.startsWith('Soglia'))
  assert.equal(p.ordinaryWork.generations, p.ordinary - p.ordinaryTT + root, 'Generazioni ordinarie')
  assert.equal(p.qWork.generations, q - p.qTT, 'Generazioni in quiescenza')
  assert(p.standPat <= p.qWork.evaluations && p.checks + p.qWork.evaluations <= q - p.qTT)
  assert(p.evasions <= p.recursive && p.captures <= p.recursive && p.promotions <= p.recursive)
  // Una cattura può anche promuovere o evadere da uno scacco.
  assert(p.evasions + p.captures + p.promotions >= p.recursive)
  assert(p.qWork.orders <= p.qWork.generations)
  assert(p.recursive <= p.qWork.orderedMoves && p.qWork.orderedMoves <= p.qWork.legalMoves)
  let sequences = 0, visits = 0, max = 0
  assert(Array.isArray(p.histogram))
  for (const bin of p.histogram) {
    assert(Array.isArray(bin) && bin.length === 2)
    const [cost, count] = bin
    assert(valid(cost) && cost > max && valid(count) && count > 0)
    sequences += count
    visits += cost * count
    max = cost
  }
  assert.equal(sequences, p.entries, 'Numero di sequenze')
  assert.equal(visits, q, 'Visite delle sequenze')
  assert.equal(Object.hasOwn(p, 'example'), details && max > 0, 'Esempio mancante o fuori campione')
  if (Object.hasOwn(p, 'example')) {
    const { path, cost, expanded, maxPly } = p.example
    assert(cost === max && expanded === cost - 1)
    assert(valid(maxPly) && maxPly >= p.depth + Number(expanded > 0) && maxPly <= p.depth + expanded)
    assert(Array.isArray(path) && path.length === p.depth)
    for (const move of path) assert.match(move, /^[a-h][1-8][a-h][1-8][qrbn]?$/)
  }
}

function merge(total, p) {
  for (const k of counts) total[k] += p[k]
  for (const r of regions) for (const k of work) total[r][k] += p[r][k]
  for (const [cost, count] of p.histogram) total.histogram.set(cost, (total.histogram.get(cost) ?? 0) + count)
}

// Ogni primo ingresso pesa una volta. Si ordinano le sole classi di costo,
// senza espandere in memoria tutte le sequenze di tutti gli alberi.
function summarize(p, quantiles) {
  const histogram = [...p.histogram].sort((a, b) => a[0] - b[0])
  const qnodes = p.entries + p.recursive, nodes = p.ordinary + qnodes
  function rank(probability) {
    let remaining = Math.ceil(p.entries * probability)
    for (const [cost, n] of histogram) if ((remaining -= n) <= 0) return cost
    return null
  }
  const count = Math.ceil(p.entries / 100)
  let visits = 0, remaining = count
  for (let i = histogram.length - 1; remaining; --i) {
    const [cost, n] = histogram[i]
    const take = Math.min(remaining, n)
    visits += take * cost
    remaining -= take
  }
  const distribution = {
    mean: p.entries ? qnodes / p.entries : null, max: histogram.at(-1)?.[0] ?? null,
    quantiles: Object.fromEntries(quantiles.map(t => [t, rank(t)])),
    unitCount: p.histogram.get(1) ?? 0, topOnePercent: { count, visits, percent: pct(visits, qnodes) }
  }
  return { ...p, nodes, qnodes, qPercent: pct(qnodes, nodes), histogram, distribution }
}

export function profile({ codes, details, quantiles }) {
  assert(codes.length > 0 && new Set(codes).size === codes.length)
  assert(quantiles.length && quantiles.every(t => Number.isFinite(t) && t > 0 && t <= 1))
  const groups = new Map(codes.map(code => [code, { ids: new Set(), levels: [], examples: [] }]))
  let depth
  function add(row, raw, parsed) {
    const { id, code } = row
    const group = groups.get(code)
    assert(group && !group.ids.has(id), 'Profilo estraneo o duplicato ' + id + ' ' + code)
    assert.equal(row.details, details.includes(id))
    const levels = raw.lines.filter(isProfile).map(s => JSON.parse(s.slice('info string profile '.length)))
    depth ??= levels.length
    assert(depth && levels.length === depth && levels.length === parsed.levels.length)
    let nodes = 0, qnodes = 0, hits = 0, evaluations = 0
    for (const [i, p] of levels.entries()) {
      const current = parsed.levels[i]
      assert(p.depth === i + 1 && p.depth === current.depth)
      check(p, current.nodes - nodes, parsed.mode, row.details)
      nodes = current.nodes
      qnodes += p.entries + p.recursive
      hits += p.ordinaryTT + p.qTT
      evaluations += p.ordinaryWork.evaluations + p.qWork.evaluations
    }
    assert.deepEqual([nodes, qnodes, hits, evaluations],
      [parsed.nodes, parsed.qnodes, parsed.tthits, parsed.evaluations], 'Totali del profilo ' + id + ' ' + code)
    for (const [i, p] of levels.entries()) merge(group.levels[i] ??= empty(p.depth), p)
    const last = levels.at(-1)
    if (last.example) group.examples.push({ id, depth, ...last.example })
    group.ids.add(id)
  }
  function finish() {
    const ids = groups.get(codes[0]).ids
    assert(ids.size && details.every(id => ids.has(id)))
    const methods = codes.map(code => {
      const group = groups.get(code)
      assert.deepEqual(group.ids, ids, 'Profili mancanti ' + code)
      const total = empty(null)
      for (const level of group.levels) merge(total, level)
      return { code, levels: group.levels.map(p => summarize(p, quantiles)),
        total: summarize(total, quantiles), examples: group.examples }
    })
    const searches = ids.size * methods.length
    const summary = { positions: ids.size, searches, levels: searches * depth, quantiles, methods }
    return { summary, markdown: report(summary) }
  }
  return { add, finish }
}

function table(header, rows) {
  return [header, header.map(() => '---'), ...rows].map(r => '| ' + r.join(' | ') + ' |').join('\n')
}

function report({ positions, searches, levels, methods, quantiles }) {
  const format = new Intl.NumberFormat('it-IT', { useGrouping: 'always', maximumFractionDigits: 3 }).format
  const n = x => x == null ? '—' : format(x)
  const rows = methods.flatMap(m => [...m.levels, m.total].map(p => [m.code, p.depth ?? 'Tutti', p]))
  const byLevel = (header, cells) => table(['Metodo', 'Livello', ...header],
    rows.map(([code, d, p]) => [code, d, ...cells(p).map(n)]))
  const examples = methods.flatMap(m => m.examples.map(e =>
    [m.code, e.id, e.depth, e.path.join(' '), n(e.cost), n(e.expanded), n(e.maxPly)]))
  const sections = [
    '## Profilo della quiescenza',
    'Sessione diagnostica separata su ' + n(positions) + ' posizioni. Le ' + n(searches) +
      ' ricerche hanno prodotto ' + n(levels) + ' livelli. Per ogni livello la somma di ordinarie, primi ingressi e ' +
      'ricorsive coincide con l’incremento del contatore UCI. Q comprende ingressi e ricorsione, anche su uscita immediata dalla tabella delle trasposizioni (TT).',
    byLevel(['Ordinarie', 'Ingressi Q', 'Ricorsive Q', 'Totale', 'Q %', 'TT ordinaria', 'TT Q'],
      p => [p.ordinary, p.entries, p.recursive, p.nodes, p.qPercent, p.ordinaryTT, p.qTT]),
    'Gli arresti statici escludono i reclami già sufficienti per il taglio. Gli scacchi contano nodi Q non terminali dopo la TT. ' +
      'Evasioni, catture e promozioni descrivono mosse realmente visitate in Q e possono sovrapporsi.',
    byLevel(['Arresti statici', 'In scacco', 'Evasioni', 'Catture', 'Promozioni'],
      p => [p.standPat, p.checks, p.evasions, p.captures, p.promotions]),
    '### Costo delle sequenze tattiche',
    'Ogni sequenza conta il primo ingresso in Q e tutte le visite fino al ritorno, inclusi i rami alternativi. ' +
      'I quantili usano il rango arrotondato per eccesso fra le sequenze del gruppo. La coda comprende l’1% più costoso, ' +
      'arrotondato per eccesso in numero di sequenze. La sua quota è calcolata sulle visite Q.',
    byLevel(['Costo 1 (%)', 'Media', ...quantiles.map(t => 'p' + n(100 * t)), 'Max', 'Visite Q nella coda', 'Quota %'],
      ({ distribution: d, entries }) => [pct(d.unitCount, entries), d.mean, ...quantiles.map(t => d.quantiles[t]),
        d.max, d.topOnePercent.visits, d.topOnePercent.percent]),
    ...methods.map(({ code, total: p }) => {
      if (!p.entries) return code + ' non ha raggiunto la quiescenza.'
      const shares = [['generations', 'generazioni'], ['orders', 'ordinamenti'], ['evaluations', 'valutazioni']]
        .filter(([k]) => p.ordinaryWork[k] + p.qWork[k])
        .map(([k, label]) => label + ' ' + n(pct(p.qWork[k], p.ordinaryWork[k] + p.qWork[k])) + '%')
      return code + ' concentra il ' + n(p.qPercent) + '% delle visite in Q. La coda assorbe il ' +
        n(p.distribution.topOnePercent.percent) + '% delle visite Q. Quote delle chiamate svolte in Q (' + shares.join(', ') + ').'
    }),
    '### Lavoro per componente',
    'La generazione conta la lista legale completa prima del filtro tattico. Il primo livello include la lista preliminare della radice. ' +
      'AlphaBeta e PVS la rigenerano a ogni livello, le modalità a soglia la riutilizzano. ' +
      'Le durate sommano il tempo trascorso (wall time) nelle sole chiamate strumentate e risentono della misura stessa. ' +
      'Da questi tempi non si ricavano consumo CPU o prestazioni a diagnostica spenta.',
    table(['Metodo', 'Livello', 'Ambito', 'Generazioni', 'Mosse legali', 'Ordinamenti', 'Mosse ordinate', 'Valutazioni',
      'Generazione ms', 'Ordine ms', 'Valutazione ms'], rows.flatMap(([code, d, p]) => regions.map(r => {
      const w = p[r]
      return [code, d, r === 'qWork' ? 'Q' : 'Ordinaria', ...[w.generations, w.legalMoves, w.orders, w.orderedMoves,
        w.evaluations, w.generationNs / 1e6, w.orderNs / 1e6, w.evaluationNs / 1e6].map(n)]
    })))
  ]
  if (examples.length) sections.push('### Esempi prefissati',
    'Il percorso va dalla radice al primo ingresso della sequenza più costosa dell’ultimo livello per ciascun caso. ' +
    'La profondità massima è espressa in semimosse dalla radice.',
    table(['Metodo', 'ID', 'Livello', 'Percorso UCI', 'Costo', 'Ricorsive', 'Profondità massima'], examples))
  return sections.join('\n\n')
}
