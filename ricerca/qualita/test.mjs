import assert from 'node:assert/strict'
import { test } from 'node:test'
import { indexPositions, keys } from '../replica/simmetrie.mjs'
import { child, inspect, plan, play, start } from './base.mjs'
import { proposals } from './confronto.mjs'
import { calendar } from './calendario.mjs'
import { advantage, commonError, evaluate, judge, score } from './giudizio.mjs'
import { balance, bootstrap, checkPairs, verdict } from './analisi.mjs'
import { validate } from './uci.mjs'

const levels = (...values) => ({ levels: values.map((lower, i) => ({ depth: i + 1, lower, upper: lower })) })
const state = (fen, moves = []) => {
  const { board, history } = start(fen)
  for (const move of moves) play(board, history, move)
  return inspect(board, history, 'position fen ' + board.fen())
}

test('prospettiva del giocatore alla radice, anche quando muove il Nero', () => {
  for (const [moves, move] of [[[], 'e2e4'], [['e2e4'], 'e7e5']]) {
    const parent = state(undefined, moves)
    const c = child(parent, move)
    assert.equal(c.position, parent.position + ' moves ' + move)
    assert.equal(score({ ...c, ...levels(85) }, 1, false), -85)
    assert.equal(score({ ...c, ...levels(-24) }, 1, false), 24)
  }
  assert.equal(score(levels(29997), 1, false), 'M-')
  assert.equal(score(levels(-29998), 1, false), 'M+')
  assert.throws(() => score({ levels: [{ depth: 1, lower: 42, upper: 43 }] }, 1))
})

test('ordine dei matti, soglie inclusive, perdite comuni', () => {
  for (const [p, s, expected] of [[0, 49, 0], [-50, 0, 1], [51, 1, -1], [0, 'M+', 1],
    ['M-', -28000, 1], [28000, 'M+', 1], ['M+', 'M+', 0], ['M-', 'M-', 0], ['M+', 'M-', -1]]) {
    assert.equal(advantage(p, s), expected)
    assert.equal(advantage(s, p) + expected, 0)
  }
  assert.equal(commonError([-10, 0, 100]), 'cp')
  assert.equal(commonError([-10, 1, 100]), 'no')
  assert.equal(commonError(['M-', 0, 100]), 'matto-contrario')
  assert.equal(commonError(['M-', 1, 100]), 'no')
  assert.equal(commonError([300, 'M-', 'M+']), 'matto')
  assert.equal(commonError([300, 'M+', 'M+']), 'no')
})

test('profondità dei due figli distinta dalla terna, vincolo strettamente maggiore', () => {
  const item = { state: {}, free: { bestmove: 'r' }, children: new Map([
    ['p', levels(0, -200, 200)], ['s', levels(0, -300)], ['r', levels(-500)]
  ]) }
  const pair = { PVS: { bestmove: 'p', depth: 2 }, SogliaConferma: { bestmove: 's', depth: 1 } }
  const a = judge(item, pair)
  assert.deepEqual(a.duel, { status: 'stima', depth: 3, values: [200, 300] })
  assert.equal(a.sign, 1)
  assert.equal(a.common, 'incerto')
  assert.equal(a.triple.depth, 2)
  pair.SogliaConferma.depth = 3
  const b = judge(item, pair)
  assert.equal(b.duel.status, 'incerto')
  assert.equal(b.sign, 0)
  item.children.set('p', levels())
  assert.equal(judge(item, pair).duel.status, 'incerto')
  pair.PVS.bestmove = 's'
  item.children.set('r', levels(0, -400))
  pair.SogliaConferma.depth = 2
  const c = judge(item, pair)
  assert.equal(c.duel.status, 'uguali')
  assert.equal(c.sign, 0)
  assert.equal(c.common, 'cp')
})

test('matto prima della 75ª, stallo e materiale insufficiente, profondità esatte', () => {
  const parent = state('7k/8/5KQ1/8/8/8/8/8 w - - 149 80')
  const mate = child(parent, 'g6g7')
  assert.equal(mate.terminal, 'checkmate')
  const draw = child(parent, 'g6g5')
  assert.equal(draw.terminal, '75 moves')
  const stale = child(state('7k/8/5KQ1/8/8/8/8/8 w - - 0 1'), 'g6f7')
  assert.equal(stale.terminal, 'stalemate')
  const dead = child(state('7k/8/8/8/8/8/2r5/1K6 w - - 0 1'), 'b1c2')
  assert(dead.terminal)
  assert.equal(score(dead, null, false), 0)
  const children = new Map([['m', mate], ['d', draw], ['s', levels(-100, 80)]])
  assert.deepEqual(evaluate(['d', 'm'], children, 100, true), { status: 'certo', depth: null, values: [0, 'M+'] })
  assert.deepEqual(evaluate(['m', 's'], children, 2, false), { status: 'stima', depth: 3, values: ['M+', -80] })
  assert.throws(() => child(stale, 'h8h7'))
  assert.throws(() => child(parent, 'g6g6'))
})

test('reclamo dichiarabile sulla mossa, corrente, terza e quinta occorrenza', () => {
  const fifty = child(state('7k/8/5KQ1/8/8/8/8/8 w - - 99 80'), 'g6g5')
  assert(fifty.claim && !fifty.terminal)
  assert.equal(score({ ...fifty, ...levels(-300) }, 1, false), 0)
  assert.equal(score(levels(100), 1, true), 0)
  assert.equal(score(levels(-100), 1, true), 100)
  const cycle = ['g1f3', 'g8f6', 'f3g1', 'f6g8']
  const before = state(undefined, [...cycle, ...cycle.slice(0, 3)])
  assert(!before.claim)
  assert(child(before, 'f6g8').claim)
  assert.equal(state(undefined, Array(4).fill(cycle).flat()).terminal, 'fivefold repetition')
})

test('orbite e trasposizioni anche con contatori diversi', () => {
  const a = state(undefined, ['g1f3', 'g8f6', 'b1c3', 'b8c6'])
  const b = state(undefined, ['b1c3', 'b8c6', 'g1f3', 'g8f6'])
  const positions = indexPositions()
  const record = (id, fen) => ({ id, game: id, fen, ...keys(fen) })
  positions.add(record('a', a.fen))
  assert(positions.collision(record('b', b.fen)))
  assert(positions.collision(record('c', b.fen.split(' ').slice(0, 4).join(' ') + ' 0 10')))
  assert.equal(keys('7k/8/8/8/8/8/2P5/K7 w - - 0 1').orbit, keys('k7/8/8/8/8/8/5P2/7K w - - 0 1').orbit)
})

const sample = Array.from({ length: 400 }, (_, i) => ({ group: i < 200 ? 'ordinaria' : 'tattica',
  turn: i % 2 ? 'b' : 'w', id: 'r' + i, game: 'g' + i, orbit: 'o' + i }))

test('ordine bilanciato per strato e invertito, repliche uniche, denominatori', () => {
  const schedule = calendar(sample)
  const rows = schedule.filter(r => r.slot === 1)
  for (const { budget, rounds } of plan.blocks) {
    const first = rows.filter(r => r.budget === budget && r.rep === 1)
    assert.equal(first.length, 400)
    if (rounds === 2) {
      const second = rows.filter(r => r.budget === budget && r.rep === 2)
      first.forEach((p, i) => {
        assert.equal(second[i].id, p.id)
        assert.notEqual(second[i].mode, p.mode)
      })
    }
    for (const group of ['ordinaria', 'tattica']) for (const turn of ['w', 'b']) {
      const ids = new Set(sample.filter(r => r.group === group && r.turn === turn).map(r => r.id))
      assert.equal(first.filter(r => ids.has(r.id) && r.mode === 'PVS').length, 50)
    }
  }
  checkPairs(rows, sample)
  assert.throws(() => checkPairs(rows.slice(1), sample))
  assert.throws(() => checkPairs([...rows.slice(1), rows[1]], sample))
  const changed = structuredClone(sample)
  changed[0].orbit = changed[1].orbit
  assert.throws(() => checkPairs(rows, changed))
  const b = balance(rows.filter(r => r.budget === 't50').map((_, i) => ({
    sign: i === 0 ? 1 : 0, duel: { status: i === 0 ? 'stima' : i === 1 ? 'incerto' : 'uguali' }
  })))
  assert.equal(b.n, 800)
  assert.deepEqual([b.delta, b.worst, b.best], [0.125, 0, 0.25])
})

test('famiglia condivisa e partita ignota, blocchi interi e denominatore estratto', () => {
  const rows = []
  for (const p of [{ family: 'x', game: 'a', sign: 1 }, { family: 'x', game: 'b', sign: -1 },
    { family: null, game: 'x', sign: 1 }]) {
    for (const { budget, rounds } of plan.blocks)
      for (let rep = 1; rep <= rounds; rep++) rows.push({ ...p, budget, rep })
  }
  let i = 0
  const result = bootstrap(rows, () => ((i++) % 2) / 2)
  assert.equal(result.clusters, 2)
  assert.equal(i, 2 * plan.analysis.resamples)
  assert.deepEqual(result.ci.t50, [100 / 3, 100 / 3])
  assert.deepEqual(bootstrap(rows, () => 0).ci.t50, [0, 0])
  assert.deepEqual(bootstrap(rows, () => 0.99).ci.nodi, [100, 100])
})

test('criterio simmetrico e congiunto, nessun arrotondamento', () => {
  const t50 = { delta: 1, ci: [0.1, 1], worst: 0.01 }
  const gate = (override, delta = 0.1) => verdict({ t50: { ...t50, ...override }, t200: { delta } })
  assert.equal(gate({}), 'SogliaConferma promettente')
  assert.equal(gate({ delta: -1, ci: [-1, -0.5], best: -0.1 }, -1), 'PVS promettente')
  for (const o of [{ delta: 0.99999 }, { ci: [0, 1] }, { worst: 0 }]) assert.equal(gate(o), 'inconcludente')
  assert.equal(gate({}, 0), 'inconcludente')
  assert.equal(gate({}, -1), 'inconcludente')
})

test('protocollo incompleto rifiutato', () => {
  assert.throws(() => validate(state(), 'PVS', 'go movetime 50', { ns: 10, lines: ['bestmove e2e4'] }))
})

test('un figlio per proposta distinta, inclusa la libera, massimo dodici ricerche', () => {
  const pair = n => ({ PVS: { bestmove: 'p' + n }, SogliaConferma: { bestmove: 's' + n } })
  const free = { bestmove: 'p1' }
  assert.deepEqual(proposals([pair(1), pair(1)], free), ['p1', 's1'])
  const five = [1, 2, 3, 4, 5].map(pair)
  const other = { bestmove: 'r' }
  assert.equal(1 + proposals(five, other).length, 12)
  assert.throws(() => proposals([...five, pair(6)], other))
})

test('riserva e sforamento conservati, errore sulla mossa illegale', () => {
  const total = 'info string total nodes 1 qnodes 0 time 0 tthits 0 ttbytes 125829120 peakbytes 0 ' +
    'mode PVS probes 0 researches 0 evaluations 0 decisions 0 open 0 questions 0 interrupted 1'
  const check = (ns, move) => validate(state(), 'PVS', 'go movetime 50', { ns, lines: [total, 'bestmove ' + move] })
  assert.deepEqual(check(50000001, 'e2e4').summary, {
    bestmove: 'e2e4', depth: 0, nodes: 1, ns: 50000001, reserve: true, overrun: true
  })
  assert.equal(check(50000000, 'e2e4').overrun, false)
  assert.throws(() => check(1, 'e2e5'), /illegale/)
})
