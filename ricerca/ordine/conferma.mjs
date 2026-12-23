import assert from 'node:assert/strict'
import { replay, root } from './diagnosi.mjs'

const cost = queries => queries.reduce((total, q) => total + q.nodes, 0)
const level = ({ depth, move, lower, upper, nodes }) => ({ depth, move, lower, upper, nodes })
const detail = q => q && ({ move: q.move, threshold: q.threshold, value: q.value, nodes: q.nodes })
const counters = r => [r.nodes, r.questions, r.interrupted, r.evaluations, r.qnodes, r.hits, r.open]
const reasons = {
  nessuna: 'Chiusura prima di interrogare una rivale',
  unica: 'Una sola rivale ammissibile',
  minimoIniziale: 'Minimo di A mai alzato da una risposta',
  chiusa: 'Intervallo di A già chiuso'
}

// Attribuzione descrittiva per mossa alla radice. Una mossa può comparire
// più volte o non essere più interrogata nel secondo ramo.
function largestDifference(x, y, start) {
  const index = new Map()
  for (const [mode, questions] of [['control', x], ['variant', y]]) {
    for (let i = start; i < questions.length; i++) {
      const q = questions[i]
      if (!index.has(q.move)) index.set(q.move, { move: q.move, control: [], variant: [] })
      index.get(q.move)[mode].push({ index: i + 1, ...detail(q) })
    }
  }
  let largest
  for (const group of index.values()) {
    const saved = cost(group.control) - cost(group.variant)
    if (!largest || Math.abs(saved) > Math.abs(largest.saved)) largest = { ...group, saved }
  }
  return largest
}

function pair(p, control, variant) {
  const pos = root(p)
  const a = replay(pos, control)
  const b = replay(pos, variant)
  assert.deepEqual(control.iterations.slice(0, 3).map(level), variant.iterations.slice(0, 3).map(level))
  assert.deepEqual(a.d3, b.d3, 'Tracce d3 diverse')
  assert.equal(control.move, variant.move, 'Mosse d4 diverse')
  assert.deepEqual(a.d4.choice, b.d4.choice, 'Stato diverso al punto di scelta')
  const x = a.d4.queries, y = b.d4.queries
  const prefix = x.findIndex(q => q.rival)
  const n = prefix < 0 ? x.length : prefix
  const spent = 1 + cost(x.slice(0, n))
  const tail = cost(x.slice(n))
  assert.equal(spent + tail, a.d4.nodes)
  assert.deepEqual(x.slice(0, n), y.slice(0, n), 'Domande, soglie, risposte o visite diverse prima della scelta')
  const choice = a.d4.choice
  if (choice) {
    assert.equal(choice.index, n + 1)
    assert.equal(choice.spent, spent)
    assert.equal(x[n].move, choice.B.move)
    assert.equal(x[n].threshold, choice.tB)
  } else assert.equal(prefix, -1)

  const before = { id: p.id, group: p.group, fen: p.fen, spent, prefixQuestions: n,
    ...(choice ?? { reasons: ['nessuna'] }) }
  const after = { id: p.id, move: control.move, control: a.d4.nodes, variant: b.d4.nodes,
    tail, saved: a.d4.nodes - b.d4.nodes }
  const confirmations = y.filter(q => q.confirmation)
  if (before.reasons.length) {
    assert.equal(confirmations.length, 0)
    assert.deepEqual(a.d4, b.d4, 'Tracce d4 diverse senza intervento')
    assert.deepEqual(control.iterations.map(level), variant.iterations.map(level))
    assert.deepEqual(counters(control), counters(variant))
    after.outcome = 'assente'
  } else {
    assert.equal(confirmations.length, 1)
    const q = y[n]
    assert(q.confirmation && q.move === choice.A.move && q.threshold === choice.tA)
    const gain = Math.max(0, q.value - choice.A.lower)
    assert(gain > 0 || q.value === choice.A.lower)
    const removed = choice.eligible.filter(c => c.upper < c.threshold + gain).map(c => c.move)
    const next = choice.eligible.find(c => !removed.includes(c.move))
    if (next) {
      assert(y[n + 1]?.rival && y[n + 1].move === next.move && y[n + 1].threshold === next.threshold + gain,
        'Prima rivale dopo la conferma errata')
    } else assert.equal(y.length, n + 1, 'Domande dopo l’esclusione di tutte le rivali')
    const C = tail, Q = q.nodes, V = cost(y.slice(n + 1))
    assert.equal(spent + Q + V, b.d4.nodes)
    assert.equal(C - Q - V, after.saved, 'Saldo C − Q − V errato')
    Object.assign(after, {
      outcome: gain ? 'riuscita' : 'fallita', gain, removed, removedCount: removed.length,
      C, Q, V, firstControl: detail(x[n]), confirmation: detail(q), firstAfter: detail(y[n + 1]) ?? null,
      controlQuestions: x.length - n, variantQuestions: y.length - n,
      largestDifference: largestDifference(x, y, n)
    })
  }
  for (const [i, c] of a.d4.moves.entries()) {
    const d = b.d4.moves[i]
    assert(c.move === d.move && c.lower <= d.upper && d.lower <= c.upper,
      'Intervalli d4 incompatibili per ' + c.move)
  }
  return { before, after }
}

function balance(items) {
  const sum = name => items.reduce((total, p) => total + (p[name] ?? 0), 0)
  const fewer = items.filter(p => p.saved > 0)
  const more = items.filter(p => p.saved < 0)
  const saved = sum('saved')
  const C = sum('C'), Q = sum('Q'), V = sum('V')
  assert.equal(C - Q - V, saved)
  return {
    count: items.length, C, Q, V, saved, fewer: fewer.length, equal: items.length - fewer.length - more.length,
    more: more.length, savedNodes: fewer.reduce((s, p) => s + p.saved, 0),
    addedNodes: more.reduce((s, p) => s - p.saved, 0),
    gain: sum('gain'), removed: sum('removedCount'), removedPositions: items.filter(p => p.removedCount > 0).length,
    removedB: items.filter(p => p.removed?.includes(p.firstControl.move)).length
  }
}

// Tutti i controlli di traccia precedono il calcolo dei costi aggregati.
export function diagnoseConfirmation(cases, traces) {
  const pairs = new Map(cases.map(p => [p.id, {}]))
  assert(pairs.size === cases.length && traces.length === 2 * cases.length)
  for (const r of traces) {
    const item = pairs.get(r.id)
    assert(item && ['Soglia', 'SogliaConferma'].includes(r.mode) && !item[r.mode])
    item[r.mode] = r
  }
  const before = [], after = []
  for (const p of cases) {
    const { Soglia, SogliaConferma } = pairs.get(p.id)
    try {
      const row = pair(p, Soglia, SogliaConferma)
      before.push(row.before)
      after.push(row.after)
    } catch (error) {
      throw new Error(p.id + ' ' + p.fen + ' — ' + error.message, { cause: error })
    }
  }
  const total = after.reduce((s, p) => s + p.control, 0)
  const spent = before.reduce((s, p) => s + p.spent, 0)
  const tail = after.reduce((s, p) => s + p.tail, 0)
  assert.equal(spent + tail, total)
  const why = Object.fromEntries(Object.keys(reasons).map(key =>
    [key, before.filter(p => p.reasons.includes(key)).length]))
  const confirmed = after.filter(p => p.outcome !== 'assente')
  const data = {
    total, spent, tail, spentPct: 100 * spent / total, tailPct: 100 * tail / total,
    prefixQuestions: before.reduce((s, p) => s + p.prefixQuestions, 0),
    noIntervention: after.length - confirmed.length, why,
    multipleReasons: before.filter(p => p.reasons.length > 1).length,
    confirmed: balance(confirmed), success: balance(confirmed.filter(p => p.outcome === 'riuscita')),
    untouchedUpper: before.filter(p => !p.reasons.length && p.eligible.every(c => c.upper === 29999)).length,
    failure: balance(confirmed.filter(p => p.outcome === 'fallita'))
  }
  assert.equal(data.confirmed.count + data.noIntervention, cases.length)
  assert.equal(data.success.count + data.failure.count, data.confirmed.count)
  return { data, before, after }
}

const number = new Intl.NumberFormat('it-IT', { useGrouping: 'always' }).format
const percent = n => n.toFixed(4).replace('.', ',') + '%'
const signed = n => (n > 0 ? '+' : '') + number(n)
const show = q => q ? '`' + q.move + '` a ' + q.threshold + ' → ' + q.value +
  ' (' + number(q.nodes) + ' visite)' : 'livello chiuso'

function example(id, title, { before, after }) {
  const b = before.find(p => p.id === id), a = after.find(p => p.id === id)
  const impact = a.largestDifference
  const lines = [
    '### ' + title + ' · ' + id, '',
    '`' + b.fen + '`', '',
    'La scelta avviene alla domanda ' + b.index + ' di d4, dopo ' + number(b.spent) + ' visite. La favorita A è `' + b.A.move +
      '` [' + b.A.lower + ', ' + b.A.upper + '] al posto ' + b.A.rank + '. B è `' + b.B.move +
      '` [' + b.B.lower + ', ' + b.B.upper + '] al posto ' + b.B.rank + ' nello stesso ordine iniziale. ' +
      'Le rivali ammissibili sono ' + b.rivalCount + '.', '',
    '- Soglia interroga ' + show(a.firstControl) + '.',
    '- SogliaConferma interroga ' + show(a.confirmation) + '. ' +
      (a.gain ? 'Il minimo di A sale di ' + a.gain + '.' : 'Il minimo di A resta invariato.') +
      (a.removedCount ? ' Rivali escluse subito ' + a.removedCount + '.' : ' Tutte le rivali restano in gara.'),
    a.firstAfter ? '- Dopo la conferma la variante interroga ' + show(a.firstAfter) + '.' :
      '- La conferma chiude il livello.', ''
  ]
  const describe = list => list.length ? list.map(q => 'n. ' + q.index + ' ' + show(q)).join(', ') : 'nessuna domanda'
  lines.push('Dopo il prefisso comune, la mossa con il maggiore scarto assoluto di visite è `' + impact.move +
    '`. Su questa mossa il saldo è di ' + signed(impact.saved) + ' visite.', '',
    '- Soglia · ' + describe(impact.control) + '.',
    '- SogliaConferma · ' + describe(impact.variant) + '.', '',
    'La mossa finale è `' + a.move + '` in entrambi i casi. Il quarto livello costa ' + number(a.control) +
      ' visite al controllo e ' + number(a.variant) + ' alla variante. Il risparmio netto è **' +
      number(a.C) + ' − ' + number(a.Q) + ' − ' + number(a.V) + ' = ' + signed(a.saved) + '** visite.', '')
  return lines
}

export function renderConfirmation(result, stats) {
  const d = result.data, c = d.confirmed, p = stats.primary
  const wall = stats.comparisons[0].wallMs
  assert.equal(d.total, p.rightNodes)
  assert.equal(c.saved + p.delta, 0)
  assert.deepEqual([c.fewer, c.equal + d.noIntervention, c.more], [p.fewer, p.equal, p.more])
  const extend = p.ci95[1] < 0 && wall.total <= 0
  const rows = [
    '## Prima della scelta e fino alla chiusura', '',
    'Delle ' + number(d.total) + ' visite di Soglia a d4, **' + number(d.spent) + ' (' + percent(d.spentPct) +
      ')** coprono le radici e le ' + number(d.prefixQuestions) + ' domande prima della prima rivale. ' +
      'Le altre **' + number(d.tail) + ' (' + percent(d.tailPct) + ')** vanno dalla prima rivale inclusa ' +
      'alla chiusura. Se manca la prima rivale tutto il livello appartiene alla prima parte.', '',
    'La variante interviene in **' + c.count + ' FEN**. Su tutte le posizioni il prefisso coincide per mossa, ' +
      'soglia, risposta e visite. Nei ' + d.noIntervention + ' casi senza conferma coincidono anche tutte le ' +
    'domande successive, gli intervalli e i contatori. Le condizioni mancanti sono conteggiate separatamente. ' +
    (d.multipleReasons ? 'Più condizioni mancano in ' + d.multipleReasons + ' FEN.' :
      'In questo campione i motivi non si sovrappongono.'), '',
    '| Motivo della mancata attivazione | FEN |', '|---|---:|',
    ...Object.entries(reasons).map(([key, text]) => '| ' + text + ' | ' + d.why[key] + ' |'), '',
    '## Costo della conferma', '',
    'C comprende il lavoro residuo di Soglia, inclusa la prima domanda a B. Q misura la sola conferma. ' +
      'V comprende tutto il resto della ricerca della variante a d4. In ogni coppia con intervento si verifica ' +
      '**C − Q − V = visite di Soglia − visite della variante**. Qui un saldo positivo indica un risparmio. ' +
      'Una conferma è riuscita se alza L, anche se la posizione alla fine costa di più.', '',
    '| Esito | FEN | C | Q | V | Risparmio netto | Meno / uguali / più visite | Somma aumenti L | Rivali escluse subito |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|'
  ]
  for (const [label, r] of [['Riuscita', d.success], ['Fallita', d.failure], ['Totale', c]]) {
    rows.push('| ' + [label, r.count, number(r.C), number(r.Q), number(r.V), signed(r.saved),
      [r.fewer, r.equal, r.more].join(' / '), number(r.gain), r.removed].join(' | ') + ' |')
  }
  rows.push('', 'Prima di addebitare la conferma il saldo C − V è ' + signed(c.C - c.V) +
    ' visite. Le conferme costano ' + number(c.Q) + ' visite, incluse ' + number(d.failure.Q) +
    ' per i tentativi falliti. Il minimo sale in ' + d.success.count + ' FEN, ma solo in ' + d.success.fewer +
    ' di queste diminuisce il costo del quarto livello.', '',
    'In ' + d.untouchedUpper + ' interventi su ' + c.count + ' tutte le rivali ammissibili hanno ancora U = 29.999 ' +
    'al punto di scelta. ' + (c.removedPositions ? 'Una o più rivali escono immediatamente in ' + c.removedPositions +
      ' FEN, inclusa B in ' + c.removedB + ' casi.' : 'Nessuna rivale esce immediatamente.') +
    ' La conferma può cambiare il costo delle domande successive ' +
    'anche quando tutte le rivali restano in gara. I confronti includono gli effetti ordinari della TT.', '',
    'I [dati prima della scelta](prima.jsonl) sono separati dagli [esiti successivi](dopo.jsonl). ' +
    'Il [prospetto appaiato](coppie.csv) include anche le posizioni senza conferma. ' +
    'Negli esempi ogni domanda riporta mossa, soglia, risposta e visite. L’indice parte da 1 a d4 e ' +
    'il confronto per mossa somma tutte le sue domande dopo il prefisso comune.', '')
  if (stats.savings.length) rows.push(...example(stats.savings[0], 'Massimo risparmio', result))
  if (stats.increases.length) rows.push(...example(stats.increases[0], 'Massimo aggravio', result))
  rows.push('## Criterio del direttore', '',
    '**' + (extend ? 'Raccomando di estendere la prova.' : 'Non raccomando di estendere la prova.') +
    '** Le verifiche sono superate, l’estremo superiore dell’intervallo primario è ' + percent(p.ci95[1]) +
    ' e la variazione del tempo esterno totale rispetto a Soglia è ' + percent(wall.percent) +
    '. La modalità resta disattivata in attesa del riesame.')
  return rows.join('\n')
}
