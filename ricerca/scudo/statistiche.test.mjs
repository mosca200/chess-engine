import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { analyze, tables, order } from './statistiche.mjs'

// Serie sintetica. Ogni famiglia consuma i suoi mezzi punti a partire
// dalle prime vittorie, con un'eventuale patta prima delle sconfitte.
function fixture(scores = [0, 19, 7, 11, 15, 19, 31, 32]) {
  const games = [], book = []
  for (let b = 0; b < 8; b++) {
    const instance = b % 4 + 1
    for (let k = 0; k < 8; k++) {
      const index = (b + k + 1) % 8
      const n = book.length + 1, round = b < 4 ? k + 1 : k + 9
      book.push({ n, block: b + 1, family: order[index], instance, round })
      for (const white of [true, false]) {
        const points = Math.min(1, scores[index] / 2)
        scores[index] -= 2 * points
        const result = ['0-1', '1/2-1/2', '1-0'][2 * (white ? points : 1 - points)]
        games.push({ id: games.length + 1, opening: n, instance, round, white, points, result })
      }
    }
  }
  return { games, book }
}

test('Copertura, colori, famiglie e istanze indipendenti dall’ordine di arrivo', () => {
  const { games, book } = fixture()
  const r = analyze(games.toReversed(), book)
  assert.deepEqual(r, analyze(games, book))
  assert.deepEqual([r.n, r.wins, r.draws, r.losses, r.points], [128, 64, 6, 58, 67])
  assert.deepEqual([r.white.n, r.white.points, r.white.draws], [64, 35, 0])
  assert.deepEqual([r.black.n, r.black.points, r.black.draws], [64, 32, 6])
  assert.deepEqual(r.families.map(f => f.family), order.toSorted())
  assert.deepEqual(r.families.map(f => f.points * 2), [0, 19, 7, 11, 15, 19, 31, 32])
  assert.deepEqual(r.instances.map(g => g.points), [21, 17.5, 15.5, 13])
  assert(r.instances.every(g => g.white.n === 16 && g.black.n === 16))
  assert.deepEqual(r.distribution, [29, 0, 0, 6, 29])
})

test('Bootstrap per famiglia con reinserimento, ranghi da uno e CSV integrali', () => {
  const { games, book } = fixture()
  const r = analyze(games, book)
  const { halfPoints, boundsHalfPoints } = r.bootstrap
  assert.equal(halfPoints.length, 10000)
  // Sequenza ricalcolata separatamente con aritmetica BigInt modulo 2^32.
  assert.equal(createHash('sha256').update(halfPoints.join(',')).digest('hex'),
    '4c2592916921f1efa49a691597de4ad805dedb2fba88fe9e37043a51f702944a')
  assert.deepEqual(boundsHalfPoints, [77, 191]) // I due ranghi successivi darebbero 78 e 192.
  assert.deepEqual(r.ci, [30.078125, 74.609375])
  const { markdown, pairsCsv, bootstrapCsv } = tables(r)
  assert.match(markdown, /Totale \| 128 \| 64 \| 6 \| 58 \| 67 \| 52,34%/)
  assert.match(markdown, /30,08% – 74,61%/)
  assert.equal(pairsCsv.trimEnd().split('\n').length, 65)
  assert.equal(pairsCsv.split('\n')[1], '1,1,englishopening,1,1,1,1,2')
  assert.equal(bootstrapCsv.trimEnd().split('\n').length, 10001)
  assert.equal(bootstrapCsv.split('\n')[1], '1,106,53,41.40625')
})

test('Famiglie a pari punti, intervallo degenere', () => {
  const { games, book } = fixture(Array(8).fill(16))
  assert.deepEqual(analyze(games, book).ci, [50, 50])
})

test('Rifiuto di omissioni, doppioni, assegnazioni errate e risultati incoerenti', () => {
  for (const change of [
    g => g.pop(),
    g => g.push(g[0]),
    g => { g[0].id = 2 },
    g => { g[0].opening = 2 },
    g => { g[0].round = 2 },
    g => { g[0].instance = 2 },
    g => { g[0].white = false; g[1].white = true },
    g => { g[0].result = '0-1' },
    g => { g[0].points = 0.25 },
    (_, b) => b.pop(),
    (_, b) => { b[0].family = b[1].family },
    (_, b) => { b[0].n = 2 },
    (_, b) => { b[0].block = 2 },
    (_, b) => { b[32].round = 1 },
    (_, b) => { b[32].instance = 2 }
  ]) {
    const { games, book } = fixture()
    change(games, book)
    assert.throws(() => analyze(games, book), assert.AssertionError, String(change))
  }
})
