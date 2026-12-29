import assert from 'node:assert/strict'
import { engineTrace } from '../../../duello/flussi-uci.mjs'

// Riscontro a consuntivo dei due sforamenti. Nessuna chiamata a questo
// modulo può trasformare un timeout in un esito valido per l'esperimento.
export function timeoutTrace(raw, log, opening) {
  const { instance, version } = log
  assert([6, 7].includes(instance) && version === 'scudo')
  const recorded = instance === 6
  const localId = 2, id = 48 * (instance - 1) + localId
  assert.equal(opening, recorded ? 3 : 4)
  const expected = recorded
    ? { engine: 'Andrea', side: 'Black', overrunMs: 865, ply: 190, move: 'c7d8', result: '1-0' }
    : { engine: 'Stockfish', side: 'White', overrunMs: 1212, ply: 127, move: 'b4e1', result: '0-1' }

  // L'avviso e lo stop supplementare sono riconosciuti qui e conservati
  // nell'incidente. Il parser originale riceve tutte le altre righe, comprese
  // tutte le ricerche, anche quella di Stockfish rimasta senza mossa nel PGN.
  const lines = raw.split('\n')
  const indexes = lines.flatMap((s, i) => s.includes('loses on time by ') ? [i] : [])
  assert.equal(indexes.length, 1)
  const at = indexes[0], warning = lines[at], stop = lines[at + 1]
  assert.match(warning, /^\[WARN +\] \[\d\d:\d\d:\d\d\.\d{6}\] < +2> fastchess --- Engine /)
  assert(warning.endsWith('Engine ' + expected.engine + ' loses on time by ' + expected.overrunMs + 'ms'))
  assert.match(stop, /^\[Engine\] \[\d\d:\d\d:\d\d\.\d{6}\] < +2> +\w+ <--- stop$/)
  assert(stop.endsWith(' ' + expected.engine + ' <--- stop'))
  assert(lines[at + 2].endsWith('Game 2 between Stockfish and Andrea finished'))
  assert(lines[at + 3].endsWith('Game 2 finished with result ' + expected.result))
  assert.deepEqual([...raw.matchAll(/--- +Timeouts: (\d+)$/gm)].map(m => m[1]), ['1'])
  const trace = engineTrace(lines.filter((_, i) => i !== at && i !== at + 1).join('\n'), 24)
  const last = trace.searches.filter(s => s.game === 2).at(-1)
  assert.equal(last.name, expected.engine)
  assert.equal(last.move, expected.move)
  const incident = { invalid: true, instance, version, id, localId, opening, ...expected, recorded, warning, stop }
  return { ...trace, incident, cursor: 0, counters: [] }
}

export function droppedReply(trace, history, board, w, b) {
  const s = trace.searches[trace.cursor++]
  assert.equal(s.name, 'Stockfish')
  assert.equal(s.game, 2)
  assert.equal(s.position, 'position startpos moves ' + history.join(' '))
  assert.deepEqual([w, b], [217, 515])
  assert.equal(s.go, 'go wtime 217 btime 515 winc 20 binc 20')
  assert.equal(s.move, 'b4e1')
  assert.equal(s.warning, undefined)
  assert.equal(history.length, 126)
  assert(board.moves({ verbose: true }).some(move => move.lan === s.move))
  assert.equal(board.turn(), 'w')
}
