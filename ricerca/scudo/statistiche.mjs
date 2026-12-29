import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { pairedGames, scorecard } from '../passati/statistiche.mjs'

export const order = Object.freeze([
  'benonidefense', 'englishopening', 'grunfelddefense', 'kingsindiandefense',
  'nimzoindiandefense', 'queensgambit', 'ruylopez', 'siciliandefense'
])
export const bootstrapPlan = Object.freeze({
  generator: 'Mulberry32', seed: 52077, order, draws: order.length, samples: 10000,
  ranks: Object.freeze([250, 9750])
})
const streams = [1, 2, 3, 4]
const blocks = 8
const rounds = blocks * order.length
const size = 2 * rounds

function bootstrap(families) {
  const { seed, samples, draws, ranks } = bootstrapPlan
  const rng = random(seed)
  // Una somma esatta in mezzi punti per tutte le otto coppie di ogni famiglia.
  const totals = families.map(f => 2 * f.points)
  const halfPoints = []
  for (let i = 0; i < samples; i++) {
    let sum = 0
    for (let j = 0; j < draws; j++) sum += totals[Math.floor(rng() * totals.length)]
    halfPoints.push(sum)
  }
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

// Il chiamante verifica PGN, eventi, motori e orologi di ciascun flusso.
// Gli identificativi globali, indipendenti dai tempi, determinano l'ordine.
export function analyze(games, book) {
  assert.equal(book.length, rounds, 'Calendario incompleto o esteso')
  assert.equal(games.length, size, 'Serie incompleta o estesa')
  const sorted = games.toSorted((a, b) => a.id - b.id)
  for (let i = 0; i < rounds; i += order.length) {
    const keys = book.slice(i, i + order.length).map(p => p.family)
    assert.deepEqual(keys.sort(), order, 'Blocco di famiglie non valido')
  }
  const pairs = pairedGames(sorted, book).map((pair, i) => {
    const { n, block, instance, round } = book[i]
    assert.equal(n, i + 1, 'Identificativo coppia errato')
    assert.equal(block, 1 + Math.floor(i / order.length), 'Blocco errato')
    assert.equal(instance, streams[(block - 1) % streams.length], 'Rotazione istanze errata')
    const prior = Math.floor((block - 1) / streams.length) * order.length
    assert.equal(round, prior + i % order.length + 1, 'Turno locale errato')
    return { ...pair, block, instance, round }
  })
  for (const [i, g] of sorted.entries()) {
    const pair = pairs[g.opening - 1]
    assert.equal(g.id, i + 1, 'Identificativo partita mancante o duplicato')
    assert.equal(g.instance, pair.instance, 'Istanza partita errata')
    assert.equal(g.round, pair.round, 'Turno partita errato')
    assert.equal(g.white, i % 2 === 0, 'Colore del candidato errato')
    const expected = g.points === 0.5 ? '1/2-1/2' : g.white === (g.points === 1) ? '1-0' : '0-1'
    assert.equal(g.result, expected, 'Risultato e punti discordanti')
  }
  const total = byColor(sorted)
  const groups = Object.groupBy(sorted, g => pairs[g.opening - 1].family)
  const families = order.map(family => ({ family, ...byColor(groups[family]) }))
  const instances = streams.map(instance => ({
    instance, ...byColor(sorted.filter(g => g.instance === instance))
  }))
  for (const list of [families, instances]) {
    for (const g of list) assert.equal(g.n, size / list.length)
    assert.equal(list.reduce((s, g) => s + g.points, 0), total.points)
  }
  const distribution = [0, 0.5, 1, 1.5, 2].map(n => pairs.filter(p => p.points === n).length)
  assert.equal(distribution.reduce((s, count, i) => s + count * i / 2, 0), total.points)
  const samples = bootstrap(families)
  const ci = samples.boundsHalfPoints.map(n => 100 * (n / 2) / size)
  return { ...total, families, instances, distribution, pairs, bootstrap: samples, ci }
}

const decimal = n => String(n).replace('.', ',')
const percent = n => n.toFixed(2).replace('.', ',') + '%'
const csv = rows => rows.map(row => row.join(',') + '\n').join('')

export function tables(r) {
  const lines = [
    '## Pilota interno · risultati di Scudo', '',
    'Le 64 coppie comprendono una partita per colore. Tutti i punti sono del candidato.', ''
  ]
  function table(title, rows) {
    lines.push('| ' + title + ' | Partite | Vittorie | Patte | Sconfitte | Punti | % punti |',
      '| --- | ---: | ---: | ---: | ---: | ---: | ---: |')
    for (const [name, g] of rows)
      lines.push('| ' + [name, g.n, g.wins, g.draws, g.losses, decimal(g.points), percent(g.percent)].join(' | ') + ' |')
    lines.push('')
  }
  table('Colore', [['Bianco', r.white], ['Nero', r.black], ['Totale', r]])
  table('Famiglia', r.families.map(g => [g.family, g]))
  table('Istanza', r.instances.map(g => [g.instance, g]))
  lines.push('Intervallo descrittivo al 95% della percentuale di punti di Scudo **' +
    r.ci.map(percent).join(' – ') + '**. Mulberry32 con seme 52077, 10.000 campioni. ' +
    'Ogni campione estrae con reinserimento otto famiglie dalla tabella in ordine ASCII, ' +
    'includendo ogni volta tutte le coppie della famiglia. Estremi ai ranghi 250 e 9.750 contando da uno.', '',
    'Il pilota orienta il riesame. Non determina promozioni o stime di Elo assoluto.', '',
    '[Coppie per identificativo globale](coppie.csv) · [Campioni in ordine di estrazione](bootstrap.csv)', '')
  const pairsCsv = csv([
    ['coppia', 'blocco', 'famiglia', 'istanza', 'turno', 'bianco', 'nero', 'punti'],
    ...r.pairs.map(p => [p.opening, p.block, p.family, p.instance, p.round, p.white, p.black, p.points])
  ])
  const bootstrapCsv = csv([
    ['campione', 'mezzi_punti', 'punti', 'percentuale'],
    ...r.bootstrap.halfPoints.map((n, i) => [i + 1, n, n / 2, 100 * (n / 2) / r.n])
  ])
  return { markdown: lines.join('\n'), pairsCsv, bootstrapCsv }
}
