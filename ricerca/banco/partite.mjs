import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { positionKey, recordPosition } from './ripetizioni.mjs'
import { isProfile, isTrace, parse } from './risposta.mjs'

const require = createRequire(new URL('../../laboratorio/tattica/package.json', import.meta.url))
export const gamePlan = {
  openings: [['e2e4', 'e7e5', 'g1f3', 'b8c6'], ['d2d4', 'd7d5', 'c2c4', 'e7e6']],
  white: ['old', 'new'], mode: 'PVS', nodes: 4096, maxPlies: 200, timeoutMs: 10000
}

export const settings = mode => ['ucinewgame', 'setoption name SearchMode value ' + mode,
  'setoption name TraceQuestions value false', 'setoption name ReuseDefense value false']
export const position = moves => 'position startpos' + (moves.length ? ' moves ' + moves.join(' ') : '')

export function startBoard(moves = []) {
  return gameFromStart(moves).board
}

// Solo la posizione iniziale e le mosse giocate alimentano lo storico.
// Consultare end(), anche con le simulazioni di outcome, non lo modifica.
export function gameFromStart(line, maxPlies = Infinity, source = 'Apertura') {
  const { Chess } = require('chess.js')
  assert.equal(require('chess.js/package.json').version, '1.4.0')
  const board = new Chess()
  const history = new Map()
  const moves = []
  let repetitions = recordPosition(history, board)
  const end = () => outcome(board, repetitions) ?? (moves.length === maxPlies ?
    { result: '*', reason: 'incompleta al limite di semimosse' } : undefined)
  function play(move) {
    assert.equal(board.move(move).lan, move, 'Mossa non UCI')
    moves.push(move)
    repetitions = recordPosition(history, board)
  }
  for (const move of line) {
    assert(!end(), source + ' oltre il termine della partita')
    play(move)
  }
  return { board, moves, play, end, history }
}

// I turni arbitrati, gli orologi e il collaudo mate partono da radici ordinarie.
export function assertOrdinary({ lines }) {
  assert(!lines.some(s => s.startsWith('info string terminal ')), 'Terminale inatteso in una ricerca ordinaria')
}

// Quando l'arbitro chiede una mossa, un reclamo immediato avrebbe già
// chiuso la partita. La FEN dopo la mossa legale non modifica lo storico.
function checkGameClaim(history, lines, move, after) {
  const claims = lines.filter(s => s.startsWith('info string draw claim available '))
  if (!claims.length) return
  assert.deepEqual(claims, ['info string draw claim available with ' + move], 'Reclamo incompatibile con la mossa')
  const previous = history.get(positionKey(after)) ?? 0
  assert(previous >= 2 || Number(after.split(' ')[4]) >= 100, 'Reclamo incompatibile con la storia')
}

export function legalAnswer(board, raw, mode, gameHistory) {
  assertOrdinary(raw)
  const result = parse(raw, mode)
  assert(!raw.lines.some(s => isTrace(s) || isProfile(s) || s.startsWith('info string limite di sicurezza')))
  assert.equal(result.ttbytes, 120 * 2 ** 20)
  const legal = new Map(board.moves({ verbose: true }).map(m => [m.lan, m.after]))
  for (const { move } of [result, ...result.levels])
    assert(legal.has(move), 'Mossa illegale ' + move + ' da ' + board.fen())
  if (gameHistory) checkGameClaim(gameHistory, raw.lines, result.move, legal.get(result.move))
  return result
}

// Come nel collaudo UCI storico, l'arbitro reclama appena la posizione
// raggiunta lo consente. Il matto ha sempre precedenza.
function outcome(board, repetitions) {
  if (board.isCheckmate()) return { result: board.turn() === 'b' ? '1-0' : '0-1', reason: 'matto' }
  const draw = reason => ({ result: '1/2-1/2', reason })
  if (board.isStalemate()) return draw('stallo')
  if (board.isInsufficientMaterial()) return draw('materiale insufficiente')
  // Posizione già morta se ogni continuazione legale lascia materiale morto.
  if (board.moves().every(m => {
    board.move(m)
    const dead = board.isInsufficientMaterial()
    board.undo()
    return dead
  })) return draw('materiale insufficiente dopo ogni mossa')
  if (repetitions >= 3) return draw('reclamo per triplice ripetizione')
  if (board.isDrawByFiftyMoves()) return draw('reclamo per 50 mosse')
}

function schedule({ openings, white, mode, nodes, maxPlies, timeoutMs }) {
  assert.deepEqual(white.toSorted(), ['new', 'old'])
  assert(openings.length && new Set(openings.map(m => m.join(' '))).size === openings.length)
  assert([nodes, maxPlies, timeoutMs].every(n => Number.isSafeInteger(n) && n > 0))
  let round = 0
  return openings.flatMap(opening => {
    assert(opening.length < maxPlies && !gameFromStart(opening).end(), 'Apertura già conclusa')
    return white.map(w => ({ round: ++round, white: w, black: w === 'old' ? 'new' : 'old',
      opening, maxPlies, options: settings(mode), go: 'go nodes ' + nodes, timeoutMs }))
  })
}

// Lo stesso arbitro guida la raccolta e il rigioco. I comandi conservano
// l'intera storia, compresa l'apertura, anche a seguito di una cattura.
export function referee(plan, config) {
  const { board, moves, play, end, history } = gameFromStart(plan.opening, plan.maxPlies)
  const spent = []
  function request() {
    return { engine: board.turn() === 'w' ? plan.white : plan.black, ply: moves.length + 1,
      position: position(moves), go: plan.go, timeoutMs: plan.timeoutMs }
  }
  function apply(raw) {
    const { move, nodes } = legalAnswer(board, raw, config.mode, history)
    assert(nodes > 0 && nodes <= config.nodes, 'Budget di partita')
    play(move)
    spent.push(nodes)
    return move
  }
  return { board, moves, request, apply, end, spent }
}

export async function games(sessions, config = gamePlan) {
  const records = []
  for (const plan of schedule(config)) {
    const ref = referee(plan, config)
    const game = { plan, replies: [], errors: [], timeouts: 0 }
    records.push(game)
    try {
      for (const engine of [plan.white, plan.black]) await sessions[engine].ready(plan.options)
      let end
      while (!(end = ref.end())) {
        const { engine, ply, ...query } = ref.request()
        const raw = await sessions[engine].search(query)
        const reply = { engine, ply, ...query, ...raw }
        game.replies.push(reply)
        reply.move = ref.apply(raw)
      }
      Object.assign(game, end, { final: ref.board.fen() })
    } catch (error) {
      if (/Timeout UCI/.test(error.message)) game.timeouts++
      game.errors.push({ message: error.message, request: ref.request(), exchange: error.exchange })
      error.games = records
      throw error
    }
  }
  return records
}

// Formato interno da startpos, con le sole intestazioni emesse dal banco.
// Si leggono i tag consecutivi prima che loadPgn sovrascriva duplicati o
// Result. Al primo elemento del testo delle mosse termina l'intestazione.
function checkHeaders(text, expected) {
  const tag = /\s*\[\s*(\w+)\s+"([^"\r\n]*)"\s*\]/y
  const seen = new Set()
  let offset = 0
  while (true) {
    const field = tag.exec(text)
    if (!field) break
    const [, name, value] = field
    assert(!seen.has(name) && Object.hasOwn(expected, name) && value === expected[name],
      'Intestazione PGN ' + name)
    seen.add(name)
    offset = tag.lastIndex
  }
  assert(!/^\s*\[/.test(text.slice(offset)), 'Intestazione PGN malformata')
  for (const name of Object.keys(expected)) assert(seen.has(name), 'Intestazione PGN ' + name + ' mancante')
}

export function renderPGN(ref, plan, end) {
  const headers = { Event: plan.options[1].split(' ').at(-1) + ' ' + plan.go, Site: 'Locale',
    Date: '????.??.??', Round: String(plan.round), White: plan.white, Black: plan.black,
    Result: end.result, Termination: end.reason }
  for (const [k, v] of Object.entries(headers)) ref.board.setHeader(k, v)
  const text = ref.board.pgn({ maxWidth: 80 })
  checkHeaders(text, headers)
  const check = startBoard()
  const initial = check.fen()
  check.loadPgn(text, { strict: true })
  const history = check.history({ verbose: true })
  assert.equal(history[0]?.before ?? check.fen(), initial, 'Posizione iniziale PGN diversa da startpos')
  const moves = history.map(m => m.lan)
  const replay = gameFromStart(moves, plan.maxPlies, 'PGN')
  assert.deepEqual(replay.end(), end, 'Esito del PGN incoerente')
  assert.deepEqual(moves, ref.moves)
  assert.equal(check.fen(), ref.board.fen())
  assert.equal(text.trimEnd().split(/\s+/).at(-1), end.result, 'Risultato finale del PGN')
  for (const [key, value] of Object.entries(headers))
    assert.equal(check.getHeaders()[key], value, 'Intestazione PGN ' + key)
  return text
}

export function verifyGames(raw, config = gamePlan) {
  const scheduleList = schedule(config)
  assert.equal(raw.length, scheduleList.length, 'Partite mancanti o in eccesso')
  const texts = []
  const games = scheduleList.map((plan, i) => {
    const game = raw[i]
    assert.deepEqual(game.plan, plan)
    assert.deepEqual(game.errors, [])
    assert.equal(game.timeouts, 0)
    const ref = referee(plan, config)
    for (const { move, lines, ns, ...query } of game.replies) {
      assert(!ref.end(), 'Mossa successiva al termine della partita')
      assert.deepEqual(query, ref.request())
      assert.equal(ref.apply({ lines, ns }), move)
    }
    const end = ref.end()
    assert(end, 'Partita troncata')
    assert.deepEqual(end, { result: game.result, reason: game.reason })
    assert.equal(game.final, ref.board.fen())
    texts.push(renderPGN(ref, plan, end))
    const { round, white, black, opening } = plan
    const spent = { visits: ref.spent.reduce((sum, n) => sum + n, 0), min: Math.min(...ref.spent),
      max: Math.max(...ref.spent), atLimit: ref.spent.filter(n => n === config.nodes).length }
    return { round, white, black, opening, plies: ref.moves.length, searches: game.replies.length, spent, ...end,
      final: game.final }
  })
  const incomplete = games.filter(g => g.result === '*').length
  // La coincidenza delle due linee è un esito del collaudo a nodi fissi.
  // Un futuro confronto fra motori differenti potrà produrre linee diverse.
  const pairs = config.openings.map((opening, i) => {
    const [a, b] = raw.slice(i * 2, i * 2 + 2).map(g => g.replies.map(r => r.move))
    let prefix = 0
    while (prefix < a.length && a[prefix] === b[prefix]) prefix++
    return { opening, common: prefix, identical: prefix === a.length && prefix === b.length }
  })
  const summary = { games, pairs, searches: games.reduce((s, g) => s + g.searches, 0),
    completed: games.length - incomplete, incomplete, errors: 0, timeouts: 0, pgnVerified: texts.length }
  return { summary, pgn: texts.join('\n\n') + '\n' }
}
