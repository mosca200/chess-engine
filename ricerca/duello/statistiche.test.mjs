import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analyze, tables, order, verdict } from './statistiche.mjs'

// Mezzi punti per famiglia. I blocchi ruotano le famiglie da un gruppo
// all'altro. Le partite arrivano nell'ordine dei flussi, non del calendario.
const a = [15, 15, 15, 23, 4, 12, 15, 17, 9, 4, 21, 1, 0, 10, 11, 20]
const b = [19, 11, 3, 11, 17, 14, 7, 11, 14, 3, 23, 8, 23, 3, 17, 13]

function fixture(stabile = a, scudo = b) {
  const games = [], book = []
  for (let i = 0; i < 96; i++) {
    const block = Math.floor(i / 16) + 1
    book.push({ n: i + 1, block, family: order[(i + block) % 16] })
  }
  for (let instance = 1; instance <= 8; instance++) {
    const group = Math.floor((instance - 1) / 2)
    const version = [1, 4, 5, 8].includes(instance) ? 'stabile' : 'scudo'
    for (let localId = 1; localId <= 48; localId++) {
      const round = Math.ceil(localId / 2), white = localId % 2 === 1
      const opening = 4 * (round - 1) + group + 1
      const { family, block } = book[opening - 1]
      const score = (version === 'stabile' ? stabile : scudo)[order.indexOf(family)]
      const used = 4 * (block - 1) + (white ? 0 : 2)
      const points = Math.max(0, Math.min(1, (score - used) / 2))
      const result = ['0-1', '1/2-1/2', '1-0'][2 * (white ? points : 1 - points)]
      games.push({ id: games.length + 1, instance, version, localId, round, opening, white, points, result })
    }
  }
  return { games, book }
}

test('Copertura delle 384 terne in ordine arbitrario e punteggi per versione', () => {
  const { games, book } = fixture()
  const r = analyze(games.toReversed(), book)
  assert.deepEqual(r, analyze(games, book))
  assert.deepEqual(order, order.toSorted())
  const counts = g => [g.n, g.wins, g.draws, g.losses, g.points, g.white.points, g.black.points]
  assert.deepEqual(counts(r.stabile), [192, 91, 10, 91, 96, 51, 45])
  assert.deepEqual(counts(r.scudo), [192, 92, 13, 87, 98.5, 53.5, 45])
  assert.equal(r.difference, 250 / 192)
  assert.equal(r.verdict, 'inconcludente')
  assert.deepEqual(r.stabile.families.map(f => 2 * f.points), a)
  assert.deepEqual(r.scudo.families.map(f => 2 * f.points), b)
  assert.deepEqual(r.stabile.instances.map(f => f.points), [24, 21.5, 25, 25.5])
  assert.deepEqual(r.scudo.instances.map(f => f.points), [26, 27, 25, 20.5])
  const { markdown, pairsCsv, bootstrapCsv } = tables(r)
  assert.match(markdown, /Stabile \| 192 \| 91 \| 10 \| 91 \| 96 \| 50,00%/)
  assert.match(markdown, /Scudo \| 192 \| 92 \| 13 \| 87 \| 98,5 \| 51,30%/)
  assert.equal(pairsCsv.trimEnd().split('\n').length, 97)
  assert.equal(pairsCsv.split('\n')[1], '1,1,carokanndefense,1,1,1,1,2,2,1,1,2,0')
  assert.equal(bootstrapCsv.trimEnd().split('\n').length, 10001)
})

test('10.000 campioni appaiati verificati con Mulberry32 indipendente in BigInt', () => {
  const { games, book } = fixture()
  const r = analyze(games, book)
  const { halfPoints, boundsHalfPoints } = r.bootstrap
  const lines = tables(r).bootstrapCsv.trimEnd().split('\n')
  // Quattro bit alti per ottenere l'indice ASCII della famiglia fra 16.
  const mask = 0xffffffffn
  let state = 54066n
  for (let i = 0; i < 10000; i++) {
    let x = 0, y = 0
    for (let j = 0; j < 16; j++) {
      state = (state + 0x6d2b79f5n) & mask
      let z = ((state ^ (state >> 15n)) * (state | 1n)) & mask
      z ^= (z + (z ^ (z >> 7n)) * (z | 61n)) & mask
      const k = Number((z ^ (z >> 14n)) >> 28n)
      x += a[k]
      y += b[k]
    }
    assert.equal(halfPoints.stabile[i], x)
    assert.equal(halfPoints.scudo[i], y)
    assert.equal(halfPoints.difference[i], y - x)
    assert.deepEqual(lines[i + 1].split(',').map(Number),
      [i + 1, x, y, y - x, 100 * x / 384, 100 * y / 384, 100 * (y - x) / 384])
  }
  // Per la differenza i due ranghi successivi darebbero −63 e 80.
  assert.deepEqual(boundsHalfPoints, { stabile: [138, 245], scudo: [148, 247], difference: [-64, 79] })
  assert.deepEqual(r.stabile.ci, [13800 / 384, 24500 / 384])
  assert.deepEqual(r.scudo.ci, [14800 / 384, 24700 / 384])
  assert.deepEqual(r.ci, [-6400 / 384, 7900 / 384])
})

test('Verdetto sugli estremi esatti, zero incluso e differenza degenere', () => {
  const zero = Array(16).fill(0)
  for (const [first, second, expected] of [[zero, a, 'favorevole allo scudo'],
    [a, zero, 'sfavorevole allo scudo'], [a, a, 'inconcludente']]) {
    const { games, book } = fixture(first, second)
    assert.equal(analyze(games, book).verdict, expected)
  }
  // Percentuali variabili, ma guadagno sempre di mezzo punto per famiglia.
  const { games, book } = fixture(a, a.map(x => x + 1))
  const r = analyze(games, book)
  assert.equal(r.degenerate, true)
  assert.deepEqual(r.ci, [800 / 192, 800 / 192])
  assert.equal(r.verdict, 'inconcludente')
  assert.match(tables(r).markdown, /degenere/)
  for (const bounds of [[0, 3], [-3, 0], [0, 0], [-1, -1], [1, 1]])
    assert.equal(verdict(bounds), 'inconcludente')
  assert.equal(verdict([0.00001, 1]), 'favorevole allo scudo')
  assert.equal(verdict([-1, -0.00001]), 'sfavorevole allo scudo')
})

test('Rifiuto di terne duplicate o omesse, ID, assegnazioni, colori e risultati errati', () => {
  for (const change of [
    g => g.pop(),
    g => g.push(g[0]),
    g => { g[0] = { ...g[1] } },
    g => { g[0].version = 'scudo' },
    g => { g[0].version = 'altro' },
    g => { g[0].id = 2 },
    g => { g[0].localId = 2 },
    g => { g[0].opening = 2 },
    g => { g[0].round = 2 },
    g => { g[0].instance = 2 },
    g => { g[0].white = false },
    g => { g[0].points = 0.25 },
    g => { g[0].result = '0-1' },
    (_, rows) => rows.pop(),
    (_, rows) => { rows[0].n = 2 },
    (_, rows) => { rows[0].block = 2 },
    (_, rows) => { rows[0].family = rows[1].family }
  ]) {
    const { games, book } = fixture()
    change(games, book)
    assert.throws(() => analyze(games, book), assert.AssertionError, String(change))
  }
})
