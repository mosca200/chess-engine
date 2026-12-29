import assert from 'node:assert/strict'
import { parseUnique } from '../banco/json.mjs'
import { compare, parse } from '../banco/risposta.mjs'
import { Chess, child } from '../qualita/base.mjs'
import { validate } from '../qualita/uci.mjs'

const prefix = 'info string p0203 '
const material = { k: 0, q: 900, r: 500, b: 330, n: 320, p: 100 }
const axis = [0, 2, 4, 6, 6, 4, 2, 0]
const file = s => s.charCodeAt(0) - 97
const rank = s => Number(s[1]) - 1
const center = s => axis[file(s)] + axis[rank(s)]

// Le mosse sono generate da chess.js. Ricostruiamo l'ordine stabile di
// Andrea anche a parità di priorità, dalla casa a1 e per direzione.
function rankMove({ from, to, lan, piece, promotion, captured }) {
  const x = file(to) - file(from), y = rank(to) - rank(from)
  const distance = Math.max(Math.abs(x), Math.abs(y))
  let direction
  if (piece === 'p') direction = x === 0 ? 0 : x < 0 ? 1 : 2
  else if (piece === 'n') direction = [17, 10, -6, -15, -17, -10, 6, 15].indexOf(8 * y + x)
  else if (piece === 'k' && distance === 2) direction = x > 0 ? 8 : 9
  else direction = [1, -1, 8, -8, 7, 9, -9, -7].indexOf((8 * y + x) / distance)
  assert(direction >= 0)
  const priority = center(to) - center(from) + (promotion ? 20000 + material[promotion] : 0) +
    (captured ? 1000 + 16 * material[captured] - material[piece] : 0)
  return { move: lan, priority, square: rank(from) * 8 + file(from), direction, distance,
    promotion: 'qrbn'.indexOf(promotion) }
}

function order(state, hint) {
  const ranked = new Chess(state.fen).moves({ verbose: true }).map(rankMove)
  ranked.sort((a, b) => Number(b.move === hint) - Number(a.move === hint) || b.priority - a.priority ||
    a.square - b.square || a.direction - b.direction || a.distance - b.distance || a.promotion - b.promotion)
  const moves = ranked.map(m => m.move)
  assert.deepEqual(moves.toSorted(), state.legal.toSorted())
  return moves
}

function checkValue(value) {
  assert(Number.isSafeInteger(value) && value >= -29998 && value <= 29999)
  // Una vittoria della radice arriva dopo un numero dispari di semimosse,
  // una sconfitta dopo un numero pari. Fuori dalla fascia di matto vale il tetto statico.
  if (Math.abs(value) > 28000)
    assert(Math.abs(value) >= 30000 - 256 && Math.abs(value) % 2 === Number(value > 0))
}

function replay(state, trace, result) {
  const { calls, depth, halt } = trace
  const d = result.depth, complete = depth === d
  assert(depth === d + 1 || (d > 0 && complete))
  assert.equal(halt, d === 128 ? 'none' : 'nodes')
  const previous = result.levels[depth - 2]
  const moves = order(state, previous?.move)
  const limits = []
  let alpha = -32000, best, pending = null, retry = false
  let spent = (previous?.nodes ?? 0) + 1 // visita di ingresso alla radice
  assert(Array.isArray(calls) && calls.length > 0)
  for (const [i, row] of calls.entries()) {
    assert(Array.isArray(row) && row.length === 7)
    const [move, step, low, beta, before, nodes, value] = row
    const index = limits.length - Number(retry)
    assert.equal(move, moves[index])
    assert.equal(step, retry ? 'research' : i === 0 ? 'full' : 'probe')
    assert.equal(low, alpha)
    assert.equal(beta, step === 'probe' ? alpha + 1 : 32000)
    assert.equal(before, spent)
    assert(Number.isSafeInteger(nodes) && nodes >= 0)
    spent += nodes
    assert(spent <= result.nodes)
    if (value === null) {
      assert(!complete && i === calls.length - 1)
      pending = { move, order: index + 1, step, alpha, beta, before, nodes }
      break
    }

    assert(nodes > 0)
    checkValue(value)
    if (!retry) limits.push({ move, order: index + 1, lower: -29998, upper: 29999, proofs: [] })
    const item = limits[index]
    const bound = value >= beta ? 'lower' : value <= alpha ? 'upper' : 'exact'
    if (bound !== 'upper') item.lower = Math.max(item.lower, value)
    if (bound !== 'lower') item.upper = Math.min(item.upper, value)
    assert(item.lower <= item.upper)
    item.proofs.push({ step, alpha, beta, before, nodes, value, bound })
    retry = step === 'probe' && bound === 'lower'
    if (!retry && value > alpha) {
      best = move
      alpha = value
    }
  }
  assert.equal(spent, result.nodes)
  assert.equal(complete, !pending)
  if (complete) {
    assert(!retry && limits.length === moves.length)
    assert.equal(best, result.bestmove)
    assert.equal(state.claim ? Math.max(alpha, 0) : alpha, result.levels.at(-1).lower)
  } else assert.equal(moves[0], result.bestmove)
  // La storia originale serve anche per un reclamo dichiarando la mossa.
  // Il reclamo già presente in radice riguarda invece il punteggio pubblicato.
  for (const item of limits) {
    const after = child(state, item.move)
    if (after.terminal || after.claim) {
      const expected = after.terminal === 'checkmate' ? 29999 : 0
      assert(item.lower <= expected && expected <= item.upper)
    }
  }
  return { limits, pending }
}

export function inspect(state, go, stableRaw, observedRaw) {
  assert(!state.terminal && /^go nodes [1-9]\d*$/.test(go))
  const result = validate(state, 'PVS', go, stableRaw)
  const evidence = observedRaw.lines.filter(s => s.startsWith(prefix))
  assert.equal(evidence.length, 1)
  assert.equal(observedRaw.lines[result.depth], evidence[0])
  const trace = parseUnique(evidence[0].slice(prefix.length), 'osservatore P02-03')
  assert.deepEqual(Object.keys(trace).sort(), ['calls', 'choice', 'depth', 'halt'])
  const lines = observedRaw.lines.filter(s => !s.startsWith(prefix))
  validate(state, 'PVS', go, { ...observedRaw, lines })
  compare(stableRaw.lines, lines, go)
  const counts = parse(stableRaw, 'PVS')
  assert.equal(counts.questions + counts.interrupted + counts.open, 0)
  const { limits, pending } = replay(state, trace, result)
  for (const [step, total] of [['probe', counts.probes], ['research', counts.researches]])
    assert(trace.calls.filter(row => row[1] === step && row[5] > 0).length <= total)

  const a = result.bestmove, depth = result.depth
  const first = limits.find(r => r.move === a)
  const rivals = limits.filter(r => r.move !== a && r.proofs.some(p => p.bound !== 'upper'))
  let b = a, cause = null, proof = null, reason
  if (!depth) reason = 'riserva'
  else if (!pending) reason = 'livello-completo'
  else if (!first) reason = 'senza-U-A'
  else if (!rivals.length) reason = 'senza-L-rivale'
  else {
    let winner
    for (const r of rivals)
      if (r.lower > first.upper && (!winner || r.lower > winner.lower)) winner = r
    if (!winner) reason = 'nessuna-superiorita'
    else {
      b = winner.move
      reason = 'cambio'
      cause = winner.proofs.some(p => p.step === 'research') ? 'full' : 'probe'
      if (cause === 'probe') assert(pending.move === b && pending.step === 'research')
      proof = { depth: trace.depth, a: first, b: winner }
    }
  }
  assert.equal(trace.choice, b, 'Alternativa discordante dalla ricostruzione')
  return { a, b, depth, next: trace.depth, reason, cause, proof, halt: trace.halt, pending,
    completed: trace.calls.length - Number(!!pending) }
}
