import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { hash } from '../build-tools/provenienza.mjs'
import { Chess } from '../qualita/base.mjs'
import { parsePgn } from '../passati/partite.mjs'
import { checkEnd } from '../selezione/partite.mjs'
import { names, path, plan, read, roles } from './base.mjs'
import { engineTrace } from './uci.mjs'

const draw = '1/2-1/2'

function load(log, name) {
  const file = path(name)
  assert.equal(hash(file), log.files[name].stored)
  const data = name.endsWith('.gz') ? gunzipSync(readFileSync(file)) : readFileSync(file)
  assert.equal(createHash('sha256').update(data).digest('hex'), log.files[name].original)
  return data.toString('utf8').replaceAll('\r\n', '\n')
}

// Replay come in selezione/partite.mjs, qui con identità distinte negli
// header, un registro per motore e una coppia per ogni riga programmata.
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
  assert.deepEqual([tags.EngineWhiteName, tags.EngineBlackName],
    [tags.White, tags.Black].map(name => plan.names[name.toLowerCase()]))
  const start = events.next('game_started', id)
  assert.equal(start.start_fen, board.fen())
  assert.equal(start.round, opening)
  assert.deepEqual(start.opening, prefix)
  assert.deepEqual([start.white, start.black], [tags.White, tags.Black])
  assert.equal(start.white_tc, tags.TimeControl)
  assert.equal(start.black_tc, tags.TimeControl)
  assert.deepEqual([start.wtime, start.btime], [2020, 2020])
  let w = start.wtime, b = start.btime, minMs = Math.min(w, b), usedMs = 0
  const history = [], pvWarnings = []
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
      assert.equal(search.game, id)
      if (search.warning) pvWarnings.push(j + 1)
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
  const white = tags.White === 'Andrea'
  const points = result === draw ? 0.5 : Number(white === (result === '1-0'))
  assert.match(tags.GameDuration, /^\d{2}:\d{2}:\d{2}$/)
  const durationMs = 1000 * tags.GameDuration.split(':').reduce((s, part) => s * 60 + Number(part), 0)
  return { id, opening, white, points, result, reason, reported: end.reason,
    start: tags.GameStartTime, end: tags.GameEndTime, ecoTag: tags.ECO, pvWarnings,
    plies: moves.length, durationMs, usedMs, minMs, final: board.fen() }
}

function checkLoad(log) {
  assert.equal(hash(path('carico.json')), log.load)
  const rows = read('carico.json')
  assert.deepEqual(log.monitorErrors, [])
  assert.equal(log.processes.length, 3)
  assert.equal(log.processes.find(p => p.role === 'fastchess').pid, log.pid)
  assert.equal(log.processes.find(p => p.role === 'fastchess').hash, plan.fastchess.exe)
  const active = log.processes.map(({ hash, ...p }) => p)
  for (const p of active) assert.equal(p.priority, 'Normal')
  assert.deepEqual(rows.find(r => r.to === log.observed).ours, active)
  assert(rows[1].to <= log.start && rows.at(-1).to >= log.end)
  for (const [i, row] of rows.entries()) {
    if (i) assert.equal(row.from, rows[i - 1].to)
    assert(row.to > row.from)
    if (i < 2) assert(!row.flags.length && !row.ours.length)
    else if (row.to < log.end) assert.deepEqual(row.ours, active)
  }
  return { samples: rows.length, maxTotal: Math.max(...rows.map(r => r.total)),
    maxOther: Math.max(...rows.map(r => r.max)), maxChess: Math.max(...rows.map(r => r.chess)),
    maxUnknown: Math.max(...rows.map(r => r.unknown)), flags: rows.filter(r => r.flags.length) }
}

export function verifySeries(book) {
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
  const loadAudit = checkLoad(log)
  const raw = load(log, 'arbitro.log.gz')
  for (const role of roles) {
    const pid = log.processes.find(p => p.role === role).pid
    assert(raw.includes('Process destructor called for ' + names[roles.indexOf(role)] + ' with pid ' + pid))
  }
  assert.equal((raw.match(/terminated with status: 0$/gm) ?? []).length, 2)
  const trace = { ...engineTrace(raw), cursor: 0 }
  assert.deepEqual(trace.starts.toSorted(), names)
  const rows = load(log, 'eventi.jsonl.gz').trim().split('\n').map(s => JSON.parse(s))
  const games = load(log, 'partite.pgn').trim().split(/\n\n(?=\[Event ")/)
  const output = load(log, 'stdout.log.gz')
  const stderr = load(log, 'stderr.log.gz')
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
    start.concurrency === 1 && start.sprt === false && start.variant === 'standard')
  assert(games.length === 2 * plan.rounds, 'Serie incompleta')
  const checked = games.map((pgn, i) => {
    try { return game(pgn, i + 1, book, events, trace, plan.id) }
    catch (error) { throw new Error('Partita ' + (i + 1) + ', controllo non superato', { cause: error }) }
  })
  const end = events.next('tournament_finished')
  assert.equal(events.cursor, rows.length)
  assert.equal(trace.cursor, trace.searches.length)
  assert.equal(end.reason, 'completed')
  const mismatch = checked.reduce((sum, g) => sum + g.pvWarnings.length, 0)
  assert.equal(mismatch, trace.warnings.length)
  const differentTags = checked.filter(g => g.ecoTag !== book[g.opening - 1].eco)
    .map(g => ({ id: g.id, planned: book[g.opening - 1].eco, tag: g.ecoTag }))
  const audit = { load: loadAudit, uci: trace.engines, head: log.head, differentTags,
    start: log.start, end: log.end, wallMs: log.durationMs,
    stop: end.reason, moves: trace.cursor, starts: trace.starts, pvWarnings: mismatch,
    stderr, minMs: Math.min(...checked.map(g => g.minMs)) }
  return { games: checked, audit, output }
}
