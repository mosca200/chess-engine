import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { hash } from '../build-tools/provenienza.mjs'
import { Chess } from '../qualita/base.mjs'
import { engineTrace, parsePgn, terminal } from '../passati/partite.mjs'
import * as selection from './base.mjs'

const names = ['Candidato', 'Riferimento']
const draw = '1/2-1/2'

function load(path, log, name) {
  const file = path(name)
  assert.equal(hash(file), log.files[name].stored)
  const data = name.endsWith('.gz') ? gunzipSync(readFileSync(file)) : readFileSync(file)
  assert.equal(createHash('sha256').update(data).digest('hex'), log.files[name].original)
  return data.toString('utf8').replaceAll('\r\n', '\n')
}

// Più condizioni di patta possono valere insieme. Richiediamo che quella
// dichiarata dall’arbitro sia vera, senza dipendere dall’ordine dei predicati.
export function checkEnd(board, reported) {
  const [result, reason] = terminal(board)
  if (reason === 'matto') {
    assert.equal(reported, result === '1-0' ? 'White mates' : 'Black mates')
    return [result, reason]
  }
  assert.equal(result, draw)
  const options = new Map([
    ['Draw by fifty moves rule', ['50 mosse', board.isDrawByFiftyMoves()]],
    ['Draw by 3-fold repetition', ['triplice ripetizione', board.isThreefoldRepetition()]],
    ['Draw by insufficient mating material', ['materiale insufficiente', board.isInsufficientMaterial()]],
    ['Draw by stalemate', ['stallo', board.isStalemate()]]
  ])
  const option = options.get(reported)
  assert(option?.[1], 'Causa di patta non verificata ' + reported)
  return [result, option[0]]
}

function game(pgn, id, book, events, trace, event) {
  const { tags, moves } = parsePgn(pgn)
  const board = new Chess()
  const opening = Math.ceil(id / 2)
  const prefix = book[opening - 1].moves
  assert.equal(tags.Event, event)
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
      assert.equal(e.side, fromWhite ? 'white' : 'black')
      assert.equal(e.engine, fromWhite ? tags.White : tags.Black)
      if (e.fen !== board.fen()) assert.equal(new Chess(e.fen).fen(), board.fen())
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
  assert(minMs >= 0)
  const end = events.next('game_finished', id)
  assert.equal(end.pgn_game_id, id)
  assert.equal(end.plies, moves.length)
  assert.equal(end.termination, tags.Termination)
  assert.equal(end.result, tags.Result)
  assert(moves.at(-1).note.endsWith(end.reason))
  const [result, reason] = checkEnd(board, end.reason)
  assert.equal(tags.Result, result)
  const white = tags.White === 'Candidato'
  const points = result === draw ? 0.5 : Number(white === (result === '1-0'))
  assert.match(tags.GameDuration, /^\d{2}:\d{2}:\d{2}$/)
  const durationMs = 1000 * tags.GameDuration.split(':').reduce((s, part) => s * 60 + Number(part), 0)
  return { id, opening, white, points, result, reason, reported: end.reason,
    plies: moves.length, durationMs, usedMs, minMs, final: board.fen() }
}

export function verifySeries(book, { path, plan, read, roles } = selection) {
  const freeze = read('congelamento.json'), log = read('serie.json')
  assert.equal(log.status.code, 0)
  assert.equal(log.status.signal, null)
  assert.equal(log.arbiter, plan.fastchess.exe)
  assert.equal(log.book, freeze.files['aperture.pgn'])
  assert.deepEqual(log.args, plan.fastchess.args)
  assert.deepEqual(log.bin, plan.bin)
  assert(freeze.time <= log.start && log.start <= log.observed && log.observed <= log.end)
  assert.equal(new Set([log.pid, ...log.processes.map(p => p.pid)]).size, 3)
  for (const role of roles)
    assert.equal(log.processes.find(p => p.role === role).hash, plan.bin[role])
  // Il lettore condiviso controlla le opzioni e tutti i totali UCI. Non
  // accede alle partite del pilota.
  const trace = { ...engineTrace(load(path, log, 'arbitro.log.gz')), cursor: 0 }
  assert.deepEqual(trace.starts.toSorted(), names)
  const rows = load(path, log, 'eventi.jsonl.gz').trim().split('\n').map(s => JSON.parse(s))
  const games = load(path, log, 'partite.pgn').trim().split(/\n\n(?=\[Event ")/)
  const output = load(path, log, 'stdout.log.gz')
  const stderr = load(path, log, 'stderr.log.gz')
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
  assert.equal(start.version, 'alpha 1.8.3')
  assert(start.total_games === 2 * plan.rounds && !start.resumed && start.games_played === 0 &&
    start.concurrency === 1 && start.sprt === Boolean(plan.sprt) && start.variant === 'standard')
  assert(games.length > 0 && games.length <= 2 * plan.rounds && games.length % 2 === 0, 'Serie incompleta')
  const checked = games.map((pgn, i) => {
    try { return game(pgn, i + 1, book, events, trace, plan.id) }
    catch (error) { throw new Error('Partita ' + (i + 1) + ', controllo non superato', { cause: error }) }
  })
  const end = events.next('tournament_finished')
  assert.equal(events.cursor, rows.length)
  assert.equal(trace.cursor, trace.searches.length)
  const audit = { head: log.head, start: log.start, end: log.end, wallMs: log.durationMs,
    stop: end.reason, moves: trace.cursor, starts: trace.starts, warnings: trace.warnings,
    stderr, minMs: Math.min(...checked.map(g => g.minMs)) }
  return { games: checked, audit, output }
}
