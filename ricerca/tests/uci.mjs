import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { closeSync, openSync, readFileSync, writeFileSync, writeSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { createInterface } from 'node:readline'

const require = createRequire(new URL('../../laboratorio/tattica/package.json', import.meta.url))
const { Chess } = require('chess.js')
const [, , executable, run] = process.argv
const log = openSync(join(run, 'uci.log'), 'w')
const start = performance.now()
const elapsed = since => Number((performance.now() - since).toFixed(3))
let pending = ''
function trace(direction, text) {
  pending += `${elapsed(start)} ms\t${direction} ${text}\n`
}
function flush() {
  writeSync(log, pending)
  pending = ''
}
const engine = spawn(executable, [], { windowsHide: true })
const output = createInterface({ input: engine.stdout })
const lines = output[Symbol.asyncIterator]()
let received
output.on('line', line => {
  if (line.startsWith('bestmove ')) received = performance.now()
  trace('<', line)
})
engine.stderr.on('data', data => trace('!', data.toString().trimEnd()))
engine.stdin.on('error', err => trace('!', err.message))
engine.on('error', err => trace('!', err.message))
const closed = new Promise(resolve => engine.once('close', (code, signal) => resolve({ code, signal })))
const stats = { searches: [], illegal: 0, timeouts: 0 }

function send(...commands) {
  for (const command of commands) trace('>', command)
  const sent = performance.now()
  engine.stdin.write(commands.join('\n') + '\n')
  return sent
}

async function watchdog(promise, description, ms) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      stats.timeouts++
      reject(new Error(`Timeout di ${ms} ms in attesa di ${description}`))
    }, ms)
  })
  try { return await Promise.race([promise, timeout]) }
  finally { clearTimeout(timer) }
}

// Le barriere isready intercettano anche un secondo bestmove arrivato in ritardo.
function waitFor(expected, info = [], timeout = 3000) {
  async function read() {
    for (;;) {
      const { done, value } = await lines.next()
      if (done) {
        assert.equal(expected, 'EOF', `Motore terminato in attesa di ${expected}`)
        return
      }
      const line = value.trim()
      if (/^(uciok|readyok|bestmove)\b/.test(line)) {
        assert.equal(line.split(/\s+/)[0], expected, `Risposta inattesa: ${line}`)
        return line
      }
      info.push(line)
      if (expected === 'depth' && /^info depth [1-9]/.test(line)) return
    }
  }
  return watchdog(read(), expected, timeout)
}

async function ready(...commands) {
  send(...commands, 'isready')
  await waitFor('readyok')
}

function position(fen, moves = []) {
  const board = new Chess(fen)
  for (const move of moves) board.move(move)
  const root = fen ? 'fen ' + fen : 'startpos'
  send('position ' + root + (moves.length ? ' moves ' + moves.join(' ') : ''))
  return board
}

async function search(board, go, { mode = 'AlphaBeta', stop = '', modeChange } = {}) {
  const legal = new Set(board.moves({ verbose: true }).map(m => m.lan))
  if (!legal.size) legal.add('0000')
  const info = []
  let since, stopped
  if (stop === 'immediato') {
    stopped = since = send(go, 'stop', 'stop')
  } else {
    since = send(go)
    if (stop === 'in corso' || modeChange) {
      await waitFor('depth', info)
      if (modeChange) send('setoption name SearchMode value ' + modeChange)
      send('isready')
      await waitFor('readyok', info)
      stopped = send('stop', 'stop')
    }
  }
  // Soglia di blocco con margine per la comunicazione e lo scheduler di Windows.
  const timeout = go.startsWith('go movetime') ? 500 : go.startsWith('go wtime') ? 1200 :
    stopped !== undefined ? 2000 : 10000
  const reply = await waitFor('bestmove', info, timeout)
  // Misura dalla scrittura del comando alla ricezione di bestmove.
  // Le scritture sincrone su disco avvengono fuori da questo intervallo.
  const wallMs = Number((received - since).toFixed(3))
  const stopMs = stopped === undefined ? undefined : Number((received - stopped).toFixed(3))
  flush()
  assert.match(reply, /^bestmove (?:[a-h][1-8][a-h][1-8][qrbn]?|0000)$/)
  const move = reply.split(' ')[1]
  if (!legal.has(move)) {
    stats.illegal++
    assert.fail(`Mossa illegale ${move} da ${board.fen()}`)
  }
  const summary = info.filter(line => line.startsWith('info string total nodes '))
  assert.equal(summary.length, 1, `Contatori mancanti o duplicati per ${go}`)
  const totals = summary[0].match(/^info string total nodes (\d+) qnodes (\d+) time (\d+) tthits (\d+) ttbytes (\d+) peakbytes (\d+) mode (AlphaBeta|PVS) probes (\d+) researches (\d+)$/)
  assert.ok(totals, summary[0])
  const [nodes, qnodes, timeMs, tthits, ttBytes, peakBytes] = totals.slice(1, 7).map(Number)
  assert.equal(totals[7], mode, `Modalità inattesa per ${go}`)
  const [probes, researches] = totals.slice(8).map(Number)
  assert.ok(researches <= probes, summary[0])
  if (mode === 'AlphaBeta') assert.equal(probes, 0)
  if (go === 'go movetime 50') assert.ok(timeMs >= 45, 'Ricerca a tempo terminata in anticipo')
  if (go.startsWith('go wtime')) assert.ok(timeMs >= 55 && timeMs < 1200, 'Budget con incremento')
  assert.ok(ttBytes > 0 && ttBytes <= 128 * 2 ** 20)
  if (process.platform === 'win32') assert.ok(peakBytes > 0)
  stats.peakBytes = Math.max(stats.peakBytes ?? 0, peakBytes)
  stats.ttBytes = ttBytes
  assert.ok(qnodes <= nodes && tthits <= nodes)
  const iterations = info.filter(line => line.startsWith('info depth ')).map(line => {
    const m = line.match(/^info depth (\d+) .*?score (cp|mate) (-?\d+) .*?nodes (\d+) .*?pv (\S+)/)
    assert.ok(m, line)
    assert.ok(legal.has(m[5]), line)
    return { depth: +m[1], score: m[2] + ' ' + m[3], nodes: +m[4], move: m[5] }
  })
  const last = iterations.at(-1)
  if (last) {
    assert.equal(move, last.move, 'Scelta diversa dall’ultima iterazione completa')
    assert.ok(last.nodes <= nodes)
  }
  const notices = info.filter(line => line.startsWith('info string ') && !line.startsWith('info string total '))
  assert.ok(!notices.some(line => line.startsWith('info string errore') || line.startsWith('info string limite')), notices.join('\n'))
  const result = { mode, move, nodes, qnodes, tthits, probes, researches, iterations, notices }
  stats.searches.push({ go, stop, modeChange, wallMs, stopMs, timeMs, ...result })
  await ready()
  return result
}

async function invalidPosition() {
  const invalid = 'position startpos moves e2e4 e7e9'
  const go = 'go movetime 1'
  const info = []
  send('position startpos', invalid, go)
  const reply = await waitFor('bestmove', info)
  stats.rejectedGo = { invalid, go, info, reply }
  assert.equal(reply, 'bestmove 0000', `Dopo e7e9 ricevuto ${reply}, atteso bestmove 0000`)
  send('isready')
  await waitFor('readyok', info)
  // Il rifiuto non deve produrre né iterazioni né contatori di una ricerca.
  assert.deepEqual(info, [
    'info string errore mossa illegale e7e9',
    'info string errore go rifiutato: inviare un comando position valido'
  ])
  // Tocca al Nero. Una mossa dalla vecchia posizione iniziale sarebbe illegale.
  const recovery = await search(position(undefined, ['d2d4']), 'go depth 1')
  assert.equal(recovery.iterations.at(-1)?.depth, 1)
  stats.rejectedGo.recoveryMove = recovery.move
}

async function searchModes(alphaBeta) {
  const pvs = { mode: 'PVS' }
  const fen = '7k/8/5KQ1/8/8/8/8/8 w - - 0 1'
  await ready('setoption name SearchMode value PVS')
  const reserve = await search(position(fen), 'go nodes 0', pvs)
  assert.equal(reserve.move, 'g6e4')
  assert.equal(reserve.nodes, 0)
  assert.equal(reserve.probes, 0)
  assert.deepEqual(reserve.iterations, [])
  const mate = await search(position(fen), 'go depth 1', pvs)
  assert.equal(mate.move, 'g6g7')
  assert.equal(mate.iterations[0].score, 'mate 1')
  assert.ok(mate.probes > 0 && mate.researches > 0, 'Attesi sondaggio e seconda ricerca')
  assert.ok(mate.qnodes >= mate.probes + mate.researches)

  // Interrompi una visita prima del completamento, prima con sola riserva
  // e poi con due livelli già conclusi. Ogni go riparte a TT fredda.
  const first = await search(position(fen), 'go nodes ' + (mate.nodes - 1), pvs)
  assert.equal(first.nodes, mate.nodes - 1)
  assert.deepEqual(first.iterations, [])
  assert.equal(first.move, reserve.move)

  // Riproduci via UCI i quattro punti di arresto individuati da controllo.cpp.
  // Cambiando ordine o valutatore si devono riconfermare i budget nel suo log.
  for (const [root, depth, move, probe, research] of [
    ['4q3/8/8/4k3/8/8/8/R6K w - - 0 1', 0, 'a1d1', 3, 12],
    ['8/k1P5/2K5/8/8/8/8/8 w - - 0 1', 1, 'c7c8r', 18, 62]
  ]) {
    for (const [phase, budget] of Object.entries({ probe, research })) {
      const cut = await search(position(root), 'go nodes ' + budget, pvs)
      assert.equal(cut.nodes, budget)
      assert.ok(cut.notices.includes('info string pvs interrupted ' + phase))
      assert.equal(cut.iterations.length, depth)
      assert.equal(cut.move, move)
    }
  }

  const full = await search(position(), 'go depth 3', pvs)
  const choices = r => r.iterations.map(({ depth, score, move }) => ({ depth, score, move }))
  assert.deepEqual(choices(full), choices(alphaBeta))
  const partial = await search(position(), 'go nodes ' + (full.nodes - 1), pvs)
  assert.equal(partial.nodes, full.nodes - 1)
  assert.deepEqual(partial.iterations, full.iterations.slice(0, -1))
  assert.equal(partial.move, full.iterations.at(-2).move)

  await ready('setoption name SearchMode value Invalido')
  assert.deepEqual(await search(position(), 'go depth 3', pvs), full)

  // Il cambio di modalità vale dal prossimo go. Questo doppio stop è
  // registrato separatamente dal campione originale dei tempi di arresto.
  const active = await search(position(), 'go infinite', { ...pvs, modeChange: 'AlphaBeta' })
  assert.ok(active.probes > 0)
  assert.deepEqual(await search(position(), 'go depth 3'), alphaBeta)
  console.log(`SearchMode AlphaBeta -> PVS -> AlphaBeta, matto in uno, sondaggi=${mate.probes}, seconde ricerche=${mate.researches}`)
}

async function protocol() {
  const id = []
  send('uci')
  await waitFor('uciok', id, 10000)
  stats.engine = id.find(line => line.startsWith('id name '))?.slice(8)
  assert.ok(stats.engine && id.some(line => line.startsWith('id author ')))
  assert.deepEqual(id.filter(line => line.startsWith('option name SearchMode ')),
    ['option name SearchMode type combo default AlphaBeta var AlphaBeta var PVS'])
  await ready('ucinewgame')
  await invalidPosition()
  const fixed = await search(position(), 'go depth 3')
  assert.equal(fixed.iterations.at(-1)?.depth, 3)
  let reference
  for (let i = 0; i < 3; i++) {
    await ready('ucinewgame')
    const test = await search(position(undefined, ['e2e4', 'c7c5']), 'go nodes 4096')
    assert.equal(test.nodes, 4096)
    if (reference) assert.deepEqual(test, reference, 'Differenza a nodi fissi')
    reference = test
  }
  assert.equal((await search(position(), 'go nodes 1')).nodes, 1)
  assert.equal((await search(position(), 'go nodes 0')).nodes, 0)
  for (let i = 0; i < 6; i++) {
    await search(position(), 'go infinite', { stop: 'immediato' })
    await search(position(undefined, ['d2d4']), 'go infinite', { stop: 'in corso' })
  }
  const kiwi = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'
  for (let i = 0; i < 3; i++) {
    await search(position(kiwi), 'go movetime 1')
    await search(position(kiwi, ['e1g1']), 'go movetime 1')
  }
  await search(position(), 'go movetime 50')
  await search(position(), 'go wtime 1200 btime 6000 winc 30 binc 0')
  await search(position(undefined, ['e2e4']), 'go wtime 6000 btime 1200 winc 0 binc 30')
  await search(position(undefined, ['f2f3', 'e7e5', 'g2g4', 'd8h4']), 'go depth 1')
  await search(position('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1'), 'go depth 2')
  await search(position('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), 'go movetime 1')
  await searchModes(fixed)
}

async function rules() {
  const cycle = ['g1f3', 'g8f6', 'f3g1', 'f6g8']
  const repetition = await search(position(undefined, [...cycle, ...cycle]), 'go depth 1')
  assert.deepEqual(repetition.notices, ['info string draw claim available now'])
  assert.equal(repetition.iterations.length, 1)
  const fifth = await search(position(undefined, Array(4).fill(cycle).flat()), 'go depth 1')
  assert.deepEqual(fifth.notices, ['info string terminal fivefold repetition'])
  assert.equal(fifth.iterations.length, 0)
  const fen = '7k/8/5KQ1/8/8/8/8/8 w - - '
  const optional = await search(position(fen + '100 51'), 'go depth 1')
  assert.deepEqual(optional.notices, ['info string draw claim available now'])
  assert.equal(optional.iterations[0].score, 'mate 1')
  const automatic = await search(position(fen + '150 76'), 'go depth 1')
  assert.deepEqual(automatic.notices, ['info string terminal 75 moves'])
  assert.equal(automatic.iterations.length, 0)
  const errors = []
  send('position fen 7k/8/8/8/8/8/P7/R3K3 w - - 150 76 moves a2a3', 'isready')
  await waitFor('readyok', errors)
  assert.deepEqual(errors, ['info string errore mossa illegale a2a3'])
  const mate = await search(position(fen + '149 76', ['g6g7']), 'go infinite', { stop: 'immediato' })
  assert.equal(mate.move, '0000')
  assert.deepEqual(mate.notices, ['info string terminal checkmate'])
  const promo = await search(position('8/k1P5/2K5/8/8/8/8/8 w - - 0 1'), 'go depth 1')
  assert.equal(promo.move, 'c7c8r', 'Sottopromozione per evitare lo stallo')
}

async function game() {
  // Finale con matto forzato in tre. Lo stesso processo gioca entrambi i colori.
  await ready('ucinewgame')
  const fen = '7k/8/4K3/8/8/8/8/1Q6 w - - 0 1'
  const board = new Chess(fen)
  const moves = []
  while (!board.isGameOver() && moves.length < 12) {
    position(fen, moves)
    const { move } = await search(board, 'go depth 5')
    board.move(move)
    moves.push(move)
  }
  // chess.js considera patta anche il primo reclamo possibile a posizione raggiunta.
  const result = board.isCheckmate() ? (board.turn() === 'b' ? '1-0' : '0-1') :
    board.isDraw() ? '1/2-1/2' : '*'
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '.')
  const headers = { Event: 'Collaudo UCI depth 5', Site: 'Locale', Date: date, Round: '1',
    White: stats.engine, Black: stats.engine, Result: result }
  for (const [k, v] of Object.entries(headers)) board.setHeader(k, v)
  const path = join(run, 'partita.pgn')
  writeFileSync(path, board.pgn() + '\n')
  const replay = new Chess()
  replay.loadPgn(readFileSync(path, 'utf8'), { strict: true })
  assert.equal(replay.fen(), board.fen())
  assert.deepEqual(replay.history(), board.history())
  assert.equal(replay.getHeaders().Result, result)
  stats.game = { fen, result, moves, final: replay.fen() }
  assert.ok(replay.isCheckmate() && result === '1-0' && moves.length === 5, 'Matto atteso in tre')
}

try {
  await protocol()
  await rules()
  await game()
  send('quit')
  await waitFor('EOF')
  assert.deepEqual(await watchdog(closed, 'uscita', 3000), { code: 0, signal: null })
  stats.ok = true
  const stops = stats.searches.filter(s => s.stop)
  console.log(`UCI: ${stats.searches.length} ricerche, 0 illegali, 0 blocchi, 0 doppie risposte`)
  console.log(`Stop: ${stops.length} prove, massimo ${Math.max(...stops.map(s => s.stopMs))} ms`)
  console.log(`Partita: ${stats.game.result}, ${stats.game.moves.length} semimosse, PGN verificato`)
} catch (err) {
  stats.ok = false
  stats.error = err.stack
  trace('ERRORE', err.message)
  engine.kill()
  await closed
  throw err
} finally {
  flush()
  closeSync(log)
  writeFileSync(join(run, 'uci.json'), JSON.stringify(stats, null, 2) + '\n')
}
