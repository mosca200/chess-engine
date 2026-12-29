// Diagnosi a posteriori sulle sole sconfitte. Nessuna valutazione di motore.
// Si conserva la storia anche negli sviluppi alternativi per le ripetizioni.
import assert from 'node:assert/strict'
import { Chess } from '../qualita/base.mjs'
import { parsePgn } from '../passati/partite.mjs'
import { path, read, text } from './base.mjs'

function after(board, san, predicate) {
  board.move(san, { strict: true })
  try { return predicate(board) } finally { board.undo() }
}

function mateInOne(board) {
  return !board.isGameOver() && board.moves().some(s => s.endsWith('#'))
}

// Tocca al difensore. Il matto al tratto successivo deve essere possibile
// contro ogni sua risposta legale, comprese le eventuali interposizioni.
function noDefense(board) {
  return !board.isGameOver() && board.moves().every(m => after(board, m, mateInOne))
}

function mateWithinTwo(board) {
  if (board.isGameOver()) return false
  const moves = board.moves()
  if (moves.some(s => s.endsWith('#'))) return true
  // Gli scacchi si provano prima per velocità. Anche i tratti quieti contano.
  moves.sort((a, b) => Number(b.endsWith('+')) - Number(a.endsWith('+')))
  return moves.some(m => after(board, m, noDefense))
}

const report = read('risultati.json')
const pgn = text(path('partite.pgn')).replaceAll('\r', '').trim().split(/\n\n(?=\[Event ")/)
assert.equal(pgn.length, report.n)
const cases = []
let forced = 0, single = 0
for (const g of report.games) {
  if (g.points !== 0) continue
  const { tags, moves } = parsePgn(pgn[g.id - 1])
  const board = new Chess()
  assert.equal(+tags.GameId, g.id)
  for (const { san } of moves) board.move(san, { strict: true })
  assert(board.isCheckmate() && board.turn() === (g.white ? 'w' : 'b'))
  const tail = moves.slice(-4).map(m => m.san)
  assert.equal(board.undo().san, tail[3])
  assert.equal(board.undo().san, tail[2])
  assert(noDefense(board))
  forced++
  single += Number(board.moves().length === 1)
  const replies = board.moves()
  assert.equal(board.undo().san, tail[1])
  assert.equal(board.undo().san, tail[0])
  assert.notEqual(moves.at(-4).note, 'book')
  const alternatives = board.moves().filter(s => s !== tail[0])
  const escapes = alternatives.filter(s => !after(board, s, mateWithinTwo))
  if (escapes.length) cases.push({ id: g.id, fen: board.fen(), tail, replies,
    alternatives: alternatives.length, escapes })
}
console.log('Sconfitte con matto inevitabile all’ultima decisione', forced, 'con mossa unica', single)
console.log('Decisione precedente, difese contro matto entro due mosse', JSON.stringify(cases, null, 2))
assert.equal(forced, report.losses)
assert.deepEqual(cases.map(p => p.id), [4, 122, 129])
for (const [i, s] of ['Qd5', 'Qf6', 'Qxh5'].entries()) assert(cases[i].escapes.includes(s))
