import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from '../qualita/base.mjs'
import { catalog } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { path, read, text } from '../esterno/base.mjs'
import { families, pgn, schedule, seed } from './aperture.mjs'

test('P02-07, storico completo e unica sovrapposizione autorizzata nella Benoni', () => {
  const { book, excluded, proof, separation } = schedule()
  const index = catalog(), blocked = new Set(read('esclusioni.json').codes)
  // Seconda lettura dei prefissi, direttamente dal testo senza tag e commenti.
  for (const name of ['aperture.pgn', 'partite.pgn']) {
    const games = text(path(name)).trim().split(/\n\n(?=\[Event ")/)
    for (const game of games) {
      const san = game.split('\n\n')[1].replace(/\{[^}]*\}/g, ' ').trim().split(/\s+/)
        .slice(0, -1).filter(s => !/^\d+\.$/.test(s))
      for (let n = 1; n <= Math.min(san.length, excluded.maxPlies); n++) {
        const row = index.get(san.slice(0, n).join(' '))
        if (row) blocked.add(row.eco)
      }
    }
  }
  assert.equal(blocked.size, 288)
  assert.deepEqual(excluded.codes, [...blocked].sort())
  assert.equal(separation.stats.orbits, 194404)
  assert.deepEqual(separation.stats.sources.slice(-2).map(s => s.positions), [1242, 18016])
  assert.equal(separation.historicalOverlap, 0)
  assert.equal(proof.tested, 32768)
  assert.equal(proof.maximum, 7)
  assert.equal(proof.minimum, 1)
  assert.equal(proof.byOverlap.reduce((sum, n) => sum + n), 6435)
  assert.deepEqual(proof.byOverlap.slice(0, 2), [0, 12])
  assert.equal(proof.best.codes, 6)
  assert.deepEqual(separation.counts[0].selectedLines, [751, 752, 739, 747, 753, 722, 737, 740])

  assert.equal(seed, 52007)
  assert.equal(book.length, 64)
  assert.equal(new Set(book.map(p => p.eco)).size, 62)
  const roots = new Map(), paths = []
  for (const [i, row] of book.entries()) {
    assert.equal(row.n, i + 1)
    assert.equal(row.block, Math.floor(i / 8) + 1)
    assert.equal(row.instance, (row.block - 1) % 4 + 1)
    assert(!blocked.has(row.eco))
    const source = index.get(row.san.join(' '))
    for (const key of Object.keys(source)) assert.deepEqual(row[key], source[key])
    assert(row.moves.length >= 8 && row.moves.length <= 22)
    const board = new Chess()
    board.loadPgn(row.pgn + ' *', { strict: true })
    assert(!board.isGameOver())
    assert.equal(board.fen(), row.fen)
    roots.set(keys(row.fen).orbit, row.n)
    for (const [ply, move] of board.history({ verbose: true }).entries())
      paths.push({ n: row.n, ply, orbit: keys(move.before).orbit })
  }
  assert.equal(roots.size, 64)
  assert.deepEqual(paths.filter(p => roots.has(p.orbit)).map(p => [roots.get(p.orbit), p.n, p.ply]), [[10, 40, 20]])
  for (let block = 1; block <= 8; block++)
    assert.deepEqual(book.filter(p => p.block === block).map(p => p.family).sort(), families)
  for (let instance = 0; instance <= 4; instance++) {
    const rows = book.filter(row => !instance || row.instance === instance)
    assert.equal(rows.length, instance ? 16 : 64)
    const games = pgn(rows).trim().split(/\n\n(?=\[Event ")/)
    assert.equal(games.length, rows.length)
    for (const [i, row] of rows.entries()) {
      assert.notEqual(row.family, rows[i - 1]?.family)
      assert(games[i].includes('[Event "P02-07 ' + row.n + '"]'))
      assert(games[i].includes('[Round "' + (i + 1) + '"]'))
      if (instance) assert.equal(row.round, i + 1)
    }
  }
})
