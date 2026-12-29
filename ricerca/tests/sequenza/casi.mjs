import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { hash, root } from '../../build-tools/provenienza.mjs'
import { join } from 'node:path'

const requireLab = createRequire(new URL('../../../laboratorio/tattica/package.json', import.meta.url))
const { Chess } = requireLab('chess.js')
assert.equal(requireLab('chess.js/package.json').version, '1.4.0')

export const sample = 'runs/P01-01-suite/generatore.jsonl'
export const seed = 51002
const start = new Chess().fen()
const cycle = 'g1f3 g8f6 f3g1 f6g8'
const targeted = [
  ['inizio', start],
  ['inchiodatura', 'k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1'],
  ['evasione', '7k/7R/6K1/8/8/8/8/8 b - - 0 1'],
  ['doppio', 'k3r3/8/8/8/1b6/8/8/4K2R w - - 0 1'],
  ['transito', '4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1'],
  ['ep-legale', 'k7/8/8/3pP3/4K3/8/8/8 w - d6 0 2'],
  ['ep-legale-senza', 'k7/8/8/3pP3/4K3/8/8/8 w - - 0 2'],
  ['ep-inchiodato', 'k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 2'],
  ['ep-inchiodato-senza', 'k3r3/8/8/3pP3/8/8/8/4K3 w - - 0 2'],
  ['ep-spinta', start, 'e2e4'],
  ['ep-spinta-senza', 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'],
  ['promozioni', '1r5k/P7/8/8/8/8/8/7K w - - 0 1'],
  ['stallo', '7k/5K2/6Q1/8/8/8/8/8 b - - 0 1'],
  ['forzata', '8/8/8/8/8/8/r1k5/K7 w - - 0 2'],
  ['muro', '7k/8/8/p1p1p1p1/P1P1P1P1/8/8/K7 w - - 0 1'],
  ['pre-triplice', start, cycle + ' g1f3 g8f6 f3g1'],
  ['triplice', start, cycle + ' ' + cycle],
  ['senza-storia', start.replace('0 1', '8 5')],
  ['quintupla', start, Array(4).fill(cycle).join(' ')],
  ['prima-50', '7k/8/8/8/8/8/P7/R3K3 w - - 99 51'],
  ['prima-75', '7k/8/8/8/8/8/8/R3K3 w - - 149 76'],
  ['matto-75', '7k/8/5KQ1/8/8/8/8/8 w - - 149 76', 'g6g7']
]

// Board conserva la casa di ogni doppia spinta. chess.js può ometterla
// anche con forceEnpassantSquare se manca il pedone avversario adiacente.
function after(board, move) {
  const fields = board.fen().split(' ')
  fields[3] = move.isBigPawn() ? move.from[0] + (move.color === 'w' ? '3' : '6') : '-'
  return fields.join(' ')
}

const key = fen => fen.split(' ').slice(0, 4).join(' ')
export function cases() {
  const result = []
  for (const [id, fen, prefix = ''] of targeted) {
    const board = new Chess(fen)
    let target = fen
    if (prefix) for (const move of prefix.split(' ')) target = after(board, board.move(move))
    result.push({ id, fen, prefix, target })
  }

  const file = join(root, sample)
  assert.equal(hash(file), 'a6b36553b82e530722190c50759530296d5ba57b292f1e1db97553b076262be6', sample)
  const rows = readFileSync(file, 'utf8').trimEnd().split('\n')
  assert.equal(rows.length, 1024)
  for (const [i, row] of rows.entries()) {
    const { fen } = JSON.parse(row) // Il campo moves è già ordinato.
    result.push({ id: 'fen/' + (i + 1), fen, prefix: '', target: fen })
  }

  const seen = new Set(result.map(t => key(t.target)))
  const counts = { w: 0, b: 0 }
  let state = seed
  for (let game = 1; game <= 64 && counts.w + counts.b < 576; game++) {
    const board = new Chess()
    const moves = []
    for (let ply = 1; ply <= 48 && !board.isGameOver(); ply++) {
      const legal = board.moves()
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      const move = board.move(legal[Math.floor(legal.length * state / 2 ** 32)])
      moves.push(move.lan)
      const target = after(board, move)
      if (counts[board.turn()] >= 288 || seen.has(key(target))) continue
      seen.add(key(target))
      counts[board.turn()]++
      result.push({ id: 'storia/' + game + '/' + ply, fen: start, prefix: moves.join(' '), target })
    }
  }
  assert.deepEqual(counts, { w: 288, b: 288 })
  return result
}

// Questo secondo oracolo confronta solo l'insieme, su copie. La distinzione
// fra cattura normale ed en passant è esplicita in chess.js 1.4.0.
export function checkSet(test, snapshot) {
  const board = new Chess(test.target)
  const legal = board.moves({ verbose: true })
  const expected = legal.map(m => m.lan + (m.isCapture() || m.isEnPassant() ? '*' : ''))
  const names = snapshot.moves.map(s => s.replace(/\*$/, ''))
  assert.equal(new Set(names).size, names.length, 'Duplicato ' + test.id)
  assert.deepEqual(snapshot.moves.toSorted(), expected.toSorted(), 'Insieme chess.js ' + test.id)
  assert.equal(snapshot.state.check, board.inCheck(), 'Scacco ' + test.id)
  if (!legal.length) assert.equal(snapshot.state.result, board.inCheck() ? 'Mate' : 'Stalemate', test.id)
}
