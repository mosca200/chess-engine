import assert from 'node:assert/strict'
import { compare } from './risposta.mjs'
import { assertOrdinary, legalAnswer, position, settings, startBoard } from './partite.mjs'

export const clockPlan = {
  engines: ['old', 'new'], modes: ['PVS', 'SogliaConferma'],
  roots: [
    { moves: [], clock: 'go wtime 1200 btime 6000 winc 30 binc 0' },
    { moves: ['e2e4'], clock: 'go wtime 6000 btime 1200 winc 0 binc 30' }
  ],
  movetimeMs: [1, 50], clockBudgetMs: 60, stopAfterMs: 30, depth: 2, timeoutMs: 2000
}

const ms = ns => ns / 1e6
const withoutTime = ({ ms, ...level }) => level

function* schedule(config) {
  const { engines, roots, modes, depth, stopAfterMs, timeoutMs, movetimeMs, clockBudgetMs } = config
  assert(engines.length && modes.length && roots.length)
  for (const list of [engines, modes, roots.map(r => position(r.moves)), movetimeMs])
    assert.equal(new Set(list).size, list.length)
  assert([depth, stopAfterMs, timeoutMs, ...movetimeMs, clockBudgetMs].every(n => Number.isSafeInteger(n) && n > 0))
  for (const engine of engines) for (const mode of modes) for (const { moves, clock } of roots) {
    const fixed = 'go depth ' + depth
    const requests = [
      { go: fixed, position: position(moves), options: settings(mode) },
      ...movetimeMs.map(n => ({ go: 'go movetime ' + n, budgetMs: n })),
      { go: clock, budgetMs: clockBudgetMs },
      { go: 'go infinite', readyDuring: true, stopAfterMs },
      { go: fixed }
    ]
    for (const { budgetMs = null, ...request } of requests) yield {
      engine, mode, moves, budgetMs, request: { ...request, timeoutMs }
    }
  }
}

export async function clocks(sessions, config = clockPlan) {
  const raw = []
  for (const item of schedule(config)) {
    try {
      const response = await sessions[item.engine].search(item.request)
      raw.push({ ...item, response })
      assertOrdinary(response)
    } catch (error) {
      error.clocks = { raw, pending: item }
      throw error
    }
  }
  return raw
}

export function verifyClocks(raw, config = clockPlan) {
  const byEngine = Object.fromEntries(config.engines.map(e => [e, {
    searches: 0, timed: 0, overBudget: 0, over10pct: 0, maxOverMs: 0, maxStopMs: 0,
    maxReadyMs: 0, recoveries: 0, details: []
  }]))
  const expected = [...schedule(config)]
  assert.equal(raw.length, expected.length)
  let prefix
  for (const [i, item] of expected.entries()) {
    const { response, ...plan } = raw[i]
    assert.deepEqual(plan, item)
    const { engine, mode, moves, budgetMs, request } = plan
    const board = startBoard(moves)
    const result = legalAnswer(board, response, mode)
    const { ns, readyNs, stopNs } = response
    const group = byEngine[engine]
    const entry = { mode, turn: board.turn(), go: request.go, ms: ms(ns),
      budgetMs, overMs: 0, move: result.move, depth: result.decisions }
    group.details.push(entry)
    group.searches++
    if (request.position) {
      assert.equal(result.decisions, config.depth)
      prefix = { result, lines: response.lines }
      continue
    }
    // A tempo variabile confrontiamo solo il prefisso completato. Non è
    // richiesta la stessa scelta finale se la profondità raggiunta cambia.
    const count = Math.min(config.depth, result.decisions)
    assert.deepEqual(result.levels.slice(0, count).map(withoutTime), prefix.result.levels.slice(0, count).map(withoutTime))
    if (budgetMs !== null) {
      group.timed++
      entry.overMs = ms(Math.max(0, ns - budgetMs * 1e6))
      if (ns > budgetMs * 1e6) group.overBudget++
      if (ns > budgetMs * 1.1e6) group.over10pct++
      group.maxOverMs = Math.max(group.maxOverMs, entry.overMs)
    } else if (request.readyDuring) {
      assert(Number.isSafeInteger(readyNs) && Number.isSafeInteger(stopNs) &&
        readyNs > 0 && readyNs < stopNs && stopNs < ns, 'isready o stop fuori ricerca')
      entry.stopMs = ms(ns - stopNs)
      entry.readyMs = ms(readyNs)
      group.maxStopMs = Math.max(group.maxStopMs, entry.stopMs)
      group.maxReadyMs = Math.max(group.maxReadyMs, entry.readyMs)
    } else {
      compare(prefix.lines, response.lines, plan)
      group.recoveries++
    }
  }
  return { searches: raw.length, errors: 0, timeouts: 0, byEngine }
}

// Processo dedicato. Alla scadenza esterna mandiamo stop. Se il motore
// resta muto, il timeout rigido della sessione lo termina due secondi dopo.
export async function mate(session, timeoutMs = 250) {
  const request = { position: 'position startpos', go: 'go mate 1',
    stopAfterMs: timeoutMs, timeoutMs: timeoutMs + 2000 }
  const response = await session.search(request)
  assertOrdinary(response)
  const recovery = await session.search({ go: 'go depth 2', timeoutMs: 2000 })
  assertOrdinary(recovery)
  return { request, response, recovery }
}

export function verifyMate({ request, response, recovery }, fixed = false) {
  const { stopAfterMs: timeoutMs } = request
  assert(Number.isSafeInteger(timeoutMs) && timeoutMs > 0)
  assert.deepEqual(request, { position: 'position startpos', go: 'go mate 1',
    stopAfterMs: timeoutMs, timeoutMs: timeoutMs + 2000 })
  const { lines, ns, stopNs } = response
  const forcedStop = stopNs !== null
  assert(Number.isSafeInteger(ns) && ns > 0)
  const rejected = lines.at(-1) === 'bestmove 0000'
  const board = startBoard()
  let depth = 0
  if (fixed) {
    assert(rejected && !forcedStop && lines.length === 2, 'go mate 1 non rifiutato immediatamente')
    assert.equal(lines[0], 'info string errore parametro go non supportato mate', 'Diagnostica go mate inattesa')
  } else {
    assert(!rejected && Number.isSafeInteger(stopNs) && stopNs > 0 && stopNs < ns, 'Comportamento storico inatteso')
    depth = legalAnswer(board, response, 'AlphaBeta').decisions
  }
  // Da startpos a d2 AlphaBeta pubblica due punteggi esatti in cp,
  // il totale e bestmove. Nessun reclamo, terminale o stop è previsto.
  assert(recovery.stopNs == null && recovery.lines.length === 4 &&
    recovery.lines.slice(0, 2).every(line => line.includes(' score cp ')), 'Ripartenza ordinaria a d2 attesa')
  const restart = legalAnswer(board, recovery, 'AlphaBeta')
  assert.equal(restart.decisions, 2, 'Ripartenza ordinaria a d2 attesa')
  assert.equal(restart.nodes, restart.levels.at(-1).nodes, 'Ripartenza con visite incoerenti')
  const [first, second] = restart.levels
  assert(first.ms <= second.ms && second.ms <= restart.time, 'Ripartenza con tempi incoerenti')
  assert(restart.levels.every(level => Math.abs(level.lower) <= 28000), 'Ripartenza con punteggio fuori scala')
  // Solo per AlphaBeta da startpos con TT fredda. A d1 ogni figlio è
  // quieto. A d2 le visite ordinarie cumulate sono le due radici e i
  // figli della seconda iterazione, tutti distinti a quella profondità.
  const moves = board.moves().length
  assert.equal(first.nodes, 1 + moves, 'Ripartenza con visite incoerenti a d1')
  assert.equal(restart.nodes - restart.qnodes, 2 + moves, 'Ripartenza con visite ordinarie incoerenti')
  // Il primo figlio a finestra piena vede tutte le repliche del Nero
  // (tante quante le mosse iniziali), gli altri almeno una. Le posizioni
  // a due tratti sono distinte, fuori scacco e richiedono la valutazione.
  const minimum = moves + moves + (moves - 1)
  assert(restart.evaluations >= minimum && restart.evaluations <= restart.qnodes,
    'Ripartenza con valutazioni incoerenti')
  // Un hit risolutivo è possibile solo in quiescenza e salta la valutazione.
  assert(restart.tthits <= restart.qnodes - restart.evaluations, 'Ripartenza con uscite TT incoerenti')
  for (const field of ['probes', 'researches', 'open', 'questions', 'interrupted'])
    assert.equal(restart[field], 0, 'Ripartenza AlphaBeta, contatore inatteso ' + field)
  return { go: request.go, timeoutMs, forcedStop, elapsedMs: ms(ns), depth, rejected, recoveryMove: restart.move }
}
