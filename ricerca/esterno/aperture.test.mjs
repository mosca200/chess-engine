import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from '../qualita/base.mjs'
import { catalog } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { plan, roles, names, path, text } from './base.mjs'
import { rotate, schedule } from './aperture.mjs'

test('rotazione in ordine di comparsa, salto degli scarti e code esaurite', () => {
  const input = [...'BXABXCAB'].map((eco, id) => ({ eco, id }))
  const ids = rotate(input, r => [0, 1, 4].includes(r.id) ? null : r, 5).map(r => r.id)
  assert.deepEqual(ids, [3, 2, 5, 7, 6])
})

test('ordine motori, opzioni separate e confronto fisso', () => {
  const args = [...plan.fastchess.args]
  for (const [i, role] of roles.entries()) {
    assert.deepEqual(args.splice(0, 7), ['-engine', 'cmd=' + role + '.exe', 'name=' + names[i],
      ...plan.options[role].map(o => 'option.' + o)])
  }
  assert.deepEqual(args.splice(0, 8), ['-each', 'tc=2+0.02', '-rounds', '96', '-games', '2', '-concurrency', '1'])
  assert.deepEqual(args.splice(0, 4), ['-openings', 'file=aperture.pgn', 'format=pgn', 'order=sequential'])
  assert(!args.some(a => /sprt|ponder|tablebase|resign|draw|option\./i.test(a)))
  assert.equal(args[args.indexOf('-event') + 1], 'P04-05')
  assert(text(path('identita.log')).includes('EvalFile type string default ' + plan.stockfish.network))
})

test('sei blocchi completi, righe esatte, radici non terminali e disgiunte dai prefissi', () => {
  const { book, excluded, separation } = schedule()
  const index = catalog(), roots = new Set(), intermediate = new Set()
  assert.equal(separation.stats.orbits, 176523)
  assert.equal(separation.overlap, 0)
  assert.equal(book.length, 96)
  for (let block = 1; block <= 6; block++) {
    const rows = book.filter(p => p.block === block)
    assert.deepEqual(rows.map(p => p.family).sort(), plan.families)
  }
  for (const [i, row] of book.entries()) {
    assert.equal(row.n, i + 1)
    assert.notEqual(row.family, book[i - 1]?.family)
    const source = index.get(row.san.join(' '))
    for (const key of Object.keys(source)) assert.deepEqual(row[key], source[key])
    assert(!excluded.codes.includes(row.eco))
    assert(row.moves.length >= 8 && row.moves.length <= 22)
    const board = new Chess()
    board.loadPgn(row.pgn + ' *', { strict: true })
    assert(!board.isGameOver())
    assert.equal(board.fen(), row.fen)
    roots.add(keys(row.fen).orbit)
    for (const m of board.history({ verbose: true })) intermediate.add(keys(m.before).orbit)
  }
  assert.equal(roots.size, 96)
  assert.equal(roots.intersection(intermediate).size, 0)
  assert.equal(new Set(book.map(p => p.eco)).size, 85)
})
