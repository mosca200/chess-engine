import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { hash } from '../../../build-tools/provenienza.mjs'
import { Chess } from '../../../qualita/base.mjs'
import { parsePgn } from '../../../passati/partite.mjs'
import { checkEnd } from '../../../selezione/partite.mjs'
import { names, plan, roles } from '../../../esterno/base.mjs'
import { parseUnique } from '../../../banco/json.mjs'
import { authors } from '../../../duello/flussi-uci.mjs'
import { droppedReply, timeoutTrace } from './uci-diagnosi.mjs'

const draw = '1/2-1/2'

function load(path, log, name) {
  const file = path(name)
  assert.equal(hash(file), log.files[name].stored)
  const data = name.endsWith('.gz') ? gunzipSync(readFileSync(file)) : readFileSync(file)
  assert.equal(createHash('sha256').update(data).digest('hex'), log.files[name].original)
  return data.toString('utf8').replaceAll('\r\n', '\n')
}

// Rilettura diagnostica di duello/flussi-partite.mjs, esclusivamente
// per i flussi 6 e 7 con una perdita per tempo nella seconda partita.
// Anche dopo il riscontro di ogni semimossa la prova rimane invalida.
function game(pgn, id, book, events, trace, event) {
  const { tags, moves } = parsePgn(pgn)
  const board = new Chess()
  const opening = Math.ceil(id / 2)
  const prefix = book[opening - 1].moves
  assert.equal(tags.Event, event)
  assert.equal(tags.Site, 'Locale')
  assert(!tags.SetUp && !tags.FEN)
  assert.equal(tags.PlyCount, String(moves.length))
  assert(moves.length > prefix.length)
  assert.deepEqual([tags.EngineWhiteAuthor, tags.EngineBlackAuthor], [authors[tags.White], authors[tags.Black]])
  assert.equal(tags.GameId, String(id))
  assert.equal(tags.Round, String(opening))
  assert.equal(tags.TimeControl, '2+0.02')
  const timeout = id === 2 ? trace.incident : null
  assert.equal(tags.Termination, timeout ? 'time forfeit' : 'normal')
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
      const late = timeout?.recorded && j + 1 === timeout.ply
      if (late) {
        assert.equal(e.fen, undefined)
        assert.deepEqual([move.lan, e.engine, e.side], ['c7d8', 'Andrea', 'black'])
        assert.equal(j + 1, moves.length)
      } else if (e.fen !== board.fen()) assert.equal(new Chess(e.fen).fen(), board.fen())
      const search = trace.searches[trace.cursor++]
      assert.equal(search.name, e.engine)
      assert.equal(search.game, id)
      if (search.warning) pvWarnings.push(j + 1)
      if (search.name === 'Andrea')
        trace.counters.push({ localId: id, opening: book[opening - 1].n, ply: j + 1, ...search.counters })
      assert.equal(search.position, 'position startpos moves ' + history.join(' '))
      assert.equal(search.go, 'go wtime ' + w + ' btime ' + b + ' winc 20 binc 20')
      assert.equal(search.move, e.move)
      const clock = note.match(/\btl=(-?\d+(?:\.\d+)?)s\b/)
      assert(clock, 'Orologio mancante')
      const tl = Math.round(+clock[1] * 1000)
      assert.equal(fromWhite ? e.btime : e.wtime, fromWhite ? b : w)
      assert(Number.isInteger(e.time_ms) && e.time_ms >= 0)
      if (late) {
        // Il PGN registra il residuo negativo prima dell'incremento.
        // L'evento registra 0 per il Nero e non fornisce la FEN.
        assert.deepEqual([w, b, e.time_ms, e.btime], [216, 341, 1206, 0])
        assert.equal(tl, b - e.time_ms)
        assert.equal(tl, -timeout.overrunMs)
        assert.equal(search.counters.last, e.nodes)
        assert.equal(search.counters.depth, e.depth)
      } else {
        assert.equal(tl, fromWhite ? e.wtime : e.btime)
        assert.equal(tl, (fromWhite ? w : b) + 20 - e.time_ms)
        assert(tl > 0)
      }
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
  assert.equal(end.termination, timeout ? 'time_forfeit' : tags.Termination)
  assert.equal(end.result, tags.Result)
  assert(moves.at(-1).note.endsWith(end.reason))
  if (timeout) {
    assert.equal(end.reason, timeout.side + ' loses on time (' + timeout.overrunMs + 'ms overrun)')
    assert.equal(end.result, timeout.result)
    assert.equal(tags[timeout.side], timeout.engine)
    assert.equal(board.isGameOver(), false)
    if (!timeout.recorded) droppedReply(trace, history, board, w, b)
  }
  const [result, reason] = timeout ? [timeout.result, 'tempo'] : checkEnd(board, end.reason)
  assert.equal(tags.Result, result)
  const white = tags.White === 'Andrea'
  const points = result === draw ? 0.5 : Number(white === (result === '1-0'))
  assert.match(tags.GameDuration, /^\d{2}:\d{2}:\d{2}$/)
  const durationMs = 1000 * tags.GameDuration.split(':').reduce((s, part) => s * 60 + Number(part), 0)
  return { id, opening, white, points, result, reason, reported: end.reason, timeForfeit: Boolean(timeout),
    start: tags.GameStartTime, end: tags.GameEndTime, ecoTag: tags.ECO, pvWarnings,
    plies: moves.length, durationMs, usedMs, minMs, final: board.fen() }
}

// Oltre al replay di selezione/partite, confronta stdout partita per partita
// e ricalcola ogni riepilogo cumulativo dopo due coppie, come in P04-04.
function checkReports(output, games, trace) {
  const lines = output.trimEnd().split('\n')
  assert(!/^(?:LLR:|Error|Fatal)/im.test(output))
  // L'avviso previsto di Stockfish è verificato contro PV e bestmove,
  // poi riscontrato in uscita nell'ordine delle ricerche.
  const warnings = lines.filter(s => /^Warning/i.test(s))
  assert.deepEqual(warnings, trace.warnings.map(i =>
    'Warning; Bestmove does not match beginning of last PV - move ' + trace.searches[i - 1].move + ' from Stockfish'))
  assert.equal(lines.filter(s => s === 'Finished match').length, 1)
  const reports = lines.filter(s => /^(?:Started game |Finished game |Games: |Ptnml\(0-2\): )/.test(s))
  const penta = [0, 0, 0, 0, 0]
  let wins = 0, losses = 0, draws = 0, cursor = 0, summaries = 0
  for (const [i, g] of games.entries()) {
    const vs = '(' + (g.white ? names : names.toReversed()).join(' vs ') + ')'
    assert.equal(reports[cursor++], 'Started game ' + g.id + ' of ' + games.length + ' ' + vs)
    assert.equal(reports[cursor++], 'Finished game ' + g.id + ' ' + vs + ': ' + g.result + ' {' + g.reported + '}')
    if (g.points === 1) wins++
    else if (g.points === 0) losses++
    else { assert.equal(g.points, 0.5); draws++ }
    if (i % 2) penta[2 * (g.points + games[i - 1].points)]++
    if ((i + 1) % 4) continue
    const m = reports[cursor++].match(/^Games: (\d+), Wins: (\d+), Losses: (\d+), Draws: (\d+), Points: ([\d.]+) /)
    assert.deepEqual(m.slice(1).map(Number), [i + 1, wins, losses, draws, wins + draws / 2])
    assert.deepEqual(JSON.parse(reports[cursor++].match(/^Ptnml\(0-2\): (\[[^\]]+\])/)[1]), penta)
    summaries++
  }
  assert.equal(cursor, reports.length)
  return summaries
}

export function replayInvalid(book, log, event, path) {
  const raw = load(path, log, 'arbitro.log.gz')
  assert.deepEqual([...raw.matchAll(/Setting seed to: (\d+)$/gm)].map(m => m[1]), ['52602'])
  for (const role of roles) {
    const pid = log.processes.find(p => p.role === role).pid
    assert(raw.includes('Process destructor called for ' + names[roles.indexOf(role)] + ' with pid ' + pid))
  }
  assert.deepEqual([...raw.matchAll(/terminated with status: (.+)$/gm)].map(m => m[1]), ['0', '0'])
  const trace = timeoutTrace(raw, log, book[0].n)
  const rows = load(path, log, 'eventi.jsonl.gz').trim().split('\n').map((s, i) => parseUnique(s, 'evento ' + i))
  const games = load(path, log, 'partite.pgn').trim().split(/\n\n(?=\[Event ")/)
  const output = load(path, log, 'stdout.log.gz')
  assert.equal(load(path, log, 'stderr.log.gz'), '')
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
  assert.deepEqual([start.type, start.pgn, start.thinking], ['roundrobin', 'partite.pgn', false])
  assert.equal(start.version, 'alpha 1.8.3')
  assert(start.total_games === 2 * book.length && !start.resumed && start.games_played === 0 &&
    start.concurrency === 1 && start.sprt === false && start.variant === 'standard')
  assert(games.length === 2 * book.length, 'Serie incompleta')
  const checked = games.map((pgn, i) => {
    try { return game(pgn, i + 1, book, events, trace, event) }
    catch (error) { throw new Error('Partita ' + (i + 1) + ', controllo non superato', { cause: error }) }
  })
  const end = events.next('tournament_finished')
  assert.equal(events.cursor, rows.length)
  assert.equal(trace.cursor, trace.searches.length)
  assert.equal(end.reason, 'completed')
  assert.equal(end.resumable, false)
  const mismatch = checked.reduce((sum, g) => sum + g.pvWarnings.length, 0)
  assert.equal(mismatch, trace.warnings.length)
  const differentTags = checked.filter(g => g.ecoTag !== book[g.opening - 1].eco)
    .map(g => ({ id: g.id, planned: book[g.opening - 1].eco, tag: g.ecoTag }))
  const audit = { uci: trace.engines, head: log.head, differentTags, start: log.start, end: log.end,
    wallMs: log.durationMs, stop: end.reason, invalid: true, searches: trace.cursor,
    moves: trace.cursor - Number(!trace.incident.recorded), starts: trace.starts, pvWarnings: mismatch,
    minMs: Math.min(...checked.map(g => g.minMs)), summaries: checkReports(output, checked, trace),
    reasons: Object.fromEntries(Object.entries(Object.groupBy(checked, g => g.reason))
      .map(([reason, group]) => [reason, group.length])) }
  assert.equal(audit.searches, audit.uci.Andrea.moves + audit.uci.Stockfish.moves)
  assert.equal(trace.counters.length, audit.uci.Andrea.moves)
  assert(audit.wallMs > 0)
  assert.equal(audit.minMs === 0, trace.incident.recorded)
  audit.plies = checked.reduce((sum, g) => sum + g.plies, 0)
  audit.bookPlies = 2 * book.reduce((sum, r) => sum + r.moves.length, 0)
  assert.equal(audit.plies, audit.bookPlies + audit.moves)
  return { games: checked, audit, counters: trace.counters, incident: trace.incident }
}
