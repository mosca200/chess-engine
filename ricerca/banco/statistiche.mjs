import assert from 'node:assert/strict'
import { random } from './piano.mjs'

const engines = ['old', 'new']
const sum = list => list.reduce((s, n) => s + n, 0)
const change = (a, b) => 100 * (b - a) / a
const rank = (sorted, p) => sorted[Math.ceil(sorted.length * p) - 1]
const indices = n => Array.from({ length: n }, (_, i) => i)

// Le repliche sono appaiate per ID, configurazione e giro. Il calendario
// verifica anche l'ordine esatto, qui non si dipende dall'ordine delle righe.
function pairRows(rows, codes, rounds) {
  assert(codes.length && new Set(codes).size === codes.length && rounds === 2 * codes.length)
  const byId = new Map()
  for (const row of rows) {
    const { id, code, engine, rep, slot, ns, nodes, qnodes, peakbytes } = row
    assert.match(id, /^[\w.-]+$/)
    assert.match(code, /^[\w.+-]+$/)
    assert(codes.includes(code) && engines.includes(engine), 'Configurazione estranea')
    assert([rep, slot].every(n => Number.isInteger(n) && n > 0 && n <= rounds), 'Giro o posto errato')
    assert([ns, nodes, qnodes, peakbytes].every(n => Number.isSafeInteger(n) && n >= 0))
    assert(ns > 0 && qnodes <= nodes)
    if (!byId.has(id)) byId.set(id, codes.map(code => ({ id, code, old: [], new: [] })))
    const trials = byId.get(id)[codes.indexOf(code)][engine]
    assert(!trials[rep - 1], 'Replica duplicata per ' + id + ' ' + code + ' ' + engine)
    trials[rep - 1] = row
  }
  assert(byId.size && rows.length === byId.size * rounds ** 2, 'Repliche mancanti')
  return [...byId.keys()].sort().map(id => {
    const pairs = byId.get(id)
    const series = pairs.flatMap(pair => engines.map(e => pair[e]))
    for (const run of series) assert.equal(new Set(run.map(r => r.slot)).size, rounds, 'Rotazione incompleta')
    for (let i = 0; i < rounds; i++)
      assert.equal(new Set(series.map(run => run[i].slot)).size, rounds, 'Posto duplicato')
    for (const p of pairs) {
      const { nodes, qnodes } = p.old[0]
      for (const e of engines) {
        const times = p[e].map(r => r.ns)
        assert(p[e].every(r => r.nodes === nodes && r.qnodes === qnodes),
          'Visite discordanti per ' + id + ' ' + p.code)
        const total = sum(times)
        assert(Number.isSafeInteger(total * byId.size), 'Tempi fuori dalla precisione intera dei ns')
        p[e + 'Ns'] = total
      }
    }
    return pairs
  })
}

// Una sola estrazione di indici per tutti i metodi. Ogni riga contiene
// le somme intere dei tempi sui giri di una FEN, vecchio e nuovo a coppie.
function bootstrap(groups, { seed, resamples, percentile }) {
  assert(Number.isSafeInteger(resamples) && resamples > 0)
  assert.deepEqual(percentile, [0.025, 0.975])
  const rng = random(seed)
  const matrix = groups.map(pairs => pairs.flatMap(p => [p.oldNs, p.newNs]))
  const total = new Float64Array(matrix[0].length)
  const effects = groups[0].map(() => new Float64Array(resamples))
  for (let k = 0; k < resamples; k++) {
    total.fill(0)
    for (let j = 0; j < matrix.length; j++) {
      const row = matrix[Math.floor(rng() * matrix.length)]
      for (let i = 0; i < total.length; i++) total[i] += row[i]
    }
    for (let m = 0; m < effects.length; m++) effects[m][k] = change(total[2 * m], total[2 * m + 1])
  }
  return effects.map(sample => {
    sample.sort()
    return percentile.map(q => rank(sample, q))
  })
}

function distribution(ns, divisor = 1) {
  const count = ns.length
  const sorted = ns.toSorted((a, b) => a - b)
  const middle = Math.floor(count / 2)
  const median = count % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
  return { count, medianMs: median / divisor / 1e6, p95Ms: rank(sorted, 0.95) / divisor / 1e6 }
}

function time(ns) {
  const totalNs = sum(ns)
  const totalMs = totalNs / 1e6
  return { ...distribution(ns), totalNs, totalMs, meanMs: totalMs / ns.length }
}

function signs(delta) {
  return { faster: delta.filter(t => t < 0).length, equal: delta.filter(t => t === 0).length,
    slower: delta.filter(t => t > 0).length }
}

function summarize(pairs, rounds, ci95, margin) {
  const times = engine => pairs.flatMap(p => p[engine].map(t => t.ns))
  const old = times('old'), current = times('new')
  const delta = current.map((ns, i) => ns - old[i])
  const perFen = pairs.map(p => p.newNs - p.oldNs)
  const verdict = ci95[1] <= margin ? 'superato' : ci95[0] > margin ? 'regressione' : 'inconcludente'
  return {
    code: pairs[0].code, old: time(old), new: time(current),
    delta: { ...time(delta), ...signs(delta) },
    perFen: { ...distribution(perFen, rounds), ...signs(perFen) },
    roundDeltaMs: indices(rounds).map(i => sum(pairs.map(p => p.new[i].ns - p.old[i].ns)) / 1e6),
    nodesPerPass: sum(pairs.map(p => p.old[0].nodes)), qnodesPerPass: sum(pairs.map(p => p.old[0].qnodes)),
    percent: change(sum(old), sum(current)), ci95, verdict
  }
}

function csv(groups, rounds) {
  const header = ['id', 'metodo', 'nodi', 'qnodes', 'vecchio_ns', 'nuovo_ns', 'delta_ns',
    ...indices(rounds).flatMap(i => ['vecchio_ns_', 'nuovo_ns_', 'posto_vecchio_', 'posto_nuovo_'].map(h => h + (i + 1)))]
  const lines = groups.flatMap(pairs => pairs.map(p => [
    p.id, p.code, p.old[0].nodes, p.old[0].qnodes, p.oldNs, p.newNs, p.newNs - p.oldNs,
    ...indices(rounds).flatMap(i => [p.old[i].ns, p.new[i].ns, p.old[i].slot, p.new[i].slot])
  ]))
  return [header, ...lines].map(row => row.join(',')).join('\n') + '\n'
}

function report({ searches, positions, rounds, processPeakBytes: peak, methods, bootstrap, marginPercent }) {
  const format = digits => new Intl.NumberFormat('it-IT', { useGrouping: 'always',
    minimumFractionDigits: digits, maximumFractionDigits: digits }).format
  const n = format(0), ms = format(3), digits = format(4)
  const pct = x => (x > 0 ? '+' : '') + digits(x) + '%'
  const memory = bytes => bytes ? ms(bytes / 2 ** 20) + ' MiB (' + n(bytes) + ' byte)' : 'non disponibile'
  const pair = x => ms(x.medianMs) + ' / ' + ms(x.p95Ms)
  const signs = x => [x.faster, x.equal, x.slower].map(n).join(' / ')
  return [
    '## Prestazioni', '',
    n(searches) + ' ricerche cronometrate da `go` a `bestmove`' +
      ' su ' + n(positions) + ' FEN, ' + rounds + ' giri per configurazione. Tempi in millisecondi. ' +
      'La mediana è il punto medio dei due valori centrali per gruppi pari. Il p95 usa il rango superiore.', '',
    '| Metodo | Binario | Ricerche | Totale | Mediana | p95 |',
    '|---|---|---:|---:|---:|---:|',
    ...methods.flatMap(m => engines.map(e => ['| ' + m.code, e === 'old' ? 'Riferimento' : 'Nuovo',
      n(m[e].count), ms(m[e].totalMs), ms(m[e].medianMs), ms(m[e].p95Ms) + ' |'].join(' | '))), '',
    'Le differenze sottraggono il riferimento dal nuovo binario a parità di metodo, FEN e giro. ' +
      'La variazione è 100 × (somma nuova − somma di riferimento) / somma di riferimento. ' +
      'Gli intervalli percentili al 95% usano ' + n(bootstrap.resamples) + ' ricampionamenti appaiati per FEN ' +
      'con seme ' + bootstrap.seed + '. Gli ID sono ordinati in ASCII. Ogni estrazione usa gli stessi indici ' +
      'per tutti i metodi, conserva i giri insieme e ricalcola il rapporto delle somme.', '',
    '| Metodo | Δ totale | Variazione | IC 95% | Verdetto |',
    '|---|---:|---:|---|---|',
    ...methods.map(m => ['| ' + m.code, ms(m.delta.totalMs), pct(m.percent),
      'da ' + pct(m.ci95[0]) + ' a ' + pct(m.ci95[1]), m.verdict + ' |'].join(' | ')), '',
    'Il controllo è superato se l’estremo superiore non supera ' + pct(marginPercent) +
      '. Una regressione richiede l’estremo inferiore sopra il margine. Negli altri casi l’esito è inconcludente. ' +
      'La classificazione precede gli arrotondamenti.', '',
    '| Metodo | Δ mediana / p95 | Ricerche − / = / + | Δ mediana / p95 per FEN | FEN − / = / + |',
    '|---|---:|---:|---:|---:|',
    ...methods.map(m => ['| ' + m.code, pair(m.delta), signs(m.delta), pair(m.perFen), signs(m.perFen) + ' |'].join(' | ')), '',
    'Per FEN si usa la media dei giri. I segni indicano un nuovo binario più rapido, uguale o più lento.', '',
    'Picco di memoria residente del processo di riferimento ' + memory(peak.old) +
      ', del nuovo processo ' + memory(peak.new) + '. Ogni processo resta attivo fra più ricerche e metodi. ' +
      'Il picco riguarda il processo nel suo insieme e non si può attribuire a una singola ricerca.'
  ].join('\n')
}

export function costs(rows, config) {
  const { codes, sequences, marginPercent } = config
  assert(Number.isFinite(marginPercent))
  const rounds = sequences.length
  const groups = pairRows(rows, codes, rounds)
  const intervals = bootstrap(groups, config.bootstrap)
  const methods = codes.map((_, i) => summarize(groups.map(g => g[i]), rounds, intervals[i], marginPercent))
  const processPeakBytes = { old: 0, new: 0 }
  for (const { engine, peakbytes } of rows) processPeakBytes[engine] = Math.max(processPeakBytes[engine], peakbytes)
  const summary = { positions: groups.length, searches: rows.length, pairs: rows.length / 2, rounds,
    processPeakBytes, bootstrap: config.bootstrap, marginPercent, methods }
  return { summary, csv: csv(groups, rounds), markdown: report(summary) }
}
