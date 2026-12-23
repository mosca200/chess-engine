import assert from 'node:assert/strict'

const top = 29999, bottom = -29998, unused = 32000
const material = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
const square = s => s.charCodeAt(0) - 97 + 8 * (Number(s[1]) - 1)
const axis = [0, 2, 4, 6, 6, 4, 2, 0]
const center = s => axis[s % 8] + axis[s >> 3]

// L'elenco esterno garantisce la legalità, non l'ordine del generatore C++.
// Ricostruiamo lo spareggio dal quadrato di partenza, direzione e distanza.
export function root({ fen, legal }) {
  const [placement, , , ep, half] = fen.split(' ')
  const cells = placement.toLowerCase().split('/').reverse().join('').replace(/\d/g, n => '.'.repeat(+n))
  assert(cells.length === 64 && legal.length === new Set(legal).size && legal.length >= 2, fen)
  const moves = legal.map(move => {
    const from = square(move), to = square(move.slice(2)), piece = cells[from]
    const dx = to % 8 - from % 8, dy = (to >> 3) - (from >> 3)
    const distance = Math.max(Math.abs(dx), Math.abs(dy))
    let direction
    if (piece === 'p') direction = dx === 0 ? 0 : dx < 0 ? 1 : 2
    else if (piece === 'n') direction = [17, 10, -6, -15, -17, -10, 6, 15].indexOf(to - from)
    else if (piece === 'k' && distance === 2) direction = dx > 0 ? 8 : 9
    else direction = [1, -1, 8, -8, 7, 9, -9, -7].indexOf((to - from) / distance)
    assert(direction >= 0 && piece in material, fen + ' ' + move)
    const capture = cells[to] !== '.' || (piece === 'p' && move.slice(2, 4) === ep)
    let priority = center(to) - center(from)
    if (move[4]) priority += 20000 + material[move[4]]
    if (capture) priority += 1000 + 16 * (material[cells[to]] ?? 100) - material[piece]
    // Radici caricate da FEN, senza storia di ripetizione.
    const lower = +half >= 99 && piece !== 'p' && !capture ? 0 : bottom
    return { move, from, priority, direction, distance, lower }
  })
  moves.sort((a, b) => b.priority - a.priority || a.from - b.from ||
    a.direction - b.direction || a.distance - b.distance)
  return { moves, claim: +half >= 100 }
}

// Solo le righe aggiuntive rispetto al protocollo delle prove cronometrate.
const candidate = /^info string candidate ([34]) (\S+) (-?\d+) (-?\d+) (-?\d+)$/
const question = /^info string question ([34]) (\S+) (-?\d+) (-?\d+) ([012]) (-?\d+) (\d+)$/

// Fotografia della prima scelta basata soltanto sul prefisso già completato.
// La posizione nella lista parte da 1. Soglia chiederebbe B alla soglia tB.
function snapshot(leader, rivals, needed, initial, estimate, target, spent, index) {
  const describe = c => ({ move: c.move, lower: c.lower, upper: c.upper, rank: c.i + 1 })
  const eligible = rivals.map(c => ({ ...describe(c), threshold: needed(c) }))
  const raised = leader.lower > initial
  const reasons = []
  if (rivals.length < 2) reasons.push('unica')
  if (!raised) reasons.push('minimoIniziale')
  if (leader.lower === leader.upper) reasons.push('chiusa')
  return {
    index, spent, estimate, target, A: describe(leader), B: eligible[0], initial, raised,
    tA: leader.lower + 1, tB: needed(rivals[0]), rivalCount: rivals.length, eligible, reasons
  }
}

export function replay(position, trace) {
  const { mode, iterations, lines } = trace
  assert.equal(iterations.length, 4)
  const records = lines.filter(s => /^info string (candidate|question)/.test(s))
  let cursor = 0
  function take(pattern, context) {
    const line = records[cursor++]
    const fields = line?.match(pattern)
    assert(fields, context + ' record inatteso ' + line)
    return fields
  }
  function level(depth, u3) {
    const previous = iterations[depth - 2], result = iterations[depth - 1]
    const active = mode === 'SogliaU3' && depth === 4
    const label = mode + ' d' + depth
    const ordered = position.moves.toSorted((a, b) => Number(b.move === previous.move) - Number(a.move === previous.move))
    assert.equal(ordered[0].move, previous.move, label + ' vincitrice precedente')
    const moves = ordered.map(({ move, lower }, i) => {
      const [, d, m, l, u, saved] = take(candidate, label)
      const priority = active ? u3.get(move) : unused
      assert.deepEqual([+d, m, +l, +u, +saved], [depth, move, lower, top, priority],
        label + ' candidata ' + (i + 1) + ' ordine, intervallo iniziale o U3 errati')
      return { move, lower, upper: top, priority, i }
    })
    const queries = []
    let choice
    let nodes = 1  // Visita della radice del livello.
    for (;;) {
      const leader = moves.reduce((a, b) => b.lower > a.lower ? b : a)
      const needed = c => leader.lower + Number(c.i > leader.i)
      const rivals = moves.filter(c => c !== leader && c.upper >= needed(c))
      if (!rivals.length) {
        const final = x => position.claim ? Math.max(x, 0) : x
        assert.deepEqual([result.depth, result.move, result.lower, result.upper, result.nodes - previous.nodes],
          [depth, leader.move, final(leader.lower), final(leader.upper), nodes], label + ' chiusura o visite errate')
        return { moves, queries, nodes, choice }
      }

      const target = Math.min(previous.lower, Math.max(...moves.map(c => c.upper)))
      const reached = leader.lower >= target
      const firstChoice = reached && !choice && depth === 4 && !active
      if (firstChoice) {
        choice = snapshot(leader, rivals, needed, ordered[leader.i].lower,
          previous.lower, target, nodes, queries.length + 1)
      }
      const confirming = mode === 'SogliaConferma' && firstChoice && !choice.reasons.length
      const rival = reached && !confirming
      // L'ordine di precedenza resta immutato. Un massimo ex aequo va alla prima.
      const chosen = confirming ? leader : rival ? rivals.reduce((a, b) => b.priority > a.priority ? b : a)
        : moves.find(c => c.upper >= target)
      const threshold = confirming ? leader.lower + 1 : rival ? needed(chosen) : target
      const context = label + ' domanda ' + (queries.length + 1) + ' ' + chosen.move +
        ' t=' + threshold + ' [' + chosen.lower + ',' + chosen.upper + ']'
      const [, d, m, t, answer, phase, saved, cost] = take(question, context)
      assert.deepEqual([+d, m, +t, +phase, +saved], [depth, chosen.move, threshold, confirming ? 2 : +rival, chosen.priority],
        context + ' scelta, fase, soglia o U3 errati')
      assert(chosen.lower < threshold && threshold <= chosen.upper, context + ' soglia fuori intervallo')
      const value = Number(answer)
      assert(value >= chosen.lower && value <= chosen.upper, context + ' risposta incompatibile ' + answer)
      if (value >= threshold) chosen.lower = value
      else chosen.upper = value
      assert(Number.isSafeInteger(+cost) && +cost > 0, context + ' visite non valide')
      nodes += +cost
      const q = { move: m, threshold, value, nodes: +cost, rival, u3: u3?.get(m) }
      if (confirming) {
        assert(value >= threshold || chosen.lower === chosen.upper, context + ' conferma negativa senza chiusura')
        q.confirmation = true
      }
      if (rival && active) {
        q.eligible = rivals.length
        q.tied = rivals.filter(c => c.priority === chosen.priority).length
        q.reordered = chosen !== rivals[0]
      }
      queries.push(q)
    }
  }
  const d3 = level(3)
  // La chiave UCI include il pezzo di promozione. Salviamo gli estremi di
  // ogni mossa giocabile, prima del reclamo corrente applicato alla radice.
  const u3 = new Map(d3.moves.map(c => [c.move, c.upper]))
  const d4 = level(4, u3)
  assert.equal(cursor, records.length, mode + ' domande dopo la chiusura')
  return { d3, d4, u3 }
}

function firstDifference(control, variant) {
  const a = control.queries, b = variant.queries
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const { move, threshold, value, nodes, rival, u3 } = b[i]
    if (a[i].move !== move) {
      assert(a[i].rival && rival && a[i].u3 < u3 && b[i].reordered,
        'Prima divergenza non spiegata dalla priorità alla domanda ' + (i + 1))
      return { index: i + 1, Soglia: a[i], SogliaU3: b[i] }
    }
    assert.deepEqual(a[i], { move, threshold, value, nodes, rival, u3 },
      'Prefisso d4 non riproducibile alla domanda ' + (i + 1))
  }
  assert.equal(a.length, b.length, 'Chiusure diverse dopo un prefisso identico')
  return null
}

function compare(item, control, variant) {
  const position = root(item)
  const a = replay(position, control), b = replay(position, variant)
  for (let i = 0; i < 3; i++) {
    const { depth, move, lower, upper, nodes } = control.iterations[i]
    const v = variant.iterations[i]
    assert.deepEqual([v.depth, v.move, v.lower, v.upper, v.nodes], [depth, move, lower, upper, nodes])
  }
  assert.deepEqual(a.d3, b.d3, 'Tracce diverse a d3')
  assert.equal(control.iterations[3].move, variant.iterations[3].move, 'Scelte diverse a d4')
  for (const [i, x] of a.d4.moves.entries()) {
    const y = b.d4.moves[i]
    assert(x.move === y.move && x.lower <= y.upper && y.lower <= x.upper,
      'Intervalli d4 incompatibili per ' + x.move)
  }
  const first = firstDifference(a.d4, b.d4)
  const rivals = b.d4.queries.filter(q => q.rival)
  const choices = rivals.filter(q => q.eligible >= 2)
  const atMax = q => q.u3 === top
  const counts = {
    candidates: b.u3.size, maxCandidates: [...b.u3.values()].filter(x => x === top).length,
    questionsD3: b.d3.queries.length, questionsControl: a.d4.queries.length,
    questionsVariant: b.d4.queries.length, maxQueries: b.d4.queries.filter(atMax).length,
    rivals: rivals.length, single: rivals.length - choices.length, choices: choices.length,
    tiedTop: choices.filter(q => q.tied > 1).length,
    allEqual: choices.filter(q => q.tied === q.eligible).length,
    maxRivals: rivals.filter(atMax).length, maxChoices: choices.filter(atMax).length,
    maxSingle: rivals.filter(q => q.eligible === 1 && atMax(q)).length,
    reordered: choices.filter(q => q.reordered).length
  }
  assert.equal(Boolean(first), counts.reordered > 0)
  return { id: item.id, group: item.group, fen: item.fen, move: variant.iterations[3].move,
    Soglia: a.d4.nodes, SogliaU3: b.d4.nodes, delta: b.d4.nodes - a.d4.nodes,
    first, firstRivalChanged: rivals[0]?.reordered ?? false, counts }
}

export function diagnose(cases, traces, stats) {
  const index = new Map(cases.map(p => [p.id, {}]))
  assert(index.size && index.size === cases.length && traces.length === 2 * cases.length)
  for (const row of traces) {
    const pair = index.get(row.id)
    assert(pair && ['Soglia', 'SogliaU3'].includes(row.mode) && !pair[row.mode],
      'Traccia inattesa o duplicata ' + row.id + ' ' + row.mode)
    pair[row.mode] = row
  }
  const byFen = cases.map(p => {
    const { Soglia, SogliaU3 } = index.get(p.id)
    try { return compare(p, Soglia, SogliaU3) }
    catch (error) { throw new Error(p.id + ' ' + p.fen + ' — ' + error.message, { cause: error }) }
  })
  const totals = {}, positionsWith = {}
  for (const key of Object.keys(byFen[0].counts)) {
    totals[key] = byFen.reduce((s, p) => s + p.counts[key], 0)
    positionsWith[key] = byFen.filter(p => p.counts[key] > 0).length
  }
  const data = { positions: byFen.length, changed: byFen.filter(p => p.first).length,
    changedFirstRival: byFen.filter(p => p.firstRivalChanged).length,
    totals, positionsWith, savings: stats.savings, increases: stats.increases, byFen }
  return { data, markdown: render(data) }
}

const fmt = new Intl.NumberFormat('it-IT', { useGrouping: 'always' }).format
function render(data) {
  const lines = [
    '## Ordine delle domande a d4', '',
    'La sequenza cambia in **' + data.changed + ' FEN su ' + data.positions +
      '**. La prima rivale cambia in ' + data.changedFirstRival + ' FEN. Le tracce derivano da prove separate dal cronometraggio.', '',
    'I conteggi riguardano SogliaU3. C’è scelta quando almeno due rivali possono ancora prevalere. ' +
      'Se più rivali condividono il valore più alto di U3, prevale la prima secondo l’ordine stabile. ' +
      'La riga con tutte le priorità uguali è un sottoinsieme di queste parità. ' +
      'Il valore 29.999 è il massimo iniziale. La stessa mossa può ricevere più domande.', '',
    '| Caso | Occorrenze | FEN interessate |', '|---|---:|---:|'
  ]
  for (const [key, description] of Object.entries({
    candidates: 'Candidate alla radice', maxCandidates: 'Candidate con U3 = 29.999',
    questionsVariant: 'Domande a d4, incluse quelle per raggiungere la stima',
    maxQueries: 'Domande a mosse con U3 = 29.999', rivals: 'Domande a rivali',
    single: 'Una sola rivale ammissibile', choices: 'Scelta tra almeno due rivali',
    tiedTop: 'Più rivali a pari priorità massima', allEqual: 'Tutte le rivali a pari priorità, con scelta',
    maxRivals: 'Rivale interrogata con U3 = 29.999', maxChoices: 'U3 = 29.999 con scelta',
    maxSingle: 'U3 = 29.999 senza scelta', reordered: 'Rivale diversa dalla prima ammissibile nello stesso stato'
  })) lines.push('| ' + description + ' | ' + fmt(data.totals[key]) + ' | ' + data.positionsWith[key] + ' |')
  lines.push('', 'La ricostruzione verifica l’ordine, le soglie, gli intervalli e le visite delle domande ' +
    'a d3 e d4. Per ogni candidata controlla che gli intervalli finali dei due metodi si sovrappongano. ' +
    'La verifica esaustiva delle risposte resta limitata ai casi piccoli della suite.', '',
    '### Maggiori differenze di visite', '',
    'La domanda è numerata da 1 all’inizio di d4, inclusa la ricerca della prima mossa che raggiunge ' +
      'la stima. Per ogni metodo sono indicati mossa, U3, soglia e visite alla prima divergenza. ' +
      'Per Soglia si mostra U3 ricostruito, che il controllo non usa. Il saldo copre l’intero quarto livello.', '',
    '| ID | Domanda | Soglia · mossa / U3 / soglia / visite | SogliaU3 · mossa / U3 / soglia / visite | d4 Soglia | d4 SogliaU3 | Δ visite |',
    '|---|---:|---|---|---:|---:|---:|')
  const show = q => [q.move, q.u3, q.threshold, fmt(q.nodes)].join(' / ')
  const examples = [...data.savings, ...data.increases].map(id => data.byFen.find(p => p.id === id))
  for (const p of examples) {
    assert(p?.first && (data.savings.includes(p.id) ? p.delta < 0 : p.delta > 0), 'Estremi incoerenti')
    lines.push('| ' + [p.id, p.first.index, show(p.first.Soglia), show(p.first.SogliaU3),
      fmt(p.Soglia), fmt(p.SogliaU3), (p.delta > 0 ? '+' : '') + fmt(p.delta)].join(' | ') + ' |')
  }
  lines.push('', 'Il costo della prima domanda diversa spiega solo una parte del confronto. ' +
    'Le risposte successive possono cambiare le soglie e le rivali ancora ammissibili.', '')
  for (const p of examples) lines.push('- **' + p.id + '** · `' + p.fen + '`')
  return lines.join('\n') + '\n'
}
