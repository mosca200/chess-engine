import assert from 'node:assert/strict'
import { root as precedence } from '../ordine/diagnosi.mjs'
import { isDefense } from './protocollo.mjs'

const none = '0000'
const validMove = /^(?:0000|[a-h][1-8][a-h][1-8][qrbn]?)$/
export const categories = ['quiet', 'capture', 'promotion']
export const scopes = ['root', 'internal']
const group = (m, capture) => capture ? 'capture' : m.length === 5 ? 'promotion' : 'quiet'

export function decode(line, index) {
  const fields = line.split(' ').slice(3)
  assert.equal(fields.length, 20)
  const [parent, start, nodes, ply, alpha, beta, value, move, source, reply, tt, cut, exit, before, after,
    capture, cutCapture, attempt, cost, score] = fields.map((s, i) => {
    if (i >= 7 && i <= 11) {
      assert(validMove.test(s), s)
      return s
    }
    const v = Number(s)
    assert(Number.isSafeInteger(v) && String(v) === s, s)
    return v
  })
  assert(parent > 0 && start > parent && nodes > 0 && ply >= 1 && ply <= 3 && alpha < beta)
  assert(move !== none && exit >= 0 && exit <= 3 && before >= after && after >= 0)
  assert((capture === 0 || capture === 1) && (cutCapture === 0 || cutCapture === 1))
  assert((source === none) === (reply === none))
  assert.equal(cut !== none, exit === 0 && value >= beta, 'Taglio senza risposta o omesso')
  assert(cut !== none || !cutCapture)
  assert(exit === 0 ? nodes > 1 : nodes === 1 && tt === none)
  if (exit || source === move || reply === none) assert.equal(before, 0)
  if (before) {
    assert.equal(after, tt !== none && tt !== reply ? 2 : 1)
    if (tt === reply) assert.equal(before, 1)
  } else assert.equal(capture, 0)
  if (cost) {
    assert(before > after && cost > 0 && attempt > start && attempt + cost <= start + nodes)
    assert.equal(attempt === start + 1, after === 1)
    assert.equal(cut === reply, score >= beta, 'Taglio della difesa incompatibile con beta')
    if (cut === reply) {
      assert.equal(score, value)
      assert.equal(attempt + cost, start + nodes)
      assert.equal(capture, cutCapture)
    }
  } else {
    assert.equal(attempt, 0)
    assert.equal(score, 0)
    if (before > after) assert(after === 2 && tt === cut, 'Risposta saltata senza taglio TT')
  }
  return { index, parent, start, nodes, ply, alpha, beta, value, move, source, reply, tt, cut,
    exit, before, after, capture, cutCapture, attempt, cost, score }
}

const fields = ['calls', 'same', 'available', 'direct', 'terminal', 'claim', 'ordered', 'illegal', 'match',
  'first', 'changed', 'skipped', 'tried', 'cuts', 'failed', 'failedVisits', 'cutVisits']
export const empty = () => Object.fromEntries(fields.map(k => [k, 0]))
export function combine(items) {
  const out = empty()
  for (const item of items) for (const key of fields) out[key] += item[key]
  return out
}

export function unionLength(ranges) {
  let total = 0, end = 0
  for (const [a, b] of ranges.toSorted((x, y) => x[0] - y[0])) {
    total += Math.max(0, b - Math.max(a, end))
    end = Math.max(end, b)
  }
  return total
}

function record(e, last, counts, failures) {
  const source = last?.move ?? none
  assert.equal(e.source, source, 'Origine estranea al padre')
  assert.equal(e.reply, last?.cut ?? none, 'Difesa diversa dall’ultimo taglio')
  counts.calls++
  if (!last) return
  if (e.move === source) {
    counts.same++
    return
  }
  // Tipo nel nuovo figlio quando la mossa è legale, altrimenti nel figlio di origine.
  const type = group(e.reply, e.before ? e.capture : last.cutCapture)
  const c = counts[type]
  c.available++
  if (e.exit) {
    c[['', 'direct', 'terminal', 'claim'][e.exit]]++
    return
  }
  c.ordered++
  if (!e.before) c.illegal++
  else if (e.tt === e.reply) c.match++
  else if (e.before === e.after) c.first++
  else {
    c.changed++
    if (!e.cost) c.skipped++
    else {
      c.tried++
      if (e.cut === e.reply) {
        c.cuts++
        c.cutVisits += e.cost
      } else {
        c.failed++
        c.failedVisits += e.cost
        failures.push([e.attempt, e.attempt + e.cost])
      }
    }
  }
}


// Nei primi tre ply di queste radici isolate non si raggiungono reclami.
// Controlla la finestra effettiva di ogni chiamata, incluse le seconde
// ricerche PVS. Un probe e la sua ripetizione contano come una sola mossa.
function checkMoves(parent, list, mode, rootOrder) {
  let alpha = parent.alpha
  const beta = parent.beta
  const unique = new Set()
  let high = -32000, best, last
  for (let i = 0; i < list.length; i++) {
    const e = list[i]
    assert(alpha < beta && !unique.has(e.move))
    if (rootOrder) assert.equal(e.move, rootOrder[unique.size])
    if (!i && parent.tt !== none) assert.equal(e.move, parent.tt)
    const probe = mode === 'PVS' && i > 0 && beta - alpha > 1
    assert(e.alpha === (probe ? -alpha - 1 : -beta) && e.beta === -alpha, 'Finestra del figlio')
    let value = -e.value, cost = e.nodes
    if (probe && alpha < value && value < beta) {
      const second = list[++i]
      assert(second && second.move === e.move && second.alpha === -beta && second.beta === -alpha,
        'Seconda ricerca PVS assente o errata')
      value = -second.value
      cost += second.nodes
    }
    unique.add(e.move)
    if (parent.before && unique.size === parent.after) assert.equal(e.move, parent.reply)
    if (parent.cost && e.move === parent.reply) {
      assert.equal(unique.size, parent.after)
      assert(e.start === parent.attempt && cost === parent.cost && value === parent.score, 'Costo del tentativo')
    }
    if (value > high) {
      high = value
      best = e.move
    }
    last = e.move
    alpha = Math.max(alpha, value)
  }
  // Negando un pareggio JavaScript produce -0. I punteggi del motore sono interi.
  assert(high === parent.value, 'Valore del padre')
  assert.equal(parent.cut, high >= beta ? last : none, 'Mossa del taglio')
  if (rootOrder) {
    assert.equal(unique.size, rootOrder.length)
    assert.equal(best, parent.best)
  }
}

function checkQuestions(row, calls) {
  const questions = row.lines.filter(s => s.startsWith('info string question 4 '))
  assert.equal(questions.length, calls.length)
  for (const [i, line] of questions.entries()) {
    const [, , , , move, threshold, value, , , nodes] = line.split(' ')
    const e = calls[i]
    assert(e.move === move && e.alpha === -threshold && e.beta === 1 - threshold &&
      e.value === -value && e.nodes === +nodes, 'Domanda d4 diversa dal figlio ' + (i + 1))
  }
}

export function inspect(p, row, lineNumber, verifyBoard) {
  assert(+p.fen.split(' ')[4] < 96)
  const d3 = row.iterations[2], d4 = row.iterations[3]
  const top = { start: d3.nodes + 1, nodes: d4.nodes - d3.nodes, ply: 0, tt: none, cut: none,
    best: d4.move, alpha: -32000, beta: 32000, value: d4.lower }
  const parents = new Map(), stats = {}, failures = []
  for (const scope of scopes) stats[scope] = { calls: 0, same: 0, ...Object.fromEntries(categories.map(k => [k, empty()])) }
  // UCI è in postordine. Le visite rendono univoco il legame col padre.
  const events = []
  let previousEnd = 0
  for (const [i, line] of row.lines.entries()) {
    if (!isDefense(line)) continue
    const e = decode(line, i + 1)
    assert(e.start + e.nodes >= previousEnd && e.start + e.nodes <= d4.nodes + 1)
    previousEnd = e.start + e.nodes
    if (!parents.has(e.parent)) parents.set(e.parent, [])
    parents.get(e.parent).push(e)
    events.push(e)
  }
  let visited = 0
  const roots = parents.get(top.start)
  assert(roots?.length)
  function walk(parent) {
    const list = parents.get(parent.start)
    if (parent.exit || parent.ply === 3) {
      assert(!list)
      return
    }
    assert(list?.length)
    let next = parent.start + 1, last
    for (const e of list) {
      assert(e.start === next && e.ply === parent.ply + 1, 'Visita o ply non contigui')
      next += e.nodes
      visited++
      record(e, last, stats[parent.ply ? 'internal' : 'root'], failures)
      if (row.reuse && e.cut !== none) last = e
      walk(e)
    }
    assert.equal(next, parent.start + parent.nodes, 'Somma dei costi dei figli')
    if (parent === top && row.mode === 'SogliaConferma') checkQuestions(row, list)
    else checkMoves(parent, list, row.mode, parent === top
      ? precedence(p).moves.map(m => m.move).sort((a, b) => Number(b === d3.move) - Number(a === d3.move)) : null)
  }
  walk(top)
  assert.equal(visited, events.length, 'Traccia con chiamate estranee')
  if (verifyBoard) verifyBoard(p, row, top, parents)
  for (const scope of scopes) {
    const g = stats[scope]
    g.total = { ...combine(categories.map(k => g[k])), calls: g.calls, same: g.same }
    const a = g.total
    assert.equal(a.available, a.ordered + a.direct + a.terminal + a.claim)
    assert.equal(a.ordered, a.illegal + a.match + a.first + a.changed)
    assert.equal(a.changed, a.tried + a.skipped)
    assert.equal(a.tried, a.cuts + a.failed)
    if (!row.reuse) assert.equal(a.available + a.same, 0)
  }
  const total = combine(scopes.map(k => stats[k].total))
  const distinctFailedVisits = unionLength(failures)
  assert(distinctFailedVisits <= Math.min(top.nodes, total.failedVisits))
  return { id: p.id, code: row.code, lineNumber, stats, total, distinctFailedVisits, events, roots }
}
