import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gameFromStart } from '../banco/partite.mjs'
import { keys } from '../replica/simmetrie.mjs'

const VERSION = 'Andrea-P03-01-v1'
export const BASE = Object.freeze([7, 4, 2, 14, -2, 4, 100])
const RESULTS = ['1-0', '1/2-1/2', '0-1']
const LIMIT = 12
const PENALTY = 1 / 960
const digest = text => createHash('sha256').update(text).digest('hex')
const fingerprint = set => digest(JSON.stringify([...set].sort()))
const orbit = fen => keys(fen).orbit

export function weightText(weights) {
  assert(Array.isArray(weights) && weights.length === BASE.length)
  for (const [j, w] of weights.entries()) {
    assert(Number.isSafeInteger(w) && w * BASE[j] >= 0 && Math.abs(w) <= 2 * Math.abs(BASE[j]), 'Peso non ammesso')
  }
  return VERSION + '\n' + weights.join(' ') + '\n'
}

// Riscontro indipendente del valutatore Release, anche senza eseguibile.
// La coordinata y è zero sulla prima traversa, qualunque sia il turno.
export function features(fen) {
  const values = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
  const pawns = []
  const terms = [0, 0, 0, 0, 0, 0, 0, 0]
  let nonPawn = 0, king = 0
  for (const [row, line] of fen.split(' ')[0].split('/').entries()) {
    const y = 7 - row
    let x = 0
    for (const p of line) {
      if (/\d/.test(p)) { x += +p; continue }
      const kind = p.toLowerCase(), sign = kind === p ? -1 : 1
      const rank = sign === 1 ? y : row
      const center = 14 - Math.abs(2 * x - 7) - Math.abs(2 * y - 7)
      terms[0] += sign * values[kind]
      if (kind !== 'p') nonPawn += values[kind]
      switch (kind) {
        case 'p':
          terms[0] += sign * center
          terms[1] += sign * rank
          pawns.push({ x, y, rank, sign })
          break
        case 'n': terms[2] += sign * center; break
        case 'b': terms[3] += sign * center; break
        case 'r': if (rank === 6) terms[4] += sign; break
        case 'k': king += sign * center; break
      }
      x++
    }
    assert.equal(x, 8)
  }
  terms[nonPawn > 1800 ? 5 : 6] = king
  for (const p of pawns) {
    const blocked = pawns.some(q => p.sign * (q.y - p.y) > 0 &&
      (p.x === q.x || (q.sign !== p.sign && Math.abs(q.x - p.x) === 1)))
    if (!blocked) terms[7] += p.sign * [0, 0, 0, 5, 15, 30, 60, 0][p.rank]
  }
  return terms
}

export function score(terms, weights) {
  let total = terms[0] + Math.trunc(terms[7] * weights[6] / 100)
  for (let j = 0; j < 6; j++) total += terms[j + 1] * weights[j]
  return Math.max(-28000, Math.min(28000, total))
}

// Ogni campione dipende dagli ID, mai dal flusso o dall'ordine di arrivo.
// L'arbitro ha verificato la regolarità di ogni semimossa. Qui ripetiamo
// la linea, controllando anche FEN di partenza, FEN finale ed esito.
function sampleGames(games, excluded, phase) {
  assert(excluded instanceof Set && excluded.size > 0)
  assert.equal(games.length, phase === 1 ? 480 : 120, 'Fase incompleta')
  const seen = new Set(), encountered = new Set(excluded)
  const data = games.toSorted((a, b) => a.id - b.id).map((g, index) => {
    assert.equal(g.id, (phase === 1 ? 1 : 481) + index, 'ID mancante o ripetuto')
    assert.equal(g.fase, phase)
    assert.equal(g.bianco, 'S')
    assert.equal(g.nero, 'S')
    assert(RESULTS.includes(g.result) && g.replies.length, 'Partita incompleta')
    const game = gameFromStart(g.mosse)
    assert.equal(game.board.fen(), g.fen)
    assert(excluded.has(orbit(g.fen)), 'Radice assente dalle esclusioni')
    const local = new Set(), eligible = []
    const skipped = { terminal: 0, check: 0, excluded: 0, duplicate: 0, excess: 0 }
    for (const [i, reply] of g.replies.entries()) {
      game.play(reply.move)
      const fen = game.board.fen(), key = orbit(fen)
      encountered.add(key)
      if (i === g.replies.length - 1) skipped.terminal++
      else if (game.board.inCheck()) skipped.check++
      else if (excluded.has(key)) skipped.excluded++
      else if (seen.has(key) || local.has(key)) skipped.duplicate++
      else {
        local.add(key)
        eligible.push({ ply: game.moves.length, fen, key })
      }
    }
    assert.equal(game.board.fen(), g.final)
    assert.deepEqual(game.end(), { result: g.result, reason: g.reason }, 'Esito non regolare')
    const count = Math.min(LIMIT, eligible.length)
    const rows = Array.from({ length: count }, (_, j) => {
      const row = eligible[Math.floor((2 * j + 1) * eligible.length / (2 * count))]
      assert(!seen.has(row.key) && !excluded.has(row.key))
      seen.add(row.key)
      const terms = features(row.fen)
      return { ...row, terms, S: score(terms, BASE) }
    })
    skipped.excess = eligible.length - count
    assert.equal(g.replies.length, count + Object.values(skipped).reduce((a, b) => a + b, 0))
    return { id: g.id, family: g.famiglia, result: g.result, reason: g.reason, bookPlies: g.mosse.length,
      moves: game.moves, skipped, rows }
  })
  const sample = { phase, excludedSha256: fingerprint(excluded), games: data }
  const usable = data.filter(g => g.rows.length)
  assert(usable.length, 'Nessun esempio utilizzabile nella fase')
  return { sample, usable, encountered }
}

// Doppia bisezione sulla perdita convessa di S in (1/scala, b).
// Il gradiente in b è la probabilità di patta meno il suo indicatore.
// Ottimizzato b, il gradiente residuo in 1/scala è quello del profilo.
function gradient(games, inverse, b, byDraw) {
  let sum = 0
  for (const g of games) {
    const y = 1 - RESULTS.indexOf(g.result)
    let partial = 0
    for (const { S } of g.rows) {
      const z = S * inverse, m = Math.max(Math.abs(z), b)
      const win = Math.exp(z - m), draw = Math.exp(b - m), loss = Math.exp(-z - m)
      const total = win + draw + loss
      partial += byDraw ? draw / total - (y === 0 ? 1 : 0) : S * ((win - loss) / total - y)
    }
    sum += partial / g.rows.length
  }
  return sum / games.length
}

function minimize(lo, hi, derivative) {
  if (derivative(lo) >= 0) return lo
  if (derivative(hi) <= 0) return hi
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2
    if (derivative(mid) > 0) hi = mid
    else lo = mid
  }
  return (lo + hi) / 2
}

function calibrate(games) {
  const drawAt = k => minimize(-20, 20, b => gradient(games, k, b, true))
  const k = minimize(1 / 65536, 1, k => gradient(games, k, drawAt(k), false))
  return { scale: 1 / k, b: drawAt(k) }
}

export function probabilities(cp, { scale, b }) {
  const z = cp / scale, m = Math.max(Math.abs(z), b)
  const terms = [Math.exp(z - m), Math.exp(b - m), Math.exp(-z - m)]
  const sum = terms[0] + terms[1] + terms[2]
  return terms.map(t => t / sum)
}

// Log-sum-exp anche per il caso in cui una probabilità si arrotondi a zero.
function loss(games, weights, { scale, b }) {
  let sum = 0
  for (const g of games) {
    const y = 1 - RESULTS.indexOf(g.result)
    let partial = 0
    for (const row of g.rows) {
      const z = score(row.terms, weights) / scale, m = Math.max(Math.abs(z), b)
      partial += m - (y === 0 ? b : y * z) +
        Math.log(Math.exp(z - m) + Math.exp(b - m) + Math.exp(-z - m))
    }
    sum += partial / g.rows.length
  }
  return sum / games.length
}

const penalty = weights => PENALTY * weights.reduce((s, w, j) => s + ((w - BASE[j]) / BASE[j]) ** 2, 0)

// Discesa per coordinate direttamente sul reticolo dei sette pesi.
// Un confronto include sempre il troncamento effettivo dei passati.
function fit(games, params) {
  const weights = [...BASE], trace = []
  const objective = () => loss(games, weights, params) + penalty(weights)
  let best = objective()
  for (let pass = 1; pass <= 40; pass++) {
    let moves = 0
    for (let j = 0; j < weights.length; j++) {
      const before = weights[j]
      let picked = before
      for (let value = Math.min(0, 2 * BASE[j]); value <= Math.max(0, 2 * BASE[j]); value++) {
        weights[j] = value
        const current = objective()
        if (best - current > 1e-12) {
          best = current
          picked = value
        }
      }
      weights[j] = picked
      if (picked !== before) moves++
    }
    assert.equal(best, objective())
    trace.push({ pass, weights: [...weights], objective: best })
    if (!moves) break
  }
  return { weights, trace }
}

// In esecuzione confrontiamo tutti i termini, i punteggi e il caricamento
// dei pesi reali con il motore. Offline bastano le mosse e le esclusioni.
function checkEngine(exe, rows, text) {
  const input = rows.map(r => r.fen + '\n').join('')
  function check(args, which) {
    const run = spawnSync(exe, [...args, '--features'], {
      input, windowsHide: true, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024, timeout: 60000
    })
    if (run.error) throw run.error
    assert.equal(run.status, 0, 'Errore nel riscontro dei termini ' + run.stderr)
    assert.equal(run.stderr, '')
    const lines = run.stdout.trimEnd().split(/\r?\n/)
    assert.equal(lines.length, rows.length)
    rows.forEach((r, i) => assert.equal(lines[i], [r[which], ...r.terms].join(' '), 'Valutazione ' + which + ' ' + r.fen))
  }
  check([], 'S')
  const folder = mkdtempSync(join(tmpdir(), 'andrea-p0301-'))
  const path = join(folder, 'C.txt')
  try {
    writeFileSync(path, text, { flag: 'wx' })
    try {
      check(['--weights', path], 'C')
    } finally {
      unlinkSync(path)
    }
  } finally {
    rmdirSync(folder)
  }
}

function measure({ sample, usable }, weights, params, exe) {
  const rows = usable.flatMap(g => g.rows)
  for (const r of rows) {
    r.C = score(r.terms, weights)
    r.pS = probabilities(r.S, params)
    r.pC = probabilities(r.C, params)
  }
  const weightsFile = weightText(weights)
  if (exe !== undefined) checkEngine(exe, rows, weightsFile)
  const empty = sample.games.filter(g => g.rows.length === 0).map(g => ({ id: g.id, skipped: g.skipped }))
  return {
    usable: usable.length, count: rows.length, empty,
    lossS: loss(usable, BASE, params), lossC: loss(usable, weights, params),
    weightsSha256: digest(weightsFile), sampleSha256: digest(JSON.stringify(sample))
  }
}

export function train(games, books, exe) {
  const data = sampleGames(games, books, 1)
  const params = calibrate(data.usable)
  const { weights, trace } = fit(data.usable, params)
  const metrics = measure(data, weights, params, exe)
  const model = {
    version: VERSION, parent: {
      commit: '5fc9244b7bf9d40b176607ae7f0535885868d572',
      releaseSha256: 'b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e',
      weights: BASE, weightsSha256: digest(weightText(BASE))
    },
    weights, distinct: weights.some((w, j) => w !== BASE[j]),
    ...params, ...metrics, lambda: PENALTY, penalty: penalty(weights),
    objective: metrics.lossC + penalty(weights), trace,
    validationExclusionsSha256: fingerprint(data.encountered)
  }
  assert.equal(model.objective, trace.at(-1).objective)
  assert(model.objective <= model.lossS)
  return { sample: data.sample, model, weights: weightText(weights) }
}

export function validate(games, booksAndTraining, model, exe) {
  assert.equal(model.version, VERSION)
  assert.equal(digest(weightText(model.weights)), model.weightsSha256, 'Pesi diversi da quelli congelati')
  assert(model.scale >= 1 && model.scale <= 65536 && Math.abs(model.b) <= 20, 'Calibrazione non valida')
  assert.equal(fingerprint(booksAndTraining), model.validationExclusionsSha256, 'Esclusioni di validazione incomplete o diverse')
  const data = sampleGames(games, booksAndTraining, 2)
  const metrics = measure(data, model.weights, model, exe)
  return { sample: data.sample, metrics }
}
