// Da radice: node --test --test-reporter=spec ricerca/banco/test/partite.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { gamePlan, games, startBoard, verifyGames } from '../partite.mjs'
import { positionData } from '../piano.mjs'

const A = 'e2e4 e7e5 f2f4 e5f4 e4e5 d8e7 g1f3 d7d5'.split(' ')
const B = A.with(5, 'd8f6')
const cycle = ['b1c3', 'b8c6', 'c3b1', 'c6b8']
const draw = ['1/2-1/2', 'reclamo per triplice ripetizione']
const incomplete = ['*', 'incompleta al limite di semimosse']

function answer(move) {
  const total = 'info string total nodes 1 qnodes 0 time 0 tthits 0 ttbytes 125829120 peakbytes 1 mode PVS ' +
    'probes 0 researches 0 evaluations 0 decisions 0 open 0 questions 0 interrupted 0'
  return { lines: [total, 'bestmove ' + move], ns: 1 }
}

async function play(opening, maxPlies, loop = cycle) {
  const config = { ...gamePlan, nodes: 1, openings: [opening], maxPlies }
  const requests = []
  const session = engine => ({
    async ready(options) { assert(options.includes('setoption name SearchMode value PVS')) },
    async search({ position, go }) {
      assert.equal(go, 'go nodes 1')
      const moves = position.split(' ').slice(3)
      const index = moves.length - opening.length
      assert.deepEqual(moves, opening.concat(Array.from({ length: index }, (_, i) => loop[i % loop.length])))
      if (!index) requests.push([])
      requests.at(-1).push(engine)
      return answer(loop[index % loop.length])
    }
  })
  const raw = await games({ old: session('old'), new: session('new') }, config)
  return { raw, config, requests }
}

// Attese stabilite dalla sequenza delle mosse, indipendenti dall'arbitro.
for (const [label, opening, maxPlies, plies, result, loop] of [
  ['A', A, 16, 16, draw], ['A', A, 20, 16, draw], // 8, 12, 16
  ['B', B, 16, 16, incomplete], ['B', B, 20, 17, draw], // 9, 13, 17
  ['Iniziale', [], 12, 8, draw], // 0, 4, 8
  ['Arrocco', ['h2h3', 'h7h6'], 16, 12, draw, ['h1h2', 'h8h7', 'h2h1', 'h7h8']] // 4, 8, 12
]) test(label + ' con limite ' + maxPlies + ' a colori invertiti', async () => {
  const { config, raw, requests } = await play(opening, maxPlies, loop)
  const { summary, pgn } = verifyGames(raw, config)
  for (const [i, g] of summary.games.entries())
    console.log(label, 'limite', maxPlies, g.white + '/' + g.black, 'go', requests[i].length,
      'semimosse', g.plies, g.result, g.reason, 'grezzi e PGN riletti')
  assert.equal(summary.pgnVerified, 2)
  for (const [i, g] of summary.games.entries()) {
    const [white, black] = i ? ['new', 'old'] : ['old', 'new']
    const count = plies - opening.length
    assert.deepEqual([g.white, g.black, g.plies, g.result, g.reason], [white, black, plies, ...result])
    assert.equal(g.spent.visits, count)
    assert.deepEqual(requests[i], Array.from({ length: count }, (_, j) => j % 2 ? black : white))
  }
  assert.equal(pgn.split('[Termination "' + result[1] + '"]').length - 1, 2)
})

test('Analisi UCI oltre la terza occorrenza, fine alla quinta', () => {
  for (const [opening, ep, last] of [[A, false, 24], [B, true, 25]]) {
    const moves = [...opening]
    const read = () => positionData('position startpos moves ' + moves.join(' '))
    assert.equal(read().legal.includes('e5d6'), ep)
    while (moves.length < last) moves.push(cycle[moves.length % 4])
    const final = moves.pop()
    assert.equal(read().terminal, undefined)
    moves.push(final)
    assert.equal(read().terminal, 'fivefold repetition')
    moves.push(cycle[moves.length % 4])
    assert.throws(read, /Mossa dopo il termine automatico/)
  }
})

test('Apertura conclusa alla 16ª o proseguita oltre la patta', async () => {
  const ended = [...A, ...cycle, ...cycle]
  await assert.rejects(play(ended, 20), /Apertura/)
  assert.throws(() => startBoard([...ended, cycle[0]]), /Apertura oltre il termine/)
})

test('A, rifiuto della falsa incompleta alla 16ª nei grezzi', async () => {
  const { raw, config } = await play(A, 16)
  const bad = structuredClone(raw)
  Object.assign(bad[0], { result: incomplete[0], reason: incomplete[1] })
  assert.throws(() => verifyGames(bad, config), assert.AssertionError)
})

test('A, rifiuto della patta tardiva alla 17ª con una risposta legale in più', async () => {
  const { raw, config } = await play(A, 20)
  const bad = structuredClone(raw)
  const moves = [...A, ...cycle, ...cycle]
  const board = startBoard(moves)
  const move = cycle[0]
  board.move(move)
  bad[0].replies[8] = { engine: 'old', ply: 17, position: 'position startpos moves ' + moves.join(' '),
    go: 'go nodes 1', timeoutMs: config.timeoutMs, ...answer(move), move }
  bad[0].final = board.fen()
  assert.throws(() => verifyGames(bad, config), /Mossa successiva al termine/)
})

test('B, rifiuto di risultato, causa e arresto anticipato errati', async () => {
  const { raw, config } = await play(B, 20)
  for (const change of [{ result: '1-0' }, { reason: 'stallo' }]) {
    const bad = structuredClone(raw)
    Object.assign(bad[1], change)
    assert.throws(() => verifyGames(bad, config), assert.AssertionError)
  }
  const early = structuredClone(raw)
  early[0].replies.pop()
  early[0].final = startBoard([...B, ...cycle, ...cycle]).fen()
  assert.throws(() => verifyGames(early, config), /Partita troncata/)
})

test('PGN, rifiuto di intestazioni, marcatore e arresto alterati in memoria', async t => {
  const { raw, config } = await play(B, 20)
  const proto = Object.getPrototypeOf(startBoard())
  const { pgn } = proto
  for (const [from, to, error] of [
    ['[Result "1/2-1/2"]', '[Result "*"]', /Intestazione PGN Result/],
    [draw[1], 'stallo', /Intestazione PGN Termination/],
    ['[Termination ', '[Termination "stallo"]\n[Termination ', /Intestazione PGN Termination/],
    [/1\/2-1\/2$/, '*', /Risultato finale del PGN/],
    [/9\. Nc3\s+1\/2-1\/2$/, '1/2-1/2', /Esito del PGN incoerente/],
    [/1\/2-1\/2$/, 'Nc6 1/2-1/2', /PGN oltre il termine/]
  ]) {
    const altered = t.mock.method(proto, 'pgn', function (options) {
      return pgn.call(this, options).replace(from, to)
    })
    assert.throws(() => verifyGames(raw, config), error)
    altered.mock.restore()
  }
})

test('R01 finale, quattro matti e PGN identici ai byte pubblicati', () => {
  const read = file => readFileSync(new URL('../../runs/20261224T104958708Z-R01/finale/' + file, import.meta.url))
  const { raw } = JSON.parse(gunzipSync(read('grezzi/games.jsonl.gz')))
  const { summary, pgn } = verifyGames(raw, JSON.parse(read('manifesto.json')).plan.games)
  assert.deepEqual(Buffer.from(pgn), read('derivati/partite.pgn'))
  assert.equal(summary.pgnVerified, 4)
  assert.deepEqual(summary.games.map(g => g.plies), [125, 125, 99, 99])
  for (const g of summary.games) {
    assert.deepEqual([g.result, g.reason], ['1-0', 'matto'])
    console.log('R01 PGN', g.round, g.white + '/' + g.black, g.result, g.reason, 'semimosse', g.plies)
  }
})
