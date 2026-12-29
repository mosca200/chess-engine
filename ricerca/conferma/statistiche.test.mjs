import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { analyze, order, verdict } from './statistiche.mjs'

// Serie sintetica. In ogni famiglia si assegnano prima le vittorie, poi
// l'eventuale patta e infine le sconfitte, alternando i colori del candidato.
const totals = [4, 19, 95, 96, 11, 96, 51, 79, 8, 38, 77, 18]
function fixture(halfPoints = totals, keys = order.toReversed()) {
  const games = [], book = []
  for (let i = 0; i < 24; i++) {
    for (const family of keys) {
      const opening = book.push({ family })
      for (const white of [true, false]) {
        const left = halfPoints[order.indexOf(family)] - 4 * i - (white ? 0 : 2)
        const points = Math.max(0, Math.min(1, left / 2))
        const result = points === 0.5 ? '1/2-1/2' : white === (points === 1) ? '1-0' : '0-1'
        games.push({ id: games.length + 1, white, opening, points, result })
      }
    }
  }
  return [games, book]
}

test('schede dal lato candidato per serie, famiglia e colore', () => {
  const r = analyze(...fixture())
  assert.deepEqual([r.n, r.wins, r.draws, r.losses, r.points, r.percent],
    [576, 293, 6, 277, 296, 100 * 296 / 576])
  assert.deepEqual(r.white, { n: 288, wins: 150, draws: 1, losses: 137, points: 150.5, percent: 100 * 150.5 / 288 })
  assert.deepEqual(r.black, { n: 288, wins: 143, draws: 5, losses: 140, points: 145.5, percent: 100 * 145.5 / 288 })
  assert.deepEqual(r.families.map(f => f.family), order)
  assert.deepEqual(r.families.map(f => 2 * f.points), totals)
  assert(r.families.every(f => f.n === 48 && f.white.n === 24 && f.black.n === 24))
  assert.equal(r.pairs.length, 288)
  assert.equal(r.distribution.reduce((a, b) => a + b), 288)
})

test('bootstrap di famiglie intere con ripetizioni, ordine ASCII e ranghi da uno', () => {
  const { bootstrap: b, ci, verdict } = analyze(...fixture())
  assert.deepEqual(b.order, order.toSorted())
  assert.equal(b.generator, 'Mulberry32')
  assert.deepEqual([b.samples, b.draws, b.seed], [10000, 12, 54033])
  assert.equal(b.halfPoints.length, 10000)
  // Prima replica. Gli indici partono da zero, la famiglia 10 ricorre cinque volte.
  const indexes = [8, 10, 10, 11, 2, 0, 10, 10, 0, 10, 9, 7]
  assert.equal(b.halfPoints[0], indexes.reduce((s, i) => s + totals[i], 0))
  const digest = createHash('sha256').update(JSON.stringify(b.halfPoints)).digest('hex')
  assert.equal(digest, '17ced040b30e9f524fe673cfea24f7fe74078aae3459363a03fdea3ee3f1083c')
  const sorted = b.halfPoints.toSorted((x, y) => x - y)
  assert.deepEqual(sorted.slice(248, 251), [355, 356, 356])
  assert.deepEqual(sorted.slice(9748, 9751), [829, 830, 831])
  assert.deepEqual(b.ranks, [250, 9750])
  assert.deepEqual(b.boundsHalfPoints, [356, 830])
  assert.deepEqual(ci, [100 * 178 / 576, 100 * 415 / 576])
  assert.equal(verdict, 'inconcludente')
  assert.deepEqual(analyze(...fixture(totals, order)).bootstrap, b)
})

test('conferma solo con intervallo non degenere e interamente sopra o sotto il 50%', () => {
  for (const x of [[0, 0], [100, 100], [50, 50], [10, 50], [50, 90], [49, 51]])
    assert.equal(verdict(x), 'inconcludente')
  assert.equal(verdict([50.00001, 51]), 'positiva')
  assert.equal(verdict([49, 49.99999]), 'negativa')
  for (const x of [[90, 81], [-1, 0], [95, 101], [NaN, 85], [84], []]) assert.throws(() => verdict(x))
  for (const n of [0, 48, 96]) {
    const r = analyze(...fixture(Array(12).fill(n)))
    assert.deepEqual(r.ci, [100 * n / 96, 100 * n / 96])
    assert.equal(r.verdict, 'inconcludente')
  }
  assert.equal(analyze(...fixture(totals.map(n => 60 + Math.floor(n / 4)))).verdict, 'positiva')
  assert.equal(analyze(...fixture(totals.map(n => Math.floor(n / 4)))).verdict, 'negativa')
})

test('rifiuto di serie incomplete, estese, mescolate o incoerenti', () => {
  const [games, book] = fixture()
  assert.throws(() => analyze(games.slice(1), book))
  assert.throws(() => analyze([...games, games[0]], book))
  assert.throws(() => analyze(games, book.slice(1)))
  for (const patch of [{ id: 2 }, { opening: 2 }, { white: false }, { points: 0.75 }, { result: '0-1' }])
    assert.throws(() => analyze(games.with(0, { ...games[0], ...patch }), book))
  assert.throws(() => analyze(games, book.with(0, { family: 'altra' })))
  // Stesse frequenze complessive, ma due blocchi contengono una famiglia doppia.
  assert.throws(() => analyze(games, book.with(0, book[13]).with(13, book[0])))
})
