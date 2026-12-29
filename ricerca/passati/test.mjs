import assert from 'node:assert/strict'
import { test } from 'node:test'
import { engineTrace, parsePgn, terminal } from './partite.mjs'
import { Chess } from '../qualita/base.mjs'
import { calendar, plan, sample } from './base.mjs'
import { cost, summarize, withinBudget } from './diagnosi.mjs'
import { admissible, bootstrap, describe, pairedGames, statistics } from './statistiche.mjs'

test('Due giri bilanciati per strato e invertiti per ciascuna radice', () => {
  const schedule = calendar()
  const byId = new Map(sample.map(p => [p.id, p]))
  for (const go of plan.blocks) {
    const first = schedule.filter(r => r.go === go && r.slot === 1)
    const strata = Object.groupBy(first, r => {
      const p = byId.get(r.id)
      return [p.group, p.turn, r.rep, r.role].join('/')
    })
    assert.equal(Object.keys(strata).length, 16)
    assert(Object.values(strata).every(g => g.length === 50))
    assert.equal(new Set(first.slice(0, 400).map(p => p.id)).size, 400)
    first.slice(0, 400).forEach((a, i) => {
      const b = first[400 + i]
      assert.equal(a.id, b.id)
      assert.notEqual(a.role, b.role)
    })
  }
})

test('Costo sulle somme, soglia inclusiva sui ns, nessun arrotondamento', () => {
  assert.equal(cost(100 + 900, 200 + 800), 0)
  assert(withinBudget(1000, 1100))
  assert(!withinBudget(10000000, 11000001))
  assert.throws(() => cost(0, 5))
  assert(admissible(true, true, 64, 0))
  for (const args of [[false, true, 64, 0], [true, false, 64, 0], [true, true, 63, 0], [true, true, 64, 1]])
    assert(!admissible(...args))
})

test('Riserve e sforamenti nel denominatore, soluzioni solo per le tattiche', () => {
  const a = { bestmove: 'a2a3', depth: 0, ns: 51000000, nodes: 1, reserve: true, overrun: true }
  const b = { bestmove: 'e2e4', depth: 4, ns: 49000000, nodes: 2000, reserve: false, overrun: false }
  const data = summarize([
    { id: 'x', riferimento: a, candidato: b, solution: 'e2e4' },
    { id: 'y', riferimento: b, candidato: b, solution: null }
  ])
  assert.equal(data.n, 2)
  assert.equal(data.changed, 1)
  assert.equal(data.riferimento.depth, 2)
  assert.equal(data.riferimento.ns, 100000000)
  assert.equal(data.riferimento.reserves, 1)
  assert.equal(data.riferimento.overruns, 1)
  assert.equal(data.tactics, 1)
  assert.equal(data.candidato.agreements, 1)
  assert.equal(data.riferimento.agreements, 0)
})

test('Punteggio per colore e tutti i cinque risultati di coppia', () => {
  const book = Array.from({ length: 5 }, (_, i) => ({ family: 'f' + i }))
  const games = [[0, 0], [0, 0.5], [1, 0], [0.5, 1], [1, 1]].flatMap((values, i) =>
    values.map((points, j) => ({ opening: i + 1, white: j === 0, points, plies: 50, durationMs: 2000, reason: 'test' })))
  const stats = statistics(games, book)
  assert.deepEqual(stats.distribution, [1, 1, 1, 1, 1])
  assert.deepEqual([stats.wins, stats.draws, stats.losses, stats.percent], [4, 2, 4, 50])
  assert.deepEqual([stats.white.wins, stats.black.wins], [2, 2])
  assert.throws(() => pairedGames(games.slice(1), book))
  assert.throws(() => pairedGames(games.toReversed(), book))
  games[0].white = false
  assert.throws(() => pairedGames(games, book))
})

test('Ricampionamento di famiglie intere con entrambe le partite', () => {
  const pairs = [{ family: 'b', points: 2 }, { family: 'a', points: 0 },
    { family: 'a', points: 1 }, { family: 'b', points: 2 }]
  let draws = 0
  assert.deepEqual(bootstrap(pairs, () => { draws++; return 0 }).ci, [25, 25])
  assert.equal(draws, 20000)
  assert.deepEqual(bootstrap(pairs, () => 0.9).ci, [100, 100])
  assert.deepEqual(describe([1, 3, 5]), { mean: 3, sd: 2, median: 3, min: 1, max: 5 })
})

test('PGN troncato o con risultato discordante, finali dalle regole', () => {
  const pgn = '[PlyCount "4"]\n[Result "0-1"]\n\n1. f3 {book} e5 {book} 2. g4 {tl=1.3s} Qh4# {tl=1.2s} 0-1'
  const { moves } = parsePgn(pgn)
  const board = new Chess()
  assert.throws(() => terminal(board))
  for (const { san } of moves) board.move(san, { strict: true })
  assert.deepEqual(terminal(board), ['0-1', 'matto'])
  assert.throws(() => parsePgn(pgn.slice(0, -3)))
  assert.throws(() => parsePgn(pgn.slice(0, -3) + '1-0'))
  assert.throws(() => parsePgn(pgn.replace('Count "4"', 'Count "5"')))
  const repeat = new Chess()
  for (let i = 0; i < 2; i++) for (const move of ['Nf3', 'Nf6', 'Ng1', 'Ng8']) repeat.move(move)
  assert.deepEqual(terminal(repeat), ['1/2-1/2', 'triplice ripetizione'])
})

test('avvio dei due binari e PVS in ogni ricerca', () => {
  const prefix = '[Engine] [12:00:00] <  2>  Candidato '
  const lines = ['Starting engine Candidato at candidato.exe', 'Starting engine Riferimento at riferimento.exe',
    ...plan.options.slice(1).map(cmd => prefix + '<--- ' + cmd),
    prefix + '<--- position startpos', prefix + '<--- go wtime 2020 btime 2020 winc 20 binc 20',
    prefix + '---> info string total nodes 42 ttbytes 125829120 mode PVS probes 0', prefix + '---> bestmove e2e4']
  const trace = lines.join('\n')
  assert.equal(engineTrace(trace).searches[0].move, 'e2e4')
  assert.throws(() => engineTrace(trace.replace('riferimento.exe', 'candidato.exe')))
  assert.throws(() => engineTrace(trace.replace('mode PVS', 'mode AlphaBeta')))
  assert.throws(() => engineTrace(trace.replace('value PVS', 'value Soglia')))
  assert.throws(() => engineTrace(lines.slice(0, -1).join('\n')))
})
