import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { analyze, order, verdict } from './statistiche.mjs'

// Serie sintetica. Il calendario visita le famiglie nell'ordine inverso
// rispetto ai totali in mezzi punti, che seguono l'ordine del mandato.
const keys = [
  'benonidefense', 'carokanndefense', 'catalanopening', 'dutchdefense',
  'englishopening', 'frenchdefense', 'grunfelddefense', 'italiangame',
  'kingsgambit', 'kingsindiandefense', 'nimzoindiandefense', 'queensgambit',
  'queensindiandefense', 'ruylopez', 'siciliandefense', 'slavdefense'
]
const totals = [23, 0, 3, 23, 18, 0, 6, 2, 5, 16, 7, 9, 2, 13, 13, 0]

function fixture(scores = totals, families = keys.toReversed()) {
  const games = [], book = []
  for (let block = 0; block < 6; block++) {
    for (const family of families) {
      const opening = book.push({ family })
      for (const white of [true, false]) {
        const left = scores[keys.indexOf(family)] - 4 * block - (white ? 0 : 2)
        const points = Math.max(0, Math.min(1, left / 2))
        const result = points === 0.5 ? '1/2-1/2' : white === (points === 1) ? '1-0' : '0-1'
        games.push({ id: games.length + 1, white, opening, points, result })
      }
    }
  }
  return [games, book]
}

test('sei blocchi da 16 famiglie, schede dal lato di Andrea e coppie', () => {
  const r = analyze(...fixture())
  assert.deepEqual(order, keys.toSorted())
  assert.deepEqual([r.n, r.wins, r.draws, r.losses, r.points, r.percent], [192, 66, 8, 118, 70, 100 * 70 / 192])
  assert.deepEqual(r.white, { n: 96, wins: 37, draws: 4, losses: 55, points: 39, percent: 100 * 39 / 96 })
  assert.deepEqual(r.black, { n: 96, wins: 29, draws: 4, losses: 63, points: 31, percent: 100 * 31 / 96 })
  assert.deepEqual(r.families.map(f => f.family), keys)
  assert.deepEqual(r.families.map(f => 2 * f.points), totals)
  assert(r.families.every(f => f.n === 12 && f.white.n === 6 && f.black.n === 6))
  assert.equal(r.pairs.length, 96)
  assert.deepEqual(r.distribution, [55, 4, 4, 4, 29])
})

test('bootstrap con reinserimento, seme e ranghi da uno senza interpolazione', () => {
  const { bootstrap: b, ci, verdict } = analyze(...fixture())
  assert.deepEqual(b.order, keys)
  assert.equal(b.generator, 'Mulberry32')
  assert.deepEqual([b.samples, b.draws, b.seed], [10000, 16, 54055])
  assert.equal(b.halfPoints.length, 10000)
  // Vettore di riferimento calcolato a parte in BigInt, indici dai quattro bit alti.
  const indexes = [10, 3, 15, 7, 4, 12, 14, 3, 9, 2, 8, 12, 0, 4, 7, 0]
  assert.equal(b.halfPoints[0], indexes.reduce((s, i) => s + totals[i], 0))
  const digest = createHash('sha256').update(JSON.stringify(b.halfPoints)).digest('hex')
  assert.equal(digest, '4009d04a27025abffda15a4b9419b2cccaced894fc083e92a419ba549d56d20b')
  const sorted = b.halfPoints.toSorted((x, y) => x - y)
  assert.deepEqual(sorted.slice(248, 251), [82, 83, 83])
  assert.deepEqual(sorted.slice(9748, 9751), [202, 202, 203])
  assert.deepEqual(b.ranks, [250, 9750])
  assert.deepEqual(b.boundsHalfPoints, [83, 202])
  assert.deepEqual(ci, [100 * 83 / 384, 100 * 202 / 384])
  assert.equal(verdict, 'inconcludente')
  assert.deepEqual(analyze(...fixture(totals, keys)).bootstrap, b)
})

test('vantaggio solo per intervalli non degeneri strettamente da un lato del 50%', () => {
  for (const x of [[0, 0], [100, 100], [10, 50], [50, 90], [49, 51]])
    assert.equal(verdict(x), 'inconcludente')
  assert.equal(verdict([50.00001, 51]), 'vantaggio di Andrea')
  assert.equal(verdict([49, 49.99999]), 'vantaggio di Stockfish')
  for (const n of [0, 12, 24]) {
    const r = analyze(...fixture(Array(16).fill(n)))
    assert.deepEqual(r.ci, [100 * n / 24, 100 * n / 24])
    assert.equal(r.verdict, 'inconcludente')
  }
  assert.equal(analyze(...fixture(totals.map(n => 14 + Math.floor(n / 4)))).verdict, 'vantaggio di Andrea')
  assert.equal(analyze(...fixture(totals.map(n => Math.floor(n / 4)))).verdict, 'vantaggio di Stockfish')
})

test('rifiuto di coppie e serie incomplete, estese, mescolate o incoerenti', () => {
  const [games, book] = fixture()
  assert.throws(() => analyze(games.slice(1), book))
  assert.throws(() => analyze([...games, games[0]], book))
  assert.throws(() => analyze(games, book.slice(1)))
  for (const patch of [{ id: 2 }, { opening: 2 }, { white: false }, { points: 0.75 }, { result: '1-0' }])
    assert.throws(() => analyze(games.with(0, { ...games[0], ...patch }), book))
  assert.throws(() => analyze(games, book.with(0, { family: 'altra' })))
  // Stesse frequenze complessive, ma due blocchi contengono una famiglia doppia.
  assert.throws(() => analyze(games, book.with(0, book[17]).with(17, book[0])))
})
