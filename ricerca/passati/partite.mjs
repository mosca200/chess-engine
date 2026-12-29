import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { hash } from '../build-tools/provenienza.mjs'
import { Chess } from '../qualita/base.mjs'
import { openings } from './aperture.mjs'
import { check, path, plan, read } from './base.mjs'
import { statistics } from './statistiche.mjs'

const names = ['Candidato', 'Riferimento']
const draw = '1/2-1/2'

function load(log, name) {
  const file = path(name)
  assert.equal(hash(file), log.files[name].stored)
  const data = name.endsWith('.gz') ? gunzipSync(readFileSync(file)) : readFileSync(file)
  assert.equal(createHash('sha256').update(data).digest('hex'), log.files[name].original)
  return data.toString('utf8').replaceAll('\r\n', '\n')
}

// Rilegge le righe dell'arbitro senza lanciare il motore. Confronta la
// storia inviata, i tempi e la mossa effettiva con evento e PGN.
export function engineTrace(text) {
  const options = Object.fromEntries(names.map(name => [name, new Set()]))
  const starts = [], searches = [], warnings = []
  let pending
  for (const line of text.split('\n')) {
    if (/^\[(?:WARN|ERR|FATAL)/.test(line)) warnings.push(line)
    const start = line.match(/Starting engine (\w+) at (.*)$/)
    if (start) {
      const [, name, file] = start
      assert(names.includes(name) && file === name.toLowerCase() + '.exe')
      starts.push(name)
      options[name].clear()
    }
    const match = line.match(/^\[Engine\].*?>\s+(Candidato|Riferimento) (<---|--->) (.+)$/)
    if (!match) continue
    const [, name, direction, cmd] = match
    if (direction === '<---') {
      if (cmd.startsWith('setoption ')) {
        assert(plan.options.includes(cmd), cmd)
        options[name].add(cmd)
      } else if (cmd.startsWith('position ')) {
        assert(!pending && starts.includes(name))
        pending = { name, position: cmd }
      } else if (cmd.startsWith('go ')) {
        assert.equal(pending.name, name)
        assert.equal(pending.go, undefined)
        assert.deepEqual(options[name], new Set(plan.options.slice(1)))
        pending.go = cmd
      }
    } else if (cmd.startsWith('info string total ')) {
      assert.equal(pending.name, name)
      assert(pending.go && !pending.total)
      assert(cmd.includes(' ttbytes ' + plan.ttBytes + ' ') && cmd.includes(' mode PVS '))
      pending.total = true
    } else if (cmd.startsWith('bestmove ')) {
      assert(pending.total && pending.name === name)
      searches.push({ ...pending, move: cmd.slice(9) })
      pending = undefined
    }
  }
  assert(!pending && names.every(name => starts.includes(name)))
  return { starts, searches, warnings }
}

export function terminal(board) {
  if (board.isCheckmate()) return board.turn() === 'b' ? ['1-0', 'matto'] : ['0-1', 'matto']
  if (board.isStalemate()) return [draw, 'stallo']
  if (board.isInsufficientMaterial()) return [draw, 'materiale insufficiente']
  if (board.isThreefoldRepetition()) return [draw, 'triplice ripetizione']
  if (board.isDrawByFiftyMoves()) return [draw, '50 mosse']
  throw new Error('Partita priva di esito verificabile ' + board.fen())
}

export function parsePgn(pgn) {
  const [header, ...body] = pgn.trim().split('\n\n')
  const tags = {}
  for (const line of header.split('\n')) {
    const [, key, value] = line.match(/^\[(\w+) "(.*)"\]$/)
    assert(!Object.hasOwn(tags, key))
    tags[key] = value
  }
  const moves = []
  const text = body.join(' ').replace(/\s+/g, ' ').trim()
  const token = /(?:(\d+)\. )?(\S+) \{([^}]*)\} /y
  let cursor = 0
  while (cursor < text.length) {
    token.lastIndex = cursor
    const match = token.exec(text)
    if (!match) break
    const [, number, san, note] = match
    if (moves.length % 2 === 0) assert.equal(+number, 1 + moves.length / 2)
    else assert.equal(number, undefined)
    moves.push({ san, note })
    cursor = token.lastIndex
  }
  assert.equal(text.slice(cursor), tags.Result, 'Risultato PGN')
  assert.equal(moves.length, +tags.PlyCount)
  return { tags, moves }
}

function game(pgn, id, book, events, trace) {
  const { tags, moves } = parsePgn(pgn)
  const board = new Chess()
  const opening = Math.ceil(id / 2)
  const prefix = book[opening - 1].moves
  assert.equal(tags.Event, 'P02-06')
  assert.equal(tags.GameId, String(id))
  assert.equal(tags.Round, String(opening))
  assert.equal(tags.TimeControl, '2+0.02')
  assert.equal(tags.Termination, 'normal')
  assert.deepEqual([tags.White, tags.Black], id % 2 ? names : names.toReversed())
  const start = events.next('game_started', id)
  assert.equal(start.start_fen, board.fen())
  assert.equal(start.round, opening)
  assert.deepEqual(start.opening, prefix)
  assert.deepEqual([start.white, start.black], [tags.White, tags.Black])
  assert.equal(start.white_tc, tags.TimeControl)
  assert.equal(start.black_tc, tags.TimeControl)
  assert.deepEqual([start.wtime, start.btime], [2020, 2020])
  let w = start.wtime, b = start.btime, minMs = Math.min(w, b), usedMs = 0
  const history = []
  for (const [j, { san, note }] of moves.entries()) {
    const move = board.move(san, { strict: true })
    assert.equal(move.san, san)
    if (j < prefix.length) {
      assert.equal(note, 'book')
      assert.equal(move.lan, prefix[j])
    } else {
      const e = events.next('move', id), fromWhite = j % 2 === 0
      assert(e.legal && e.ply === j + 1 && e.move === move.lan)
      assert.equal(e.engine, fromWhite ? tags.White : tags.Black)
      const search = trace.searches[trace.cursor++]
      assert.equal(search.name, e.engine)
      assert.equal(search.position, 'position startpos moves ' + history.join(' '))
      assert.equal(search.go, 'go wtime ' + w + ' btime ' + b + ' winc 20 binc 20')
      assert.equal(search.move, e.move)
      const clock = note.match(/\btl=(\d+(?:\.\d+)?)s\b/)
      assert(clock, 'Orologio mancante')
      assert.equal(Math.round(+clock[1] * 1000), fromWhite ? e.wtime : e.btime)
      assert.equal(fromWhite ? e.btime : e.wtime, fromWhite ? b : w)
      assert(Number.isInteger(e.time_ms) && e.time_ms >= 0)
      assert.equal(fromWhite ? e.wtime : e.btime, (fromWhite ? w : b) + 20 - e.time_ms)
      usedMs += e.time_ms
      w = e.wtime
      b = e.btime
      minMs = Math.min(minMs, w, b)
    }
    history.push(move.lan)
  }
  const end = events.next('game_finished', id)
  assert.equal(end.pgn_game_id, id)
  assert.equal(end.plies, moves.length)
  assert.equal(end.termination, tags.Termination)
  assert.equal(end.result, tags.Result)
  assert(moves.at(-1).note.endsWith(end.reason))
  const [result, reason] = terminal(board)
  assert.equal(tags.Result, result)
  if (reason === 'matto') assert.equal(end.reason, result === '1-0' ? 'White mates' : 'Black mates')
  if (reason === 'triplice ripetizione') assert.equal(end.reason, 'Draw by 3-fold repetition')
  if (reason === 'materiale insufficiente') assert.equal(end.reason, 'Draw by insufficient mating material')
  const white = tags.White === 'Candidato'
  const points = result === draw ? 0.5 : Number(white === (result === '1-0'))
  assert.match(tags.GameDuration, /^\d{2}:\d{2}:\d{2}$/)
  const durationMs = 1000 * tags.GameDuration.split(':').reduce((s, part) => s * 60 + Number(part), 0)
  return { id, opening, white, points, result, reason, reported: end.reason,
    plies: moves.length, durationMs, usedMs, minMs, final: board.fen() }
}

export function pilot() {
  const freeze = check(), log = read('pilota.json')
  assert.equal(log.status.code, 0)
  assert.equal(log.arbiter, plan.fastchess.exe)
  assert.equal(log.book, plan.openingsSha256)
  assert.deepEqual(log.args, plan.fastchess.args)
  assert.deepEqual(log.bin, freeze.bin)
  assert.equal(new Set(log.processes.map(p => p.pid)).size, 2)
  for (const role of plan.roles)
    assert.equal(log.processes.find(p => p.role === role).hash, freeze.bin[role])
  const book = openings()
  const trace = { ...engineTrace(load(log, 'arbitro.log.gz')), cursor: 0 }
  const rows = load(log, 'eventi.jsonl.gz').trim().split('\n').map(s => JSON.parse(s))
  const games = load(log, 'partite.pgn').trim().split(/\n\n(?=\[Event ")/)
  for (const name of ['stdout.log.gz', 'stderr.log.gz']) load(log, name)
  const events = {
    cursor: 0,
    next(event, id) {
      const value = rows[this.cursor++]
      assert.equal(value.event, event)
      if (id) assert.equal(value.game, id)
      return value
    }
  }
  const start = events.next('tournament_started')
  assert.deepEqual(start.engines, names)
  assert(start.total_games === 128 && !start.resumed && start.games_played === 0 &&
    start.concurrency === 1 && !start.sprt && start.variant === 'standard')
  assert.equal(games.length, 128)
  const checked = games.map((pgn, i) => game(pgn, i + 1, book, events, trace))
  assert.equal(events.next('tournament_finished').reason, 'completed')
  assert.deepEqual(trace.starts.toSorted(), names)
  assert.equal(events.cursor, rows.length)
  assert.equal(trace.cursor, trace.searches.length)
  return { ...statistics(checked, book), wallMs: log.durationMs, moves: trace.cursor, starts: trace.starts,
    warnings: trace.warnings, minMs: Math.min(...checked.map(g => g.minMs)), games: checked }
}
