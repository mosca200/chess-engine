import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Chess } from '../../qualita/base.mjs'
import { keys } from '../../replica/simmetrie.mjs'
import { plan } from './base.mjs'
import { catalog, longest } from '../aperture.mjs'
import { read as priorRead } from '../base.mjs'
import { schedule } from './aperture.mjs'

test('il prefisso più lungo prevale anche se cambia famiglia', () => {
  const index = catalog()
  assert.equal(longest(index, ['e4', 'h5']).family, 'goldsmithdefense')
  assert.equal(longest(index, ['e4', 'h5', 'd4', 'Nf6', 'e5']).name, 'Goldsmith Defense: Picklepuss Defense')
  assert.equal(longest(index, ['d4', 'Nf6', 'Nf3', 'g6']).family, 'eastindiandefense')
  assert.equal(longest(index, ['d4', 'Nf6']).family, 'indiandefense')
  assert.equal(longest(index, ['Nf3', 'Na6', 'e4', 'c5']).family, 'zukertortdefense')
})

test('stessa configurazione della conferma salvo l’evento e il libro, senza SPRT', () => {
  const prior = priorRead('serie.json')
  assert.deepEqual(plan.fastchess.args, prior.args.map(s => s === 'P04-03' ? 'P04-04' : s))
  assert(!plan.fastchess.args.includes('-sprt'))
  assert.deepEqual(plan.bin, prior.bin)
  assert.deepEqual([plan.seed, plan.blocks, plan.families.length], [54004, 32, 9])
})

test('blocchi, separazione, catalogo intero e replay indipendente delle 288 linee', () => {
  const { book, separation: s } = schedule()
  assert.deepEqual([s.unique, s.overlap, s.consecutive, s.stats.trainingLines], [288, 0, 0, 16000])
  assert.equal(s.stats.orbits, 120216)
  assert.equal(s.stats.sources.find(r => r.file.endsWith('P04-02/aperture.pgn')).openings, 320)
  assert.equal(s.reserved.length, 102)
  for (const f of priorRead('piano.json').families) assert(s.reserved.includes(f))
  assert.equal(s.stats.sources.find(r => r.file.endsWith('P04-03/aperture.pgn')).positions, 3244)
  assert.equal(s.stats.sources.find(r => r.file.endsWith('P04-03/eventi.jsonl.gz')).positions, 63081)
  const rows = [...catalog().values()]
  const finals = new Set(), inner = new Set()
  for (let i = 0; i < 288; i += 9)
    assert.deepEqual(book.slice(i, i + 9).map(p => p.family).sort(), plan.families.toSorted())
  for (const [i, row] of book.entries()) {
    assert.equal(row.n, i + 1)
    assert.equal(row.block, 1 + Math.floor(i / 9))
    assert(!s.reserved.includes(row.family))
    assert.notEqual(book[i - 1]?.family, row.family)
    const board = new Chess()
    board.loadPgn(row.pgn, { strict: true })
    assert(!board.isGameOver())
    assert.equal(board.fen(), row.fen)
    const san = board.history()
    assert([10, 12, 14].includes(san.length))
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
  for (const f of plan.families) {
    const lines = book.filter(p => p.family === f)
    assert.equal(lines.length, 32)
    assert(new Set(lines.map(p => p.branch)).size > 1)
    const stems = new Set(lines.map(p => p.moves.slice(0, -2).join(' ')))
    assert.equal(stems.size, s.counts.find(c => c.family === f).stems)
    assert(stems.size > 1)
  }
})
