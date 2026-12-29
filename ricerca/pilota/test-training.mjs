// Solo linee artificiali già fissate. Il motore (opzionale) riceve FEN per
// --features, mai richieste di mosse. Le copie servono a coprire i vincoli ID.
import assert from 'node:assert/strict'
import { gameFromStart } from '../banco/partite.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { BASE, features, probabilities, score, train, validate, weightText } from './training.mjs'

const exe = process.argv[2]
assert.equal(weightText(BASE), 'Andrea-P03-01-v1\n7 4 2 14 -2 4 100\n')
assert.throws(() => weightText([7, 4, 2, 14, 1, 4, 100]))
assert.throws(() => weightText([7, 4, 2, 14, -2, 4, 201]))
assert.throws(() => weightText(BASE.slice(1)))
assert.throws(() => weightText([7.5, 4, 2, 14, -2, 4, 100]))
const passed = features('k7/8/8/8/3p3P/8/8/7K b - - 0 1')
assert.deepEqual(passed, [-6, -1, 0, 0, 0, 0, 0, -10])
assert.equal(score(passed, [7, 4, 2, 14, -2, 4, 17]), -14)
assert.equal(score([30000, 0, 0, 0, 0, 0, 0, 0], BASE), 28000)
assert.equal(features('k7/8/2p5/3P4/8/8/8/7K w - - 0 1')[7], 0)
assert.equal(features('k7/8/3P4/3P4/8/8/8/7K w - - 0 1')[7], 30)
assert.deepEqual(features('6qk/8/8/8/3K4/8/8/1Q6 b - - 0 1').slice(5, 7), [0, 12])
assert.deepEqual(features('6qk/8/8/8/3K4/1N6/8/1Q6 w - - 0 1').slice(5, 7), [12, 0])
assert.deepEqual(probabilities(-28000, { scale: 1, b: -20 }), [0, 0, 1])
assert.deepEqual(probabilities(0, { scale: 10, b: 0 }), [1 / 3, 1 / 3, 1 / 3])

const orbit = board => keys(board.fen()).orbit
const books = new Set([orbit(gameFromStart([]).board)]), continuations = new Set()
function fixture(line, fase = 1) {
  const [book, ...moves] = line.split(' ')
  const game = gameFromStart([book])
  const fen = game.board.fen()
  books.add(orbit(game.board))
  for (const move of moves) {
    assert(!game.end())
    game.play(move)
    if (fase === 1) continuations.add(orbit(game.board))
  }
  assert(game.end())
  return { fase, bianco: 'S', nero: 'S', famiglia: 'sintetica', mosse: [book], fen, ...game.end(),
    final: game.board.fen(), replies: moves.map(move => ({ move })) }
}
const black = fixture('f2f3 e7e5 g2g4 d8h4')
const white = fixture('e2e4 h7h5 d1h5 e7e5 f1c4 b8c6 h5f7')
const draw = fixture('e2e4 f7f6 d1h5 g7g6 h5d1 b8c6 b1c3 a7a6 a2a3 h7h6 h2h3 b7b6 b2b3 d7d6 d2d3 e7e6 f2f3 ' +
  'c6b8 c3b1 b8c6 b1c3 c6b8 c3b1 b8c6 b1c3')
const other = fixture('e2e3 e7e5 f1c4 b8c6 d1f3 d7d6 f3f7', 2)
// Una posizione di libro coincide con una continuazione non terminale.
books.add(orbit(gameFromStart(['e2e4', 'f7f6']).board))
const inputs = Array.from({ length: 480 }, (_, i) => ({ ...([draw, white][i] ?? black), id: 1 + i }))
const held = Array.from({ length: 120 }, (_, i) => ({ ...(i === 0 ? other : black), id: 481 + i, fase: 2 }))
const blocked = new Set([...books, ...continuations])

const result = train(inputs.toReversed(), books, exe)
const { sample, model, weights } = result
assert.deepEqual(train(inputs, books), result)
assert.equal(weightText(model.weights), weights)
assert.equal(model.usable, 3)
assert.equal(model.empty.length, 477)
assert.equal(model.empty[0].skipped.duplicate, 2)
assert.deepEqual(sample.games[0].rows.map(r => r.ply), [4, 6, 7, 8, 10, 11, 13, 14, 16, 17, 18, 20])
assert.equal(sample.games[0].skipped.excluded, 1)
assert.equal(sample.games[0].skipped.check, 1)
assert(sample.games[0].skipped.duplicate && sample.games[0].skipped.excess)
assert(model.objective < model.lossS && model.distinct)
assert(model.trace.every((step, i, a) => i === 0 || step.objective <= a[i - 1].objective))

function verify(sample, metrics, excluded) {
  const selected = new Set()
  const sums = { S: 0, C: 0 }
  for (const g of sample.games) {
    if (!g.rows.length) continue
    for (const r of g.rows) {
      const board = gameFromStart(g.moves.slice(0, r.ply)).board
      assert(r.ply > g.bookPlies && r.ply < g.moves.length && !board.inCheck())
      assert.equal(r.fen, board.fen())
      assert.equal(r.key, orbit(board))
      assert(!selected.has(r.key) && !excluded.has(r.key))
      selected.add(r.key)
      const y = ['1-0', '1/2-1/2', '0-1'].indexOf(g.result)
      for (const which of ['S', 'C']) {
        const p = r['p' + which]
        assert(Math.abs(1 - p.reduce((a, b) => a + b)) < 1e-14)
        assert.deepEqual(p, probabilities(r[which], model))
        sums[which] -= Math.log(p[y]) / (g.rows.length * metrics.usable)
      }
    }
  }
  assert.equal(selected.size, metrics.count)
  for (const which of ['S', 'C']) assert(Math.abs(sums[which] - metrics['loss' + which]) < 1e-12)
}

verify(sample, model, books)
const frozen = JSON.stringify(model)
const val = validate(held, blocked, model, exe)
assert.equal(JSON.stringify(model), frozen)
assert.equal(val.metrics.usable, 1)
assert.equal(val.metrics.empty[0].skipped.excluded, 2)
assert.deepEqual(validate(held.toReversed(), blocked, model), val)
verify(val.sample, val.metrics, blocked)
assert.throws(() => train(inputs.slice(1), books), /Fase incompleta/)
assert.throws(() => train([{ ...inputs[0], id: 2 }, ...inputs.slice(1)], books), /ID mancante/)
assert.throws(() => train([{ ...inputs[0], result: '1-0' }, ...inputs.slice(1)], books), /Esito non regolare/)
assert.throws(() => validate(held, books, model), /Esclusioni/)
const missing = new Set(blocked)
assert(missing.delete(keys(white.final).orbit))
assert.throws(() => validate(held, missing, model), /Esclusioni/)
assert.throws(() => validate(held, blocked, { ...model, weights: BASE }), /Pesi diversi/)
assert.throws(() => validate([{ ...held[0], fase: 3 }, ...held.slice(1)], blocked, model))
console.log(JSON.stringify({ fixtures: 4, featuresRelease: Boolean(exe), offline: true,
  sampling: true, deduplication: true, equalGameWeight: true, frozenValidation: true, separation: true }))
