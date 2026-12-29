import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { pairedGames, scorecard } from '../passati/statistiche.mjs'

// L'ordine ASCII delle chiavi è fissato prima del gioco. Non dipende né dal
// primo blocco di aperture né dall'ordine in cui si presentano i risultati.
export const order = Object.freeze([
  'anderssensopening', 'canardopening', 'carrdefense', 'dorydefense',
  'gunderamdefense', 'laskersimulspecial', 'lemmingdefense', 'palefaceattack',
  'saragossaopening', 'valenciaopening', 'wadedefense', 'waredefense'
])
export const bootstrapPlan = Object.freeze({
  generator: 'Mulberry32', seed: 54033, order, draws: 12, samples: 10000,
  ranks: Object.freeze([250, 9750])
})
const blocks = 24
const rounds = blocks * order.length
const size = 2 * rounds

export function verdict(ci) {
  assert(Array.isArray(ci) && ci.length === 2 && ci.every(Number.isFinite))
  const [lo, hi] = ci
  assert(0 <= lo && lo <= hi && hi <= 100)
  if (lo === hi) return 'inconcludente'
  if (lo > 50) return 'positiva'
  if (hi < 50) return 'negativa'
  return 'inconcludente'
}

function bootstrap(families) {
  const { seed, samples, draws, ranks } = bootstrapPlan
  const rng = random(seed)
  // Una singola estrazione porta con sé i 48 punteggi della famiglia.
  // Il denominatore rimane 576 partite anche se una famiglia ricorre più volte.
  const totals = families.map(f => 2 * f.points)
  const halfPoints = []
  for (let i = 0; i < samples; i++) {
    let sum = 0
    for (let j = 0; j < draws; j++) sum += totals[Math.floor(rng() * totals.length)]
    halfPoints.push(sum)
  }
  // Ranghi da uno. Si ordinano interi per evitare arrotondamenti e si
  // conservano anche i campioni originali in ordine di generazione.
  const sorted = halfPoints.toSorted((a, b) => a - b)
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

// Si applica soltanto dopo la verifica tecnica dei PGN, degli eventi e dei log.
export function analyze(games, book) {
  assert.equal(book.length, rounds, 'Calendario incompleto o esteso')
  assert.equal(games.length, size, 'Serie incompleta o estesa')
  for (let i = 0; i < rounds; i += order.length) {
    const keys = book.slice(i, i + order.length).map(p => p.family)
    assert.deepEqual(keys.sort(), order, 'Blocco di famiglie non valido')
  }
  for (const [i, g] of games.entries()) {
    assert.equal(g.id, i + 1, 'Identificativo fuori ordine')
    assert.equal(g.white, i % 2 === 0, 'Colore del candidato errato')
    if (g.result !== undefined) {
      const expected = g.points === 0.5 ? '1/2-1/2' : g.white === (g.points === 1) ? '1-0' : '0-1'
      assert.equal(g.result, expected, 'Risultato e punti discordanti')
    }
  }
  // pairedGames controlla numero di apertura, colori opposti e punti ammessi.
  const pairs = pairedGames(games, book)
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
