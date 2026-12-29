// R01-REV3 · Le sessioni simulano le pipe. Le risposte storiche restano intatte.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { clocks, mate, verifyClocks, verifyMate } from '../orologi.mjs'
import { gamePlan, games, legalAnswer, startBoard, verifyGames } from '../partite.mjs'

const read = file => readFileSync(new URL('../../runs/20261224T104958708Z-R01/finale/' + file, import.meta.url))
const { plan } = JSON.parse(read('manifesto.json'))
const first = phase => JSON.parse(gunzipSync(read('grezzi/' + phase + '.jsonl.gz'))
  .toString().split('\n')[0]).raw
const final = first('games')
const timed = first('clocks')
const historic = first('mate')
const terminal = 'info string terminal stalemate'
const now = 'info string draw claim available now'
const withMove = 'info string draw claim available with '
const opening = 'e2e4 e7e5 f2f4 e5f4 e4e5 d8f6 g1f3 d7d5'.split(' ')
const cycle = ['b1c3', 'b8c6', 'c3b1', 'c6b8']
const config = { ...gamePlan, nodes: 1, openings: [opening], maxPlies: 20 }

function play(notices = () => [], requests = [], options = config) {
  const session = {
    async ready() {},
    async search({ position }) {
      requests.push(position)
      const ply = position.split(' ').slice(3).length + 1
      const move = cycle[(ply - 9) % 4]
      const lines = [...notices(ply, move),
        'info string total nodes 1 qnodes 0 time 0 tthits 0 ttbytes 125829120 peakbytes 1 mode PVS ' +
        'probes 0 researches 0 evaluations 0 decisions 0 open 0 questions 0 interrupted 0',
        'bestmove ' + move]
      return { lines, ns: 1 }
    }
  }
  return games({ old: session, new: session }, options)
}

for (const [notice, reason] of [[terminal, /Terminale/], [now, /Reclamo/], [withMove + 'b1c3', /Reclamo/]]) {
  test('Finale R01, semimossa 5 · ' + notice, () => {
    const raw = structuredClone(final)
    const reply = raw[0].replies[0]
    assert.equal(reply.ply, 5)
    assert.equal(reply.move, 'b1c3')
    reply.lines.splice(-2, 0, notice)
    assert.throws(() => verifyGames(raw, plan.games), reason)
  })
  test('B20, rifiuto prima del secondo go · ' + notice, async () => {
    const requests = []
    await assert.rejects(play(ply => ply === 9 ? [notice] : [], requests), reason)
    assert.equal(requests.length, 1)
  })
}

test('B20, reclamo facoltativo solo con la mossa che produce la terza occorrenza', async () => {
  const plain = verifyGames(await play(), config)
  const requests = []
  const raw = await play((ply, move) => ply === 17 ? [withMove + move] : [], requests)
  const result = verifyGames(raw, config)
  assert.deepEqual(result, plain)
  assert.equal(requests.length, 18)
  for (const game of result.summary.games) {
    assert.equal(game.plies, 17)
    assert.equal(game.reason, 'reclamo per triplice ripetizione')
  }
})

for (const notices of [[withMove + 'e2e4'], [now], [withMove + 'b1c3', withMove + 'b1c3']]) {
  test('B20, semimossa 17 · ' + notices.join(', '), async () => {
    const raw = await play()
    raw[0].replies.at(-1).lines.splice(-2, 0, ...notices)
    assert.throws(() => verifyGames(raw, config), /Reclamo/)
    const requests = []
    await assert.rejects(play(ply => ply === 17 ? notices : [], requests), /Reclamo/)
    assert.equal(requests.length, 9)
  })
}

for (const queen of ['d8e7', 'd8f6']) test('Reclamo alla 16ª con ' + queen, async () => {
  const options = { ...config, openings: [opening.with(5, queen)] }
  const notices = (ply, move) => ply === 16 ? [withMove + move] : []
  const pending = play(notices, [], options)
  if (queen === 'd8e7') {
    const { summary } = verifyGames(await pending, options)
    assert.deepEqual(summary.games.map(g => g.plies), [16, 16])
  } else await assert.rejects(pending, /Reclamo incompatibile con la storia/)
})

test('Un tratto tranquillo consente il reclamo a 100 semimosse, non a 99', async () => {
  const raw = await play()
  const lines = raw[0].replies[0].lines.slice()
  lines.splice(-2, 0, withMove + 'b1c3')
  const board = startBoard()
  const history = new Map()
  const check = () => legalAnswer(board, { lines, ns: 1 }, 'PVS', history)
  const initial = board.fen()
  board.load(initial.replace(' 0 1', ' 99 51'))
  assert.equal(check().move, 'b1c3')
  assert.equal(history.size, 0)
  board.load(initial.replace(' 0 1', ' 98 50'))
  assert.throws(check, /Reclamo incompatibile con la storia/)
  assert.equal(history.size, 0)
})

test('Orologi, falso stallo nella prima ricerca a tempo in rilettura', () => {
  const raw = structuredClone(timed)
  assert.equal(raw[1].request.go, 'go movetime 1')
  raw[1].response.lines.splice(-2, 0, terminal)
  assert.throws(() => verifyClocks(raw, plan.clocks), /Terminale/)
})
test('Orologi, nessuna richiesta dopo il falso stallo', async () => {
  let n = 0
  const session = { async search() {
    const response = structuredClone(timed[n++].response)
    if (n === 2) response.lines.splice(-2, 0, terminal)
    return response
  } }
  await assert.rejects(clocks({ old: session, new: session }, plan.clocks), /Terminale/)
  assert.equal(n, 2)
})
test('Mate, falso stallo nella risposta storica sotto stop in rilettura', () => {
  const raw = structuredClone(historic)
  raw.response.lines.splice(-2, 0, terminal)
  assert.throws(() => verifyMate(raw, false), /Terminale/)
})
test('Mate, nessuna ripartenza dopo lo stop con falso stallo', async () => {
  const raw = structuredClone(historic)
  raw.response.lines.splice(-2, 0, terminal)
  let n = 0
  await assert.rejects(mate({ async search() { return n++ ? raw.recovery : raw.response } }), /Terminale/)
  assert.equal(n, 1)
})

// La triplice chiude una partita arbitrata, ma resta reclamabile in analisi.
test('Orologi, una triplice già raggiunta consente la ricerca e il reclamo now', async () => {
  const root = { moves: [...cycle, ...cycle], clock: plan.clocks.roots[0].clock }
  const options = { ...plan.clocks, roots: [root], engines: ['old'], modes: ['PVS'] }
  let n = 0
  const session = { async search() {
    const response = structuredClone(timed[n++].response)
    response.lines.splice(-2, 0, now)
    return response
  } }
  const raw = await clocks({ old: session }, options)
  assert.equal(verifyClocks(raw, options).searches, 6)
})

const result = '[Result "1/2-1/2"]'
const cause = '[Termination "reclamo per triplice ripetizione"]'
const setup = '[SetUp "1"]\n[FEN "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 100 1"]'
const comment = text => text.replace('1. e4', '1. e4 {\n' + result + '\n}')
for (const [name, change, error] of [
  ['FEN con reclamo iniziale', s => s.replace(result, setup + '\n' + result), /PGN.*SetUp|PGN.*iniziale/],
  ['causa preceduta da spazio', s => s.replace(cause, ' [Termination "stallo"]\n' + cause), /PGN Termination/],
  ['risultato con tab', s => s.replace(result, '[Result\t"1-0"]\n' + result), /PGN Result/],
  ['risultato duplicato dopo riga vuota', s => s.replace(result, result + '\n\n [Result "1-0"]'), /PGN Result/],
  ['risultato solo nel commento', s => comment(s.replace(result + '\n', '')), /PGN Result/],
  ['risultato falso nascosto dal commento', s => comment(s.replace(result, ' [Result "1-0"]')), /PGN Result/],
  ['commento legittimo nel testo delle mosse', comment, null]
]) test('PGN B20 · ' + name, async t => {
  const raw = await play()
  const proto = Object.getPrototypeOf(startBoard())
  const original = proto.pgn
  t.mock.method(proto, 'pgn', function (options) {
    const text = original.call(this, options)
    const altered = change(text)
    assert.notEqual(altered, text)
    return altered
  })
  if (error) assert.throws(() => verifyGames(raw, config), error)
  else assert.equal(verifyGames(raw, config).summary.pgnVerified, 2)
})
