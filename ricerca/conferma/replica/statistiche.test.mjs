import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { analyze, order, verdict } from './statistiche.mjs'

// Serie sintetica. I totali in mezzi punti seguono l'ordine del mandato.
// Nel calendario si visita invece ogni blocco in ordine inverso.
const keys = [
  'australiandefense', 'barnesdefense', 'basqueopening',
  'clemenzopening', 'durasgambit', 'eastindiandefense',
  'goldsmithdefense', 'montevideodefense', 'zukertortdefense'
]
const totals = [34, 127, 16, 52, 13, 108, 119, 69, 2]

function fixture(scores = totals, families = keys.toReversed()) {
  const games = [], book = []
  for (let block = 0; block < 32; block++) {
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

test('32 blocchi da 9 famiglie, schede dal lato candidato e coppie', () => {
  const r = analyze(...fixture())
  assert.deepEqual(order, keys)
  assert.deepEqual([r.n, r.wins, r.draws, r.losses, r.points, r.percent], [576, 268, 4, 304, 270, 46.875])
  assert.deepEqual(r.white, { n: 288, wins: 136, draws: 2, losses: 150, points: 137, percent: 100 * 137 / 288 })
  assert.deepEqual(r.black, { n: 288, wins: 132, draws: 2, losses: 154, points: 133, percent: 100 * 133 / 288 })
  assert.deepEqual(r.families.map(f => f.family), keys)
  assert.deepEqual(r.families.map(f => 2 * f.points), totals)
  assert(r.families.every(f => f.n === 64 && f.white.n === 32 && f.black.n === 32))
  assert.equal(r.pairs.length, 288)
  assert.deepEqual(r.distribution, [150, 2, 2, 2, 132])
})

test('bootstrap con reinserimento, seme e ranghi da uno senza interpolazione', () => {
  const { bootstrap: b, ci, verdict } = analyze(...fixture())
  assert.deepEqual(b.order, keys)
  assert.equal(b.generator, 'Mulberry32')
  assert.deepEqual([b.samples, b.draws, b.seed], [10000, 9, 54044])
  assert.equal(b.halfPoints.length, 10000)
  // Vettore di riferimento calcolato separatamente con aritmetica BigInt.
  const indexes = [4, 1, 8, 3, 3, 2, 6, 2, 1]
  assert.equal(b.halfPoints[0], indexes.reduce((s, i) => s + totals[i], 0))
  const digest = createHash('sha256').update(JSON.stringify(b.halfPoints)).digest('hex')
  assert.equal(digest, 'dafa350460ae71f340b54a073c57bdaa424b84184372448b1d752b3abe18b01d')
  const sorted = b.halfPoints.toSorted((x, y) => x - y)
  assert.deepEqual(sorted.slice(248, 251), [278, 279, 280])
  assert.deepEqual(sorted.slice(9748, 9751), [813, 813, 814])
  assert.deepEqual(b.ranks, [250, 9750])
  assert.deepEqual(b.boundsHalfPoints, [279, 813])
  assert.deepEqual(ci, [100 * 279 / 1152, 100 * 813 / 1152])
  assert.equal(verdict, 'inconcludente')
  assert.deepEqual(analyze(...fixture(totals, keys)).bootstrap, b)
})

test('replica decisa prima degli arrotondamenti soltanto se valida e non degenere', () => {
  for (const x of [[0, 0], [100, 100], [10, 50], [50, 90], [49, 51]])
    assert.equal(verdict(x), 'inconcludente')
  assert.equal(verdict([50.00001, 51]), 'positiva')
  assert.equal(verdict([49, 49.99999]), 'negativa')
  for (const n of [0, 64, 128]) {
    const r = analyze(...fixture(Array(9).fill(n)))
    assert.deepEqual(r.ci, [100 * n / 128, 100 * n / 128])
    assert.equal(r.verdict, 'inconcludente')
  }
  assert.equal(analyze(...fixture(totals.map(n => 80 + Math.floor(n / 4)))).verdict, 'positiva')
  assert.equal(analyze(...fixture(totals.map(n => Math.floor(n / 4)))).verdict, 'negativa')
})

test('rifiuto di coppie e serie incomplete, estese, mescolate o incoerenti', () => {
  const [games, book] = fixture()
  assert.throws(() => analyze(games.slice(1), book))
  assert.throws(() => analyze([...games, games[0]], book))
  assert.throws(() => analyze(games, book.slice(1)))
  for (const patch of [{ id: 2 }, { opening: 2 }, { white: false }, { points: 0.75 }, { result: '0-1' }])
    assert.throws(() => analyze(games.with(0, { ...games[0], ...patch }), book))
  assert.throws(() => analyze(games, book.with(0, { family: 'altra' })))
  // Stesse frequenze complessive, ma due blocchi contengono una famiglia doppia.
  assert.throws(() => analyze(games, book.with(0, book[10]).with(10, book[0])))
})
