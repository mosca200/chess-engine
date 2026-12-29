import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Chess } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { plan } from './base.mjs'
import { catalog, longest, schedule } from './aperture.mjs'

test('il prefisso più lungo prevale anche se cambia famiglia', () => {
  const index = catalog()
  assert.equal(longest(index, ['e4', 'a5']).family, 'waredefense')
  assert.equal(longest(index, ['e4', 'a5', 'd4', 'Nc6', 'Nf3']).name, 'Ware Defense: Snagglepuss Defense')
  assert.equal(longest(index, ['d4', 'Nf6', 'Nf3', 'Ne4']).family, 'dorydefense')
  assert.equal(longest(index, ['d4', 'Nf6']).family, 'indiandefense')
  assert.equal(longest(index, ['g3', 'h5']).family, 'laskersimulspecial')
})

test('blocchi, separazione, catalogo intero e replay indipendente delle 288 linee', () => {
  const { book, separation: s } = schedule()
  assert.deepEqual([s.unique, s.overlap, s.consecutive, s.stats.trainingLines], [288, 0, 0, 16000])
  assert.equal(s.stats.orbits, 65240)
  assert.equal(s.stats.sources.find(r => r.file.endsWith('P04-02/aperture.pgn')).openings, 320)
  assert.equal(s.reserved.length, 90)
  const rows = [...catalog().values()]
  const finals = new Set(), inner = new Set()
  for (let i = 0; i < 288; i += 12)
    assert.deepEqual(book.slice(i, i + 12).map(p => p.family).sort(), plan.families.toSorted())
  for (const [i, row] of book.entries()) {
    assert.equal(row.n, i + 1)
    assert.equal(row.block, 1 + Math.floor(i / 12))
    assert(!s.reserved.includes(row.family))
    assert.notEqual(book[i - 1]?.family, row.family)
    const board = new Chess()
    board.loadPgn(row.pgn, { strict: true })
    assert(!board.isGameOver())
    assert.equal(board.fen(), row.fen)
    const san = board.history()
    assert(san.length >= 10 && san.length <= 14)
    assert.deepEqual(san, [...row.prefix.san, ...row.added])
    const matches = rows.filter(p => p.san.every((move, j) => move === san[j]))
    assert.deepEqual(matches.sort((a, b) => b.san.length - a.san.length)[0], row.prefix)
    assert.equal(row.prefix.family, row.family)
    const moves = board.history({ verbose: true })
    assert.deepEqual(moves.map(m => m.lan), row.moves)
    const orbit = keys(board.fen()).orbit
    assert.equal(row.orbit, orbit)
    finals.add(orbit)
    for (const m of moves.slice(0, -1)) inner.add(keys(m.after).orbit)
  }
  assert.equal(finals.size, 288)
  assert.equal(finals.intersection(inner).size, 0)
  for (const f of plan.families)
    assert(new Set(book.filter(p => p.family === f).map(p => p.branch)).size > 1)
})
