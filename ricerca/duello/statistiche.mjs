import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { order } from '../esterno/statistiche.mjs'
import { pairedGames, scorecard } from '../passati/statistiche.mjs'

// Di P04-05 si riutilizza soltanto l'ordine delle famiglie del calendario.
export { order }
export const bootstrapPlan = Object.freeze({
  generator: 'Mulberry32', seed: 54066, order, draws: 16, samples: 10000,
  ranks: Object.freeze([250, 9750])
})
const streams = { stabile: [1, 4, 5, 8], scudo: [2, 3, 6, 7] }
const size = 192
const percentage = halfPoints => 100 * (halfPoints / 2) / size

function bootstrap(stabile, scudo) {
  const { seed, samples, draws, ranks } = bootstrapPlan
  const rng = random(seed)
  // Una sola estrazione per entrambe le versioni. Il totale di ogni
  // famiglia comprende sempre le stesse sei aperture e i due colori.
  const totals = order.map((_, i) => [2 * stabile.families[i].points, 2 * scudo.families[i].points])
  const halfPoints = { stabile: [], scudo: [], difference: [] }
  for (let i = 0; i < samples; i++) {
    let a = 0, b = 0
    for (let j = 0; j < draws; j++) {
      const pair = totals[Math.floor(rng() * totals.length)]
      a += pair[0]
      b += pair[1]
    }
    halfPoints.stabile.push(a)
    halfPoints.scudo.push(b)
    halfPoints.difference.push(b - a)
  }
  const boundsHalfPoints = {}
  for (const [key, values] of Object.entries(halfPoints)) {
    const sorted = values.toSorted((a, b) => a - b)
    boundsHalfPoints[key] = ranks.map(rank => sorted[rank - 1])
  }
  return { ...bootstrapPlan, halfPoints, boundsHalfPoints }
}

export function verdict([low, high]) {
  assert(Number.isFinite(low) && Number.isFinite(high) && low <= high)
  if (low === high) return 'inconcludente'
  if (low > 0) return 'favorevole allo scudo'
  if (high < 0) return 'sfavorevole allo scudo'
  return 'inconcludente'
}

function byColor(games) {
  return {
    ...scorecard(games),
    white: scorecard(games.filter(g => g.white)),
    black: scorecard(games.filter(g => !g.white))
  }
}

function summary(games, book, version) {
  const total = byColor(games)
  const groups = Object.groupBy(games, g => book[g.opening - 1].family)
  const families = order.map(family => ({ family, ...byColor(groups[family]) }))
  const instances = streams[version].toSorted((a, b) => a - b).map(instance => ({
    instance, ...byColor(games.filter(g => g.instance === instance))
  }))
  for (const list of [families, instances]) {
    for (const g of list) {
      assert.equal(g.n, size / list.length)
      assert.equal(g.white.n, g.black.n)
    }
    assert.equal(list.reduce((s, g) => s + g.points, 0), total.points)
  }
  return { ...total, families, instances }
}

// Il chiamante ha già verificato PGN, eventi, motori e orologi per flusso.
// La posizione nel vettore identifica univocamente apertura e colore.
// Il gruppo determina l'istanza e, insieme al turno, l'ID del libro locale.
function align(games, book) {
  assert.equal(book.length, 96, 'Calendario incompleto o esteso')
  assert.equal(games.length, 2 * size, 'Serie incompleta o estesa')
  for (let i = 0; i < 96; i += 16) {
    const rows = book.slice(i, i + 16)
    assert.deepEqual(rows.map(p => p.family).sort(), order, 'Blocco di famiglie non valido')
    for (const [j, p] of rows.entries()) {
      assert.equal(p.n, i + j + 1)
      assert.equal(p.block, 1 + i / 16)
    }
  }
  const aligned = { stabile: [], scudo: [] }
  for (const g of games) {
    assert(Object.hasOwn(streams, g.version))
    assert(Number.isInteger(g.opening) && g.opening >= 1 && g.opening <= 96)
    assert.equal(typeof g.white, 'boolean')
    assert.equal(g.instance, streams[g.version][(g.opening - 1) % 4])
    assert.equal(g.round, Math.ceil(g.opening / 4))
    assert.equal(g.localId, 2 * g.round - Number(g.white))
    assert.equal(g.id, (g.instance - 1) * 48 + g.localId)
    assert([0, 0.5, 1].includes(g.points))
    const expected = g.points === 0.5 ? '1/2-1/2' : g.white === (g.points === 1) ? '1-0' : '0-1'
    assert.equal(g.result, expected, 'Risultato e punti discordanti')
    const index = 2 * (g.opening - 1) + Number(!g.white)
    const list = aligned[g.version]
    assert.equal(list[index], undefined, 'Terna versione, apertura, colore duplicata')
    list[index] = g
  }
  for (const list of Object.values(aligned)) assert.equal(list.filter(Boolean).length, size)
  return aligned
}

export function analyze(games, book) {
  const data = align(games, book)
  const stabile = summary(data.stabile, book, 'stabile')
  const scudo = summary(data.scudo, book, 'scudo')
  const a = pairedGames(data.stabile, book), b = pairedGames(data.scudo, book)
  const pairs = book.map(({ n, block, family }, i) => ({
    opening: n, block, family, round: Math.ceil(n / 4),
    stabile: { ...a[i], instance: data.stabile[2 * i].instance },
    scudo: { ...b[i], instance: data.scudo[2 * i].instance },
    differencePoints: b[i].points - a[i].points
  }))
  const gain = scudo.points - stabile.points
  assert.equal(pairs.reduce((sum, p) => sum + p.differencePoints, 0), gain)
  const samples = bootstrap(stabile, scudo)
  const bounds = samples.boundsHalfPoints
  stabile.ci = bounds.stabile.map(percentage)
  scudo.ci = bounds.scudo.map(percentage)
  const degenerate = bounds.difference[0] === bounds.difference[1]
  return { stabile, scudo, difference: 100 * gain / size, ci: bounds.difference.map(percentage),
    verdict: verdict(bounds.difference), degenerate, pairs, bootstrap: samples }
}

const decimal = n => String(n).replace('.', ',')
const formatted = n => decimal(n.toFixed(2))
const percent = n => formatted(n) + '%'
const signed = n => (n > 0 ? '+' : '') + formatted(n)
const csv = rows => rows.map(row => row.join(',') + '\n').join('')

export function tables(r) {
  const lines = [
    '## Andrea contro Stockfish 19 limitato a 1800', '',
    'Differenza Scudo meno Stabile **' + signed(r.difference) + ' punti percentuali**. ' +
    'Intervallo descrittivo al 95% da ' + signed(r.ci[0]) + ' a ' + signed(r.ci[1]) +
    ' punti percentuali' + (r.degenerate ? ' (degenere)' : '') + '. Verdetto **' + r.verdict + '**.', '',
    'Una vittoria vale un punto, una patta mezzo punto. Tutti gli esiti sono dal lato di Andrea.', ''
  ]
  function table(title, rows) {
    lines.push('| ' + title + ' | Partite | Vittorie | Patte | Sconfitte | Punti | % punti |',
      '| --- | ---: | ---: | ---: | ---: | ---: | ---: |')
    for (const [name, g] of rows)
      lines.push('| ' + [name, g.n, g.wins, g.draws, g.losses, decimal(g.points), percent(g.percent)].join(' | ') + ' |')
    lines.push('')
  }
  table('Versione', [['Stabile', r.stabile], ['Scudo', r.scudo]])
  for (const [version, g] of [['Stabile', r.stabile], ['Scudo', r.scudo]]) {
    lines.push('### ' + version, '', 'Intervallo descrittivo al 95% da ' + percent(g.ci[0]) + ' a ' + percent(g.ci[1]) +
      (g.ci[0] === g.ci[1] ? ' (degenere, inconcludente).' : '.'), '')
    table('Colore', [['Bianco', g.white], ['Nero', g.black]])
    table('Famiglia', g.families.map(f => [f.family, f]))
    table('Istanza', g.instances.map(i => [i.instance, i]))
  }
  lines.push('Mulberry32 con seme 54066, 10.000 campioni. Ogni campione estrae con reinserimento 16 famiglie ' +
    'in ordine ASCII, includendo per ogni estrazione le sei aperture della famiglia con entrambe le versioni ' +
    'ed entrambi i colori. Estremi ai ranghi 250 e 9.750 contando da uno, dopo aver ordinato separatamente ' +
    'le due percentuali e la differenza appaiata calcolata in ciascun campione.', '',
    'Le aperture sono già note e Stockfish limitato può variare le scelte. La prova esplorativa non assegna ' +
    'un Elo ad Andrea e non autorizza promozioni.', '',
    '[Confronti appaiati per apertura](coppie.csv) · [Campioni in ordine di estrazione](bootstrap.csv)', '')
  const columns = p => [p.instance, p.white, p.black, p.points]
  const pairsCsv = csv([
    ['apertura', 'blocco', 'famiglia', 'turno', 'istanza_stabile', 'bianco_stabile', 'nero_stabile',
      'punti_stabile', 'istanza_scudo', 'bianco_scudo', 'nero_scudo', 'punti_scudo', 'differenza_punti'],
    ...r.pairs.map(p => [p.opening, p.block, p.family, p.round, ...columns(p.stabile), ...columns(p.scudo),
      p.differencePoints])
  ])
  const { stabile, scudo, difference } = r.bootstrap.halfPoints
  const bootstrapCsv = csv([
    ['campione', 'mezzi_punti_stabile', 'mezzi_punti_scudo', 'differenza_mezzi_punti',
      'percentuale_stabile', 'percentuale_scudo', 'differenza_pp'],
    ...stabile.map((a, i) => [i + 1, a, scudo[i], difference[i],
      percentage(a), percentage(scudo[i]), percentage(difference[i])])
  ])
  return { markdown: lines.join('\n'), pairsCsv, bootstrapCsv }
}
