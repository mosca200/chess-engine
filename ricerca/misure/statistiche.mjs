// Le righe arrivano dopo i controlli UCI. Nessun accesso al motore o al disco.
import assert from 'node:assert/strict'

const modes = ['Soglia', 'PVS', 'AlphaBeta']
const pairs = [['Soglia', 'PVS'], ['Soglia', 'AlphaBeta'], ['PVS', 'AlphaBeta']]
const budgets = { t50: 50, t200: 200, n1024: null, n4096: null }
const groups = ['totale', 'breve', 'lunga']
const depths = [2, 3, 4]
const resamples = 10000
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0
const sum = (items, f) => items.reduce((total, item) => total + f(item), 0)
const rank = (sorted, p) => sorted[Math.ceil(sorted.length * p) - 1]

// Mulberry32. Stesso seme e stesso ordine degli ID per ciascun confronto.
function generator(seed) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Ogni posizione conserva tutte le proprie repliche. Il denominatore comune
// permette di sommare interi anche quando la differenza media vale un terzo.
function bootstrap(sums, reps, seed) {
  const rng = generator(seed)
  const n = sums.length
  const means = new Float64Array(resamples)
  for (let b = 0; b < resamples; ++b) {
    let total = 0
    for (let i = 0; i < n; ++i) total += sums[Math.floor(rng() * n)]
    means[b] = total / (n * reps)
  }
  means.sort()
  return [rank(means, 0.025), rank(means, 0.975)]
}

function comparison(positions, trials, group, budget, left, right, seed) {
  const n = positions.length
  const reps = trials.length / n
  const sums = positions.map(p => sum(p.trials[budget], t => t[left].depth - t[right].depth))
  const ci95 = bootstrap(sums, reps, seed)
  const different = t => t[left].move !== t[right].move
  return {
    group, budget, left, right, positions: n, reps, trials: trials.length,
    leftDepth: sum(trials, t => t[left].depth) / trials.length,
    rightDepth: sum(trials, t => t[right].depth) / trials.length,
    mean: sum(sums, x => x) / (n * reps), ci95,
    positive: sum(sums, x => x > 0), zero: sum(sums, x => x === 0), negative: sum(sums, x => x < 0),
    verdict: ci95[0] > 0 ? 'positivo' : ci95[1] < 0 ? 'negativo' : 'inconcludente',
    differentMoves: sum(trials, different),
    differentPositions: sum(positions, p => p.trials[budget].some(different))
  }
}

function timing(values, nominal) {
  values.sort((a, b) => a - b)
  const n = values.length
  return {
    median: (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2,
    p95: rank(values, 0.95),
    over: nominal === null ? null : sum(values, t => t > nominal),
    over110: nominal === null ? null : sum(values, t => t > nominal * 11 / 10)
  }
}

function resources(trials, group, budget, mode) {
  const searches = trials.map(t => t[mode])
  const matches = sum(trials, t => t[mode].move === t.reference)
  const totals = {}
  for (const key of ['nodes', 'qnodes', 'evaluations', 'hits', 'decisions', 'open',
                     'questions', 'interrupted', 'probes', 'researches']) {
    totals[key] = sum(searches, r => r[key])
  }
  return {
    group, budget, mode, searches: searches.length,
    meanDepth: sum(searches, r => r.depth) / searches.length,
    matches, agreement: matches / searches.length, fallback: sum(searches, r => r.depth === 0),
    wallMs: timing(searches.map(r => r.wallMs), budgets[budget]),
    timeMs: timing(searches.map(r => r.timeMs), budgets[budget]),
    ...totals
  }
}

// L'unita' e' una coppia (FEN, replica) a budget fissato, oppure una FEN
// unica su tutte le prove. Si legge solo il cumulativo del livello richiesto.
function cost(units, group, budget, depth, left, right) {
  let both = 0, leftOnly = 0, rightOnly = 0, leftNodes = 0, rightNodes = 0, logRatio = 0
  let fewer = 0, equal = 0
  for (const unit of units) {
    const a = unit[left][depth]
    const b = unit[right][depth]
    if (a !== undefined && b !== undefined) {
      ++both
      leftNodes += a
      rightNodes += b
      if (a < b) ++fewer
      if (a === b) ++equal
      logRatio += Math.log(a / b)
    } else if (a !== undefined) ++leftOnly
    else if (b !== undefined) ++rightOnly
  }
  const n = units.length
  return {
    group, budget, depth, left, right, units: n,
    both, excluded: n - both, leftOnly, rightOnly, neither: n - both - leftOnly - rightOnly,
    leftIncluded: both + leftOnly, leftExcluded: n - both - leftOnly,
    rightIncluded: both + rightOnly, rightExcluded: n - both - rightOnly,
    fewer, equal, more: both - fewer - equal,
    leftNodes, rightNodes, ratio: both ? leftNodes / rightNodes : null,
    geometricRatio: both ? Math.exp(logRatio / both) : null
  }
}

const emptyLevels = () => Object.fromEntries(modes.map(mode => [mode, {}]))

function organize(cases, rows) {
  const positions = [...cases].sort(byId).map(c => {
    const trials = {}
    for (const [budget, nominal] of Object.entries(budgets)) {
      trials[budget] = Array.from({ length: nominal === null ? 1 : 3 }, (_, i) =>
        ({ rep: i + 1, reference: c.reference, levels: emptyLevels() }))
    }
    return { ...c, trials, levels: emptyLevels() }
  })
  const index = new Map(positions.map(p => [p.id, p]))
  assert.equal(index.size, cases.length, 'ID ripetuto nel campione')
  for (const row of rows) {
    const p = index.get(row.id)
    const trial = p?.trials[row.budget]?.[row.rep - 1]
    assert(trial && modes.includes(row.mode) && !trial[row.mode], 'Riga imprevista o doppia per ' + row.id)
    trial[row.mode] = row
    for (const level of row.iterations) {
      if (!depths.includes(level.depth)) continue
      assert(level.nodes > 0, 'Costo cumulativo nullo per ' + row.id)
      trial.levels[row.mode][level.depth] = level.nodes
      // Prima occorrenza per metodo e livello, anche in budget diversi.
      const byDepth = p.levels[row.mode]
      byDepth[level.depth] ??= level.nodes
      assert.equal(byDepth[level.depth], level.nodes, 'Costo non riproducibile per ' + row.id)
    }
  }
  for (const p of positions) {
    for (const trials of Object.values(p.trials)) {
      for (const t of trials) assert(modes.every(m => t[m]), 'Coppia incompleta per ' + p.id)
    }
  }
  return positions
}

function examples(positions) {
  const ranked = positions.map(({ id, fen, group, length, reference, trials }) => {
    const reps = trials.t50.map(t => ({
      rep: t.rep, delta: t.Soglia.depth - t.PVS.depth,
      searches: modes.map(mode => {
        const { slot, move, depth, nodes, qnodes, wallMs, timeMs, questions, interrupted } = t[mode]
        return { mode, slot, move, depth, nodes, qnodes, wallMs, timeMs, questions, interrupted }
      })
    }))
    const deltaSum = sum(reps, r => r.delta)
    // Per spiegare il divario, cerca il cumulativo del livello più alto
    // osservato a 50 ms anche nelle altre prove della stessa posizione.
    const target = Math.max(...reps.flatMap(r => r.searches.map(s => s.depth)))
    const costs = modes.map(mode => {
      const reached = Object.values(trials).flat().find(t => t[mode].depth >= target)
      return reached?.[mode].iterations[target - 1]?.nodes ?? null
    })
    return { id, fen, group, length, reference, deltaSum, mean: deltaSum / reps.length, reps, target, costs }
  })
  function select(sign) {
    return ranked.filter(p => p.deltaSum * sign > 0)
      .sort((a, b) => sign * (b.deltaSum - a.deltaSum) || byId(a, b)).slice(0, 3)
  }
  return { favorable: select(1), unfavorable: select(-1) }
}

export function summarize(cases, rows, seed) {
  assert.equal(seed >>> 0, seed, 'Il seme deve essere uint32')
  const positions = organize(cases, rows)
  const comparisons = [], methods = [], costs = []
  for (const group of groups) {
    const sample = positions.filter(p => group === 'totale' || p.group === group)
    if (!sample.length) continue
    for (const budget of [...Object.keys(budgets), 'tutte']) {
      const unique = budget === 'tutte'
      const trials = unique ? sample : sample.flatMap(p => p.trials[budget])
      const units = trials.map(t => t.levels)
      if (!unique) {
        for (const mode of modes) methods.push(resources(trials, group, budget, mode))
      }
      for (const [left, right] of pairs) {
        if (!unique) comparisons.push(comparison(sample, trials, group, budget, left, right, seed))
        for (const d of depths) costs.push(cost(units, group, budget, d, left, right))
      }
    }
  }
  const primary = comparisons.find(r => r.group === 'totale' && r.budget === 't50'
    && r.left === 'Soglia' && r.right === 'PVS') ?? null
  const data = {
    positions: cases.length, searches: rows.length, seed, resamples, generator: 'Mulberry32',
    primary, comparisons, methods, costs, examples: examples(positions)
  }
  return { data, markdown: render(data) }
}

const groupName = { totale: 'Totale', breve: 'Brevi', lunga: 'Lunghe' }
const budgetName = { t50: '50 ms', t200: '200 ms', n1024: '1.024 nodi', n4096: '4.096 nodi', tutte: 'FEN uniche' }
const formatters = [0, 1, 2, 3, 4].map(digits => new Intl.NumberFormat('it-IT', {
  minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: 'always'
}))
const num = (x, digits = 0) => x === null ? '—' : formatters[digits].format(x)
const signed = x => (x > 0 ? '+' : '') + num(x, 4)
const interval = r => signed(r.ci95[0]) + ' a ' + signed(r.ci95[1])
const pair = (r, op) => r.left + op + r.right
const split = (a, b) => num(a) + ' / ' + num(b)
const times = t => num(t.median, 3) + ' / ' + num(t.p95, 3)
const over = t => t.over === null ? '—' : split(t.over, t.over110)
const code = x => '`' + x + '`'

function render(data) {
  const primary = data.primary
  if (!primary) return 'Nessuna posizione nel campione selezionato.\n'
  const lines = []
  function table(header, rows) {
    const line = cells => '| ' + cells.join(' | ') + ' |'
    lines.push(line(header), line(header.map(() => '---')))
    for (const row of rows) lines.push(line(row))
    lines.push('')
  }
  lines.push(
    '# T02-01C · Confronto a parità di risorse', '',
    '**Soglia meno PVS a 50 ms** · ' + signed(primary.mean) + ' semimosse in media, IC 95% da ' +
      interval(primary) + '. Saldo ' + primary.verdict + '.', '',
    num(data.positions) + ' posizioni e ' + num(data.searches) + ' ricerche. Ogni modalità ha una prova per ' +
      'budget di nodi e tre repliche per durata. Le riserve contano come profondità zero.', '',
    '## Profondità completata', '',
    'Ogni posizione pesa una volta. Si calcola prima la media delle differenze fra repliche appaiate. ' +
      'I segni + / = / − contano le posizioni in cui la somma intera delle differenze è positiva, nulla o negativa. ' +
      'Gli intervalli che comprendono zero danno un risultato inconcludente.', '',
    'Bootstrap percentile con ' + num(data.resamples) + ' ricampionamenti con rimpiazzo delle posizioni ' +
      'in ciascun gruppo, tenendo insieme le repliche. ID in ordine ASCII, ' + data.generator +
      ' con seme ' + data.seed + ' per ciascun confronto. Quantili empirici al 2,5% e 97,5% con rango ' +
      'arrotondato per eccesso. I confronti secondari sono descrittivi.', ''
  )
  table(['Gruppo', 'Budget', 'A − B', 'Posizioni', 'Media A', 'Media B', 'Δ medio', 'IC 95%', '+ / = / −'],
    data.comparisons.map(r => [groupName[r.group], budgetName[r.budget], pair(r, ' − '), r.positions,
      num(r.leftDepth, 4), num(r.rightDepth, 4), signed(r.mean), interval(r),
      split(r.positive, r.zero) + ' / ' + num(r.negative)]))

  lines.push(
    '## Visite per completare lo stesso livello', '',
    'A budget fisso ogni unità è una posizione con la stessa replica per A e B. Nelle righe **FEN uniche** ' +
      'ciascuna posizione conta una volta su tutte le prove. Per ogni metodo si usa la prima occorrenza ' +
      'del livello raggiunto, anche se in budget diversi, verificando che il numero di visite sia riproducibile.', '',
    'Per ogni metodo si riportano le unità incluse ed escluse. Entrambi, solo A, solo B e nessuno ' +
      "ripartiscono tutte le unità. Le visite e i rapporti usano soltanto le unità raggiunte da entrambi. " +
      'Le colonne − / = / + contano le coppie in cui A usa meno, altrettante o più visite di B. ' +
      'Si legge il cumulativo del solo livello richiesto. Σ indica il rapporto delle somme, G la media ' +
      'geometrica dei rapporti individuali A/B. Sotto 1 il metodo A usa meno visite. Il trattino indica ' +
      'che manca una coppia confrontabile.', ''
  )
  for (const group of groups) {
    const costs = data.costs.filter(c => c.group === group)
    if (!costs.length) continue
    lines.push('### ' + groupName[group], '')
    table(['Budget', 'A / B', 'Livello', 'A incl. / escl.', 'B incl. / escl.', 'Entrambi',
      'Solo A / solo B', 'Nessuno', 'Visite A / B', 'Σ', 'G', '− / = / +'],
    costs.map(r => [budgetName[r.budget], pair(r, ' / '), r.depth, split(r.leftIncluded, r.leftExcluded),
      split(r.rightIncluded, r.rightExcluded), num(r.both), split(r.leftOnly, r.rightOnly), num(r.neither),
      split(r.leftNodes, r.rightNodes), num(r.ratio, 4), num(r.geometricRatio, 4),
      split(r.fewer, r.equal) + ' / ' + num(r.more)]))
  }

  lines.push(
    '## Prima mossa e tempi', '',
    'Ogni riga aggrega le singole ricerche, incluse le riserve. La concordanza riguarda la prima mossa ' +
      'pubblicata nei problemi già usati per lo sviluppo. Sono possibili alternative valide. I dati non ' +
      'consentono stime Elo né conclusioni sulla forza generale.', '',
    'Tempi in ms. Quello esterno va da ' + code('go') + ' a ' + code('bestmove') +
      ', quello interno è dichiarato dal motore. Mediana usuale e 95° percentile con rango arrotondato ' +
      'per eccesso. I superamenti contano le ricerche strettamente oltre il 100% e il 110% del tempo ' +
      'nominale. I limiti di nodi non prevedono una soglia di tempo.', ''
  )
  table(['Gruppo', 'Budget', 'Metodo', 'Ricerche', 'Concordi', '%', 'Riserve',
    'Esterno med. / p95', 'Interno med. / p95', 'Est. >100% / >110%', 'Int. >100% / >110%'],
  data.methods.map(r => [groupName[r.group], budgetName[r.budget], r.mode, num(r.searches),
    num(r.matches), num(r.agreement * 100, 2), num(r.fallback), times(r.wallMs), times(r.timeMs),
    over(r.wallMs), over(r.timeMs)]))

  lines.push('### Mosse diverse', '',
    'La prima frazione conta le coppie di ricerche con mosse diverse a parità di posizione e replica. ' +
      'La seconda conta le posizioni con almeno una discordanza.', '')
  table(['Gruppo', 'Budget', 'Metodi', 'Coppie diverse / prove', 'Posizioni diverse / posizioni'],
    data.comparisons.map(r => [groupName[r.group], budgetName[r.budget], pair(r, ' / '),
      split(r.differentMoves, r.trials), split(r.differentPositions, r.positions)]))

  lines.push('## Costo totale', '',
    'Somme dei contatori finali, una volta per ricerca. I nodi includono le visite ripetute e la quiescenza (Q). ' +
      'I riusi TT sono quelli risolutivi. Ogni livello completato vale una decisione, aperta se il punteggio ' +
      'resta in un intervallo. Le domande di Soglia includono anche il lavoro in un livello poi scartato. ' +
      'I sondaggi e le seconde ricerche riguardano PVS.', '')
  table(['Gruppo', 'Budget', 'Metodo', 'Nodi', 'Q', 'Valutazioni', 'Riusi TT',
    'Decisioni / aperte', 'Domande concluse / interrotte', 'Sondaggi / seconde'],
  data.methods.map(r => [groupName[r.group], budgetName[r.budget], r.mode, num(r.nodes), num(r.qnodes),
    num(r.evaluations), num(r.hits), split(r.decisions, r.open), split(r.questions, r.interrupted),
    split(r.probes, r.researches)]))

  lines.push('## Esempi a 50 ms', '',
    'Fino a tre posizioni per segno, ordinate per differenza media di profondità fra Soglia e PVS ' +
      'partendo dagli estremi. A parità prevale il primo ID in ordine ASCII. Ogni cella indica mossa, ' +
      'profondità, nodi totali e tempo esterno. Per il livello più alto osservato a 50 ms si indica ' +
      'anche il costo cumulativo per completarlo, cercandolo in tutti i budget della stessa posizione.', '')
  for (const [heading, cases] of [['Favorevoli a Soglia', data.examples.favorable],
                                  ['Sfavorevoli a Soglia', data.examples.unfavorable]]) {
    lines.push('### ' + heading, '')
    if (!cases.length) lines.push('Nessuna posizione con questo segno.', '')
    for (const p of cases) {
      lines.push('**' + p.id + '** · ' + p.group + ' · Δ medio ' + signed(p.mean) +
        ' · mossa pubblicata ' + code(p.reference), '', code(p.fen), '',
        'Visite per completare d' + p.target + ' · ' +
        modes.map((mode, i) => mode + ' ' + num(p.costs[i])).join(' · '), '')
      table(['Replica', 'Δ', ...modes], p.reps.map(t => [t.rep, t.delta,
        ...t.searches.map(s => code(s.move) + ' · d' + s.depth + ' · ' + num(s.nodes) +
          ' · ' + num(s.wallMs, 3) + ' ms')]))
    }
  }
  return lines.join('\n')
}
