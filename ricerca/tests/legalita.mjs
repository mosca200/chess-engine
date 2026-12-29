// Confronto mirato P01-03, prima e dopo l'intervento su Board::legal().
import assert from 'node:assert/strict'
import { realpathSync } from 'node:fs'
import { join } from 'node:path'
import { hash, root } from '../build-tools/provenienza.mjs'
import { checkSet } from './sequenza/casi.mjs'
import { compare } from './sequenza/confronto.mjs'
import { readCases } from './sequenza/lettura.mjs'

const old = process.argv[2]
assert(old, 'Specificare regole.exe del riferimento 4af6f52')
const current = join(root, 'build/regole.exe')
assert.notEqual(realpathSync(old), realpathSync(current), 'Servono due copie separate')
assert.equal(hash(old), '9982100f49adc115c16fa4ac17c0bbb40af06ab0dd07076ab555a7276ed9b0c7')
console.log('regole --sequenza, old', hash(old), 'in prova', hash(current))

const positions = [
  ['pedone', 'k3r3/8/3p4/4P3/8/8/8/4K3 w - - 0 1'],
  ['promozione', '3b1r1k/4P3/8/8/7K/8/8/8 w - - 0 1'],
  ['ep-scoperta', 'k7/8/8/r4pPK/8/8/8/8 w - f6 0 2'],
  ['ep-schermo', 'k7/8/8/r3PpPK/8/8/8/8 w - f6 0 2'],
  ['due-inchiodature', 'k3r3/8/8/8/7b/8/4RN2/4K3 w - - 0 1'],
  ['evasione', 'k7/8/8/8/1b6/8/8/4K2R w K - 0 1'],
  ['ep-doppio', 'k7/8/8/4PpP1/8/8/8/4K3 w - f6 0 2']
]

const mirror = text => text.replace(/[1-8]/g, r => String(9 - Number(r)))
const swap = text => text.replace(/[a-z]/gi, c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())
function reflect(fen) {
  const [board, turn, rights, ep, half, full] = fen.split(' ')
  return [swap(board.split('/').reverse().join('/')), turn === 'w' ? 'b' : 'w',
    swap(rights), mirror(ep), half, full].join(' ')
}

function targeted(id, moves, check) {
  const from = sq => moves.filter(m => m.startsWith(sq))
  assert.equal(check, id === 'evasione', id)
  switch (id) {
    case 'pedone':
      assert.deepEqual(from('e5'), ['e5e6'])
      break
    case 'promozione':
      assert.deepEqual(from('e7'), ['e7d8q*', 'e7d8r*', 'e7d8b*', 'e7d8n*'])
      break
    case 'ep-scoperta':
      assert(!moves.includes('g5f6*'))
      break
    case 'ep-schermo':
      assert(moves.includes('g5f6*'))
      break
    case 'due-inchiodature':
      assert.deepEqual(from('f2'), [])
      assert.deepEqual(from('e2'), ['e2e3', 'e2e4', 'e2e5', 'e2e6', 'e2e7', 'e2e8*'])
      break
    case 'evasione':
      assert(moves.length && moves.every(m => m.startsWith('e1')) && !moves.includes('e1g1'))
      break
    case 'ep-doppio':
      assert(moves.includes('e5f6*') && moves.includes('g5f6*'))
      break
    default: assert.fail(id)
  }
}

const cases = positions.flatMap(([id, original]) => {
  assert.equal(reflect(reflect(original)), original)
  return [original, reflect(original)].map(fen => ({
    id: id + '/' + fen.split(' ')[1], fen, prefix: '', target: fen
  }))
})
const reference = [...readCases(old, cases)]
let checked = 0, moves = 0, captures = 0, replies = 0
for (const { test, actual } of readCases(current, cases)) {
  const { test: input, actual: ref } = reference[checked++]
  assert.deepEqual(test, input)
  const expected = { parent: ref.first, children: ref.branches.map(b => b.made) }
  compare(test, expected, actual)
  assert.equal(actual.first.state.fen, test.fen)
  checkSet(test, actual.first)
  const list = actual.first.moves
  const [id, turn] = test.id.split('/')
  // La riflessione riguarda solo le condizioni mirate. Per l'ordine vale
  // sempre la lista originale del riferimento sulla FEN effettiva.
  targeted(id, turn === 'w' ? list : list.map(mirror), actual.first.state.check)
  for (const [i, { made }] of actual.branches.entries()) {
    checkSet({ id: test.id + ' ' + list[i], target: made.state.fen }, made)
    replies += made.moves.length
  }
  moves += list.length
  captures += list.filter(m => m.endsWith('*')).length
  console.log(test.id, '|', test.fen, '|', list.join(' '))
}
assert.equal(checked, 14)
console.log('OK casi', checked, 'mosse', moves, 'catture', captures, 'risposte', replies, 'differenze 0')
