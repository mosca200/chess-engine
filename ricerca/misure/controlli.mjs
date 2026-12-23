// Protocollo di Ricerca, compatibile con i registri di T02-01C.
const depthLine = /^info depth (\d+)(?: score (cp|mate) (-?\d+)(?: (lowerbound|upperbound))?)? nodes (\d+) time (\d+) pv (\S+)$/
const intervalLine = /^info string interval depth (\d+) lower (-?\d+) upper (-?\d+)$/
const totalLine = /^info string total nodes (\d+) qnodes (\d+) time (\d+) tthits (\d+) ttbytes (\d+) peakbytes (\d+) mode (AlphaBeta|PVS|Soglia|SogliaU3) probes (\d+) researches (\d+) evaluations (\d+) decisions (\d+) open (\d+) questions (\d+) interrupted ([01])$/
const label = r => `${r.id} ${r.mode} ${r.budget} replica=${r.rep} ordine=${r.slot}`

function score(unit, value, check) {
  if (!unit) return undefined
  const n = Number(value)
  if (unit === 'cp') {
    check(Math.abs(n) <= 28000, 'Centipedoni fuori scala')
    return n
  }
  // Matto dato alla semimossa 2N-1, subito alla semimossa 2|N|.
  check(n !== 0 && Math.abs(n) <= 128, 'Distanza di matto fuori scala')
  return n > 0 ? 30000 - (2 * n - 1) : -30000 + 2 * Math.abs(n)
}

export function parse(trial, position) {
  const { mode, budget, wallMs, lines } = trial
  const { legal, terminal } = position
  const threshold = mode === 'Soglia' || mode === 'SogliaU3'
  function check(ok, message) {
    if (!ok) throw new Error(`${label(trial)} FEN=${position.fen} — ${message}`)
  }
  check(trial.id === position.id && /^(n1024|n4096|t50|t200|d4)$/.test(budget), 'Prova inattesa')
  check(Number.isFinite(wallMs) && wallMs >= 0, 'Tempo esterno non valido')
  check(Array.isArray(lines) && lines.every(s => typeof s === 'string'), 'Dialogo mancante')
  const replies = lines.filter(s => s.startsWith('bestmove '))
  const move = lines.at(-1)?.match(/^bestmove (\S+)$/)?.[1]
  check(replies.length === 1 && move, 'Atteso un solo bestmove in chiusura')
  check(legal.length ? legal.includes(move) : terminal && move === '0000', 'Bestmove illegale ' + move)

  const iterations = []
  let i = 0
  function take(pattern) {
    const line = lines[i++]
    const match = line?.match(pattern)
    check(match, `Riga ${i} inattesa: ${line}`)
    return match
  }
  while (lines[i]?.startsWith('info depth ') || lines[i]?.startsWith('info string interval ')) {
    const depth = iterations.length + 1
    const range = threshold && take(intervalLine)
    const [line, d, unit, value, bound, count, ms, pv] = take(depthLine)
    const nodes = +count, timeMs = +ms
    const prior = iterations.at(-1)
    check(+d === depth && depth <= 128 && legal.includes(pv), 'Profondità o PV errata: ' + line)
    check(nodes > (prior?.nodes ?? 0) && timeMs >= (prior?.timeMs ?? 0), 'Cumulativi errati: ' + line)
    const exactOrBound = score(unit, value, check)
    let lower = exactOrBound, upper = exactOrBound
    if (threshold) {
      lower = +range[2]
      upper = +range[3]
      check(+range[1] === depth && lower >= -29998 && lower <= upper && upper <= 29999, range[0])
    }
    if (lower === upper) {
      check(!bound && unit && exactOrBound === lower, 'Atteso punteggio esatto: ' + line)
    } else if (lower === -29998 && upper === 29999) {
      check(!unit, 'Punteggio senza informazione: ' + line)
    } else {
      const useUpper = lower <= -29744 && upper < 29999
      check(bound === (useUpper ? 'upperbound' : 'lowerbound') &&
        exactOrBound === (useUpper ? upper : lower), `Limite incompatibile con [${lower},${upper}]: ${line}`)
    }
    iterations.push({ depth, move: pv, lower, upper, nodes, timeMs })
  }

  const depth = iterations.length
  const last = iterations.at(-1)
  // A profondità zero resta la riserva legale già verificata.
  check(!last || last.move === move, 'Bestmove diverso dall’ultima decisione')
  const phase = lines[i]?.match(/^info string pvs interrupted (probe|research)$/)?.[1]
  if (phase) i++
  if (terminal) {
    const [, reason] = take(/^info string terminal (checkmate|stalemate|dead position|fivefold repetition|75 moves)$/)
    check(!depth && /^(checkmate|stalemate)$/.test(reason) === !legal.length, 'Terminale incoerente')
  } else if (lines[i]?.startsWith('info string draw claim available ')) {
    const [, declared] = take(/^info string draw claim available (?:now|with (\S+))$/)
    check(!declared || declared === move, 'Reclamo su una mossa diversa')
  }

  // Qualsiasi altra diagnostica, errore o riepilogo duplicato invalida la prova.
  const total = take(totalLine)
  check(i === lines.length - 1 && total[7] === mode, 'Righe extra o modalità diversa')
  const [nodes, qnodes, timeMs, hits, ttBytes, peakBytes] = total.slice(1, 7).map(Number)
  const [probes, researches, evaluations, decisions, open, questions, interrupted] = total.slice(8).map(Number)
  check([nodes, timeMs, peakBytes].every(Number.isSafeInteger) && ttBytes === 120 * 2 ** 20, total[0])
  check(!last || (last.nodes <= nodes && last.timeMs <= timeMs), 'Iterazione oltre i totali')
  check(decisions === depth && open === iterations.filter(r => r.lower < r.upper).length, 'Decisioni incoerenti')
  check(qnodes + depth <= nodes && hits + evaluations <= nodes, 'Visite incoerenti')
  check(probes + researches <= nodes && researches <= probes && (mode === 'PVS' || !probes), 'Contatori PVS')
  if (phase) check(phase === 'probe' ? probes : researches, 'Fase PVS senza visite')
  check(questions + interrupted <= nodes && (threshold || !questions && !interrupted), 'Contatori Soglia')
  if (terminal || legal.length === 1) check(!questions && !interrupted, 'Domande superflue')
  if (terminal) check(nodes === 1 && !(evaluations || hits || qnodes || probes), 'Visite in posizione terminale')
  if (budget === 'd4') check(depth === 4 && nodes === last.nodes && !interrupted && !phase, 'd4 incompleta')
  if (budget.startsWith('n')) {
    const limit = Number(budget.slice(1))
    check(nodes <= limit && (nodes === limit || terminal || depth === 128), `Attese ${limit} visite, osservate ${nodes}`)
  }
  return { ...trial, timeMs, move, depth, iterations, nodes, qnodes, evaluations, hits,
    questions, interrupted, open, probes, researches, decisions }
}

// Per ogni id e metodo basta conservare la ricerca più profonda già verificata.
// Ogni nuova osservazione deve concordare su tutto il prefisso comune.
export function comparator() {
  const seen = new Map()
  return function check(row) {
    if (!seen.has(row.id)) seen.set(row.id, new Map())
    const modes = seen.get(row.id)
    for (const previous of modes.values()) {
      for (let i = 0; i < Math.min(row.depth, previous.depth); i++) {
        const a = row.iterations[i], b = previous.iterations[i]
        // Fino a d3 anche la variante deve riprodurre esattamente il controllo.
        const samePrefix = i < 3 && row.mode.startsWith('Soglia') && previous.mode.startsWith('Soglia')
        const agree = row.mode === previous.mode || samePrefix
          ? a.nodes === b.nodes && a.lower === b.lower && a.upper === b.upper
          : a.lower <= b.upper && b.lower <= a.upper
        if (agree && a.move === b.move) continue
        const describe = it => `${it.move} [${it.lower},${it.upper}] nodi=${it.nodes}`
        const error = new Error(`Discordanza d=${i + 1}, ${label(row)} ${describe(a)} contro ${label(previous)} ${describe(b)}`)
        error.previous = previous
        throw error
      }
    }
    if (!modes.has(row.mode) || modes.get(row.mode).depth < row.depth) modes.set(row.mode, row)
  }
}
