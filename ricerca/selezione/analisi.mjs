import assert from 'node:assert/strict'
import { pairedGames, scorecard, describe } from '../passati/statistiche.mjs'
import { plan } from './base.mjs'
import { llr, limit } from './sprt.mjs'

const decide = value => value >= limit ? 'sprt_h1' : value <= -limit ? 'sprt_h0' : null

// Ogni riga è un prefisso indipendente dai decimali stampati da fastchess.
// LLR e limiti si applicano solo dopo la seconda partita della coppia.
export function trajectory(pairs) {
  const counts = [0, 0, 0, 0, 0]
  let wins = 0, draws = 0, losses = 0
  return pairs.map((pair, i) => {
    for (const points of [pair.white, pair.black]) {
      if (points === 1) wins++
      else if (points === 0.5) draws++
      else if (points === 0) losses++
      else assert.fail('Punteggio inatteso')
    }
    assert.equal(pair.points, pair.white + pair.black)
    counts[pair.points * 2]++
    const value = llr(counts)
    assert(Number.isFinite(value))
    return { ...pair, n: i + 1, wins, draws, losses, total: wins + draws / 2,
      counts: [...counts], llr: value, boundary: decide(value) }
  })
}

export function stopping(rows, reason) {
  assert(rows.length && rows.length <= plan.rounds)
  const first = rows.find(row => decide(row.llr))
  if (first) {
    assert.equal(first.n, rows.length, 'Partite successive alla prima soglia')
    assert.equal(reason, decide(first.llr), 'Soglia discordante')
    return first.llr > 0 ? 'positiva' : 'negativa'
  }
  assert.equal(rows.length, plan.rounds, 'Arresto anticipato senza soglia')
  assert.equal(reason, 'completed')
  return 'inconcludente'
}

// -ratinginterval 2 usa le coppie. I riepiloghi dell'arbitro mostrano
// soltanto due decimali, la decisione viene invece verificata su ogni riga.
export function verifyPrinted(output, rows) {
  const reports = []
  let row, penta
  for (const line of output.split('\n')) {
    if (line.startsWith('Games: ')) {
      const match = line.match(/^Games: (\d+), Wins: (\d+), Losses: (\d+), Draws: (\d+), Points: ([\d.]+)/)
      assert(match && !row)
      const [games, wins, losses, draws, points] = match.slice(1).map(Number)
      assert.equal(games, 2 * Math.min(rows.length, 2 * (reports.length + 1)))
      row = rows[games / 2 - 1]
      penta = false
      assert.deepEqual([wins, losses, draws, points], [row.wins, row.losses, row.draws, row.total])
    } else if (line.startsWith('Ptnml(0-2): ')) {
      assert(row && !penta)
      penta = true
      const counts = JSON.parse(line.match(/\[[^\]]+\]/)[0])
      assert.deepEqual(counts, row.counts)
    } else if (line.startsWith('LLR: ')) {
      const printed = Number(line.split(' ')[1])
      assert(row && penta && Math.abs(printed - row.llr) <= 0.00500000001, 'LLR stampato discordante')
      reports.push({ n: row.n, printed })
      row = undefined
    }
  }
  assert(!row && reports.length === Math.ceil(rows.length / 2))
  assert.equal(reports.at(-1).n, rows.length)
  return reports
}

export function analyze(games, book, audit, output) {
  assert(games.length > 0 && !(games.length % 2))
  const pairs = pairedGames(games, book.slice(0, games.length / 2))
  const rows = trajectory(pairs)
  const verdict = stopping(rows, audit.stop)
  const printed = verifyPrinted(output, rows)
  const totals = scorecard(games), last = rows.at(-1)
  assert.equal(last.total, totals.points)
  const families = Object.entries(Object.groupBy(rows, r => r.family))
    .map(([family, group]) => ({ family, n: group.length, points: group.reduce((s, r) => s + r.points, 0) }))
  const reasons = Object.fromEntries(Object.entries(Object.groupBy(games, g => g.reason))
    .map(([key, group]) => [key, group.length]))
  const extremes = f => rows.reduce((a, b) => f(b.llr, a.llr) ? b : a)
  return { verdict, audit, ...totals, white: scorecard(games.filter(g => g.white)),
    black: scorecard(games.filter(g => !g.white)), reasons, distribution: last.counts, limit, llr: last.llr,
    min: extremes((x, y) => x < y), max: extremes((x, y) => x > y),
    plies: describe(games.map(g => g.plies)), durationMs: describe(games.map(g => g.durationMs)),
    families, printed, rows, games }
}
