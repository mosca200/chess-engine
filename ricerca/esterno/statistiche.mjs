import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { pairedGames, scorecard } from '../passati/statistiche.mjs'
import { verdict as decision } from '../conferma/statistiche.mjs'

// Ordine ASCII fisso, indipendente dall'ordine di gioco.
export const order = Object.freeze([
  'benonidefense', 'carokanndefense', 'catalanopening', 'dutchdefense',
  'englishopening', 'frenchdefense', 'grunfelddefense', 'italiangame',
  'kingsgambit', 'kingsindiandefense', 'nimzoindiandefense', 'queensgambit',
  'queensindiandefense', 'ruylopez', 'siciliandefense', 'slavdefense'
])
export const bootstrapPlan = Object.freeze({
  generator: 'Mulberry32', seed: 54055, order, draws: order.length, samples: 10000,
  ranks: Object.freeze([250, 9750])
})
const blocks = 6
const rounds = blocks * order.length
const size = 2 * rounds

export function verdict(ci) {
  const result = decision(ci)
  if (result === 'positiva') return 'vantaggio di Andrea'
  if (result === 'negativa') return 'vantaggio di Stockfish'
  return 'inconcludente'
}

function bootstrap(families) {
  const { seed, samples, draws, ranks } = bootstrapPlan
  const rng = random(seed)
  // Una somma intera per le 12 partite della famiglia, inclusi entrambi i colori.
  const totals = families.map(f => 2 * f.points)
  const halfPoints = []
  for (let i = 0; i < samples; i++) {
    let sum = 0
    for (let j = 0; j < draws; j++) sum += totals[Math.floor(rng() * totals.length)]
    halfPoints.push(sum)
  }
  const sorted = halfPoints.toSorted((x, y) => x - y)
  const boundsHalfPoints = ranks.map(rank => sorted[rank - 1])
  return { ...bootstrapPlan, halfPoints, boundsHalfPoints }
}

function byColor(games) {
  return {
    ...scorecard(games),
    white: scorecard(games.filter(g => g.white)),
    black: scorecard(games.filter(g => !g.white))
  }
}

// Il chiamante verifica prima PGN, eventi, motori e orologi.
export function analyze(games, book) {
  assert.equal(book.length, rounds, 'Calendario incompleto o esteso')
  assert.equal(games.length, size, 'Serie incompleta o estesa')
  for (let i = 0; i < rounds; i += order.length) {
    const keys = book.slice(i, i + order.length).map(p => p.family)
    assert.deepEqual(keys.sort(), order, 'Blocco di famiglie non valido')
  }
  const pairs = pairedGames(games, book)
  for (const [i, g] of games.entries()) {
    assert.equal(g.id, i + 1, 'Identificativo fuori ordine')
    assert.equal(g.white, i % 2 === 0, 'Colore di Andrea errato')
    if (g.result !== undefined) {
      const expected = g.points === 0.5 ? '1/2-1/2' : g.white === (g.points === 1) ? '1-0' : '0-1'
      assert.equal(g.result, expected, 'Risultato e punti discordanti')
    }
  }
  const groups = Object.groupBy(games, g => book[g.opening - 1].family)
  const families = order.map(family => {
    const group = groups[family]
    assert.equal(group.length, 2 * blocks)
    return { family, ...byColor(group) }
  })
  const total = byColor(games)
  const distribution = [0, 0.5, 1, 1.5, 2].map(n => pairs.filter(p => p.points === n).length)
  assert.equal(distribution.reduce((s, count, i) => s + count * i / 2, 0), total.points)
  assert.equal(families.reduce((s, f) => s + f.points, 0), total.points)
  const samples = bootstrap(families)
  const ci = samples.boundsHalfPoints.map(n => 100 * (n / 2) / size)
  return { ...total, families, distribution, pairs, bootstrap: samples, ci, verdict: verdict(ci) }
}
