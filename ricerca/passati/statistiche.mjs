import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { plan } from './base.mjs'

const sum = numbers => numbers.reduce((a, b) => a + b, 0)
export function describe(values) {
  assert(values.length > 1 && values.every(Number.isFinite))
  const xs = values.toSorted((a, b) => a - b)
  const mean = sum(xs) / xs.length
  const sd = Math.sqrt(sum(xs.map(x => (x - mean) ** 2)) / (xs.length - 1))
  const median = (xs[Math.floor((xs.length - 1) / 2)] + xs[Math.floor(xs.length / 2)]) / 2
  return { mean, sd, median, min: xs[0], max: xs.at(-1) }
}

export function pairedGames(games, book) {
  assert.equal(games.length, book.length * 2)
  return book.map(({ family }, i) => {
    const [a, b] = games.slice(2 * i, 2 * i + 2)
    assert(a.opening === i + 1 && b.opening === a.opening && a.white !== b.white)
    for (const p of [a, b]) assert([0, 0.5, 1].includes(p.points))
    return { opening: i + 1, family, white: a.white ? a.points : b.points,
      black: a.white ? b.points : a.points, points: a.points + b.points }
  })
}

export function bootstrap(pairs, rng = random(plan.seeds.bootstrap)) {
  const groups = Object.groupBy(pairs, p => p.family)
  const clusters = Object.keys(groups).sort().map(family => {
    const items = groups[family]
    return { family, points: sum(items.map(p => p.points)), games: 2 * items.length }
  })
  const values = []
  for (let i = 0; i < 10000; i++) {
    let points = 0, games = 0
    for (let j = 0; j < clusters.length; j++) {
      const c = clusters[Math.floor(rng() * clusters.length)]
      points += c.points
      games += c.games
    }
    values.push(100 * points / games)
  }
  values.sort((a, b) => a - b)
  return { clusters, ci: [values[249], values[9749]], bootstrapSd: describe(values).sd }
}

export function scorecard(games) {
  const [losses, draws, wins] = [0, 0.5, 1].map(score => games.filter(g => g.points === score).length)
  assert.equal(losses + draws + wins, games.length)
  const points = wins + draws / 2
  return { n: games.length, wins, draws, losses, points, percent: 100 * points / games.length }
}

export function statistics(games, book) {
  const pairs = pairedGames(games, book)
  const distribution = [0, 0.5, 1, 1.5, 2].map(n => pairs.filter(p => p.points === n).length)
  const t = scorecard(games)
  assert.equal(sum(distribution), pairs.length)
  assert.equal(sum(distribution.map((n, i) => n * i / 2)), t.points)
  const reasons = Object.fromEntries(Object.entries(Object.groupBy(games, g => g.reason))
    .map(([reason, group]) => [reason, group.length]))
  const scores = pairs.map(p => p.points)
  return { ...t, white: scorecard(games.filter(g => g.white)), black: scorecard(games.filter(g => !g.white)),
    distribution, reasons, pairScores: describe(scores), plies: describe(games.map(g => g.plies)),
    durationMs: describe(games.map(g => g.durationMs)), ...bootstrap(pairs), pairs }
}

export function admissible(suite, within, validPairs, faults) {
  return suite && within && validPairs === 64 && faults === 0
}
