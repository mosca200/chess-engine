import assert from 'node:assert/strict'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { open } from '../sessione.mjs'
import { gamePlan, games, verifyGames } from '../partite.mjs'
import { clockPlan, clocks, mate, verifyClocks, verifyMate } from '../orologi.mjs'

const fixtureArgs = [fileURLToPath(import.meta.url), '--fixture']

function answer(mode, move, ns = 1e6, depth = 2) {
  const lines = []
  for (let d = 1; d <= depth; ++d) {
    if (mode.startsWith('Soglia')) lines.push('info string interval depth ' + d + ' lower 0 upper 0')
    lines.push('info depth ' + d + ' score cp 0 nodes ' + d + ' time 0 pv ' + move)
  }
  lines.push('info string total nodes ' + depth + ' qnodes 0 time 0 tthits 0 ttbytes 125829120 peakbytes 1 mode ' +
    mode + ' probes 0 researches 0 evaluations 0 decisions ' + depth + ' open 0 questions 0 interrupted 0')
  lines.push('bestmove ' + move)
  return { lines, ns }
}

// Il processo figlio non avvia il motore e non usa gli archivi storici.
function fixture() {
  let position, duplicate = false, stuck = false
  createInterface({ input: process.stdin }).on('line', line => {
    if (line === 'uci') console.log('id name test\nuciok')
    else if (line.startsWith('position ')) position = line
    else if (line === 'isready') {
      if (duplicate) console.log('bestmove e2e4')
      console.log('readyok')
    } else if (line === 'go mate 1') {
      if (process.argv[3] === 'new') console.log('info string errore parametro go non supportato mate\nbestmove 0000')
    } else if (process.argv[3] && (line === 'stop' || line === 'go depth 2')) {
      // Recupero simulato con una visita di quiescenza oltre il minimo.
      console.log('info depth 1 score cp 0 nodes 21 time 0 pv e2e4')
      console.log('info depth 2 score cp 0 nodes 82 time 0 pv e2e4')
      console.log('info string total nodes 82 qnodes 60 time 0 tthits 0 ttbytes 125829120 peakbytes 1 ' +
        'mode AlphaBeta probes 0 researches 0 evaluations 60 decisions 2 open 0 questions 0 interrupted 0')
      console.log('bestmove e2e4')
    } else if (line === 'go exit') process.exit(1)
    else if (line === 'go stderr') console.error('dati inattesi')
    else if (line === 'go infinite' || line === 'go timeout') console.log('info depth 1')
    else if (line === 'stop') console.log('bestmove e2e4')
    else if (line === 'quit') {
      if (stuck) setInterval(() => {}, 100)
      else process.exit(0)
    } else if (line.startsWith('go ')) {
      if (line === 'go hang') stuck = true
      if (line === 'go late') duplicate = true
      console.log('info string ' + position)
      console.log('bestmove e2e4')
      if (line === 'go twice') console.log('bestmove e2e4')
    }
  })
}

async function transportTests() {
  const start = opts => open(process.execPath, { args: fixtureArgs, ...opts })
  const s = await start()
  try {
    assert.deepEqual(s.greeting, ['id name test', 'uciok'])
    const position = 'position startpos'
    const first = await s.search({ position, go: 'go nodes 0' })
    assert.deepEqual(first.lines, ['info string ' + position, 'bestmove e2e4'])
    assert(Number.isSafeInteger(first.ns) && first.ns > 0)
    assert.deepEqual((await s.search({ go: 'go nodes 1' })).lines, first.lines)
    await assert.rejects(s.search({ go: 'go nodes 1\nquit' }), /Una riga/)
    const active = s.search({ go: 'go infinite', readyDuring: true, stopAfterMs: 30 })
    await assert.rejects(s.ready(), /concorrenti/)
    const stop = await active
    assert.deepEqual(stop.lines, ['info depth 1', 'bestmove e2e4'])
    assert(stop.readyNs > 0 && stop.readyNs < stop.stopNs && stop.stopNs < stop.ns)
    assert.deepEqual((await s.search({ go: 'go depth 1' })).lines, first.lines)
  } finally { await s.close() }
  await s.close()
  await assert.rejects(s.ready(), /chiusa/)
  for (const [go, error] of [
    ['go twice', /fuori turno|inattesa/],
    ['go late', /inattesa/],
    ['go timeout', /Timeout UCI/],
    ['go exit', /prematuramente/],
    ['go stderr', /stderr UCI/]
  ]) {
    const test = await start()
    await assert.rejects(test.search({ go, timeoutMs: 250 }), error)
    await assert.rejects(test.close(), error)
  }
  const stuck = await start({ closeMs: 150 })
  await stuck.search({ go: 'go hang' })
  await assert.rejects(stuck.close(), /Timeout UCI quit/)
  await assert.rejects(open(fileURLToPath(import.meta.url) + '.missing'), /ENOENT/)
  console.log('OK · sessione UCI, barriere, riavvio, timeout, chiusura, duplicati e guasti del processo')
}

async function gamesTests() {
  const mateLine = ['f2f3', 'e7e5', 'g2g4', 'd8h4']
  const cycle = ['g1f3', 'g8f6', 'f3g1', 'f6g8']
  const plan = { ...gamePlan, openings: [mateLine.slice(0, 2), cycle] }
  const session = {
    async ready(options) { assert(options.includes('setoption name SearchMode value PVS')) },
    async search({ position, go }) {
      assert.equal(go, 'go nodes 4096')
      const moves = position.split(' ').slice(3)
      const line = moves[0] === 'f2f3' ? mateLine : [...cycle, ...cycle]
      assert.deepEqual(moves, line.slice(0, moves.length))
      return answer('PVS', line[moves.length])
    }
  }
  const sessions = { old: session, new: session }
  const raw = await games(sessions, plan)
  const { summary, pgn } = verifyGames(raw, plan)
  assert.equal(summary.searches, 12)
  assert.deepEqual(summary.games.map(g => g.spent.visits), [4, 4, 8, 8])
  assert(summary.games.every(g => g.spent.atLimit === 0 && g.spent.min === 2 && g.spent.max === 2))
  assert.deepEqual(summary.pairs.map(p => [p.common, p.identical]), [[2, true], [4, true]])
  assert.equal(summary.pgnVerified, 4)
  assert.equal(summary.completed, 4)
  assert.deepEqual(summary.games.map(g => [g.result, g.reason]), [
    ['0-1', 'matto'], ['0-1', 'matto'],
    ['1/2-1/2', 'reclamo per triplice ripetizione'], ['1/2-1/2', 'reclamo per triplice ripetizione']
  ])
  assert.match(pgn, /Qh4# 0-1/)
  const cap = { ...plan, maxPlies: 6 }
  assert.equal(verifyGames(await games(sessions, cap), cap).summary.incomplete, 2)
  for (const damage of [
    a => { a[0] = a[1] },
    a => { a[0].replies.pop() },
    a => { a[0].replies[1].position = 'position startpos' },
    a => { a[0].replies[1].move = 'd8d1' },
    a => { a[0].final = '' }
  ]) {
    const changed = structuredClone(raw)
    damage(changed)
    assert.throws(() => verifyGames(changed, plan))
  }
  await assert.rejects(games({ ...sessions, old: {
    ...session, async search() { throw new Error('Timeout UCI sintetico') }
  } }, plan), error => error.games[0].timeouts === 1 && error.games[0].errors.length === 1)
  console.log('OK · partita, storia, matto, reclamo, limite, colori invertiti, PGN e copie alterate')
}

async function clockTests() {
  for (const version of ['old', 'new']) {
    const session = await open(process.execPath, { args: [...fixtureArgs, version] })
    try {
      const raw = await mate(session, 50)
      assert.equal(verifyMate(raw, version === 'new').forcedStop, version === 'old')
      assert.throws(() => verifyMate(raw, version !== 'new'))
    } finally { await session.close() }
  }
  let mode, move
  const session = { async search({ options, position, go }) {
    if (position) {
      mode = options[1].split(' ').at(-1)
      move = position.endsWith('e2e4') ? 'e7e5' : 'e2e4'
    }
    if (go === 'go movetime 1') return answer(mode, move, 600000, 0)
    if (go === 'go movetime 50') return answer(mode, move, 51000000)
    if (go.startsWith('go wtime ')) return answer(mode, move, 67000000)
    if (go === 'go infinite') return { ...answer(mode, move, 30500000), readyNs: 100000, stopNs: 30000000 }
    return answer(mode, move)
  } }
  const raw = await clocks({ old: session, new: session }, clockPlan)
  const { searches, byEngine } = verifyClocks(raw, clockPlan)
  assert.equal(searches, 48)
  for (const group of Object.values(byEngine)) {
    assert.equal(group.overBudget, 8)
    assert.equal(group.over10pct, 4)
    assert.equal(group.maxOverMs, 7)
    assert.equal(group.recoveries, 4)
    assert.equal(group.maxStopMs, 0.5)
  }
  assert.throws(() => verifyClocks(raw.slice(1)))
  raw[4].response.stopNs = 0
  assert.throws(() => verifyClocks(raw))
  console.log('OK · go mate 1, arresto esterno, diagnostica, recupero, latenza e sforamenti simulati')
}

if (process.argv[2] === '--fixture') fixture()
else {
  await transportTests()
  await gamesTests()
  await clockTests()
}
