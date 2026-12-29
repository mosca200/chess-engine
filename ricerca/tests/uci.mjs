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
  if (line.startsWith('bestmove ')) {
    received = performance.now()
    stats.bestmoves++
  }
  trace('<', line)
})
engine.stderr.on('data', data => trace('!', data.toString().trimEnd()))
engine.stdin.on('error', err => trace('!', err.message))
engine.on('error', err => trace('!', err.message))
const closed = new Promise(resolve => engine.once('close', (code, signal) => resolve({ code, signal })))
const stats = { searches: [], goCommands: 0, bestmoves: 0, illegal: 0, timeouts: 0 }

function send(...commands) {
  for (const command of commands) {
    if (command.startsWith('go ')) stats.goCommands++
    trace('>', command)
  }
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

function uciScore(value) {
  const mate = Math.sign(value) * Math.ceil((30000 - Math.abs(value)) / 2)
  return Math.abs(value) >= 30000 - 256 ? 'mate ' + mate : 'cp ' + value
}

function decisionsFrom(info, legal, mode) {
  const intervals = info.filter(line => line.startsWith('info string interval '))
  const depths = info.filter(line => line.startsWith('info depth '))
  assert.equal(intervals.length, mode.startsWith('Soglia') ? depths.length : 0)
  return depths.map((line, i) => {
    const m = line.match(/^info depth (\d+)(?: score (cp|mate) (-?\d+)(?: (lowerbound|upperbound))?)? nodes (\d+) time \d+ pv (\S+)$/)
    assert.ok(m, line)
    const [, d, unit, value, bound, nodes, move] = m
    const score = unit && unit + ' ' + value
    const depth = +d
    assert.equal(depth, i + 1, line)
    assert.ok(legal.has(move), line)
    const decision = { depth, score, nodes: +nodes, move }
    if (!mode.startsWith('Soglia')) {
      assert.ok(score && !bound, line)
      return decision
    }

    const interval = intervals[i].match(/^info string interval depth (\d+) lower (-?\d+) upper (-?\d+)$/)
    assert.ok(interval, intervals[i])
    const [level, lower, upper] = interval.slice(1).map(Number)
    assert.equal(level, depth)
    assert.ok(-29998 <= lower && lower <= upper && upper <= 29999, intervals[i])
    if (lower === upper) {
      assert.equal(bound, undefined, line)
      assert.equal(score, uciScore(lower), line)
    } else if (lower === -29998 && upper === 29999) {
      assert.equal(score, undefined, 'Punteggio privo di informazione')
    } else {
      assert.ok(bound, 'Limite presentato come esatto: ' + line)
      assert.equal(score, uciScore(bound === 'lowerbound' ? lower : upper), line)
    }
    return { ...decision, lower, upper, bound }
  })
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
  const totals = summary[0].match(/^info string total nodes (\d+) qnodes (\d+) time (\d+) tthits (\d+) ttbytes (\d+) peakbytes (\d+) mode (AlphaBeta|PVS|Soglia|SogliaU3|SogliaConferma) probes (\d+) researches (\d+) evaluations (\d+) decisions (\d+) open (\d+) questions (\d+) interrupted ([01])$/)
  assert.ok(totals, summary[0])
  const [nodes, qnodes, timeMs, tthits, ttBytes, peakBytes] = totals.slice(1, 7).map(Number)
  assert.equal(totals[7], mode, `Modalità inattesa per ${go}`)
  const [probes, researches, evaluations, decisions, open, questions, interrupted] = totals.slice(8).map(Number)
  assert.ok(researches <= probes, summary[0])
  if (mode !== 'PVS') assert.equal(probes, 0)
  if (!mode.startsWith('Soglia')) assert.equal(questions + interrupted, 0)
  assert.ok(questions <= nodes, summary[0])
  if (go === 'go movetime 25') assert.ok(timeMs >= 23, 'Soglia terminata prima della scadenza utile')
  if (go === 'go movetime 50') assert.ok(timeMs >= 45, 'Ricerca a tempo terminata in anticipo')
  if (go.startsWith('go wtime')) assert.ok(timeMs >= 55 && timeMs < 1200, 'Budget con incremento')
  assert.ok(ttBytes > 0 && ttBytes <= 128 * 2 ** 20)
  if (process.platform === 'win32') assert.ok(peakBytes > 0)
  stats.peakBytes = Math.max(stats.peakBytes ?? 0, peakBytes)
  stats.ttBytes = ttBytes
  assert.ok(qnodes <= nodes && tthits <= nodes)
  const iterations = decisionsFrom(info, legal, mode)
  assert.equal(decisions, iterations.length)
  assert.equal(open, iterations.filter(it => it.lower < it.upper).length)
  const last = iterations.at(-1)
  if (last) {
    assert.equal(move, last.move, 'Scelta diversa dall’ultima iterazione completa')
    assert.ok(last.nodes <= nodes)
  }
  const notices = info.filter(line => line.startsWith('info string ') && !/^info string (total|interval) /.test(line))
  assert.ok(!notices.some(line => line.startsWith('info string errore') || line.startsWith('info string limite')), notices.join('\n'))
  const result = { mode, move, nodes, qnodes, tthits, probes, researches, evaluations,
    decisions, open, questions, interrupted, iterations, notices }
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

async function invalidMode() {
  const info = []
  send('setoption name SearchMode value Invalido', 'isready')
  await waitFor('readyok', info)
  assert.deepEqual(info, ['info string errore SearchMode richiede AlphaBeta, PVS, Soglia, SogliaU3 o SogliaConferma'])
}

async function invalidGo() {
  const go = 'go nodes xyz'
  const info = []
  send('position startpos', go, 'isready')
  const reply = await waitFor('bestmove', info)
  await waitFor('readyok', info)
  assert.equal(reply, 'bestmove 0000')
  assert.deepEqual(info, ['info string errore parametro non valido per nodes'])
  stats.malformedGo = { go, info, reply }
}

async function threshold(alphaBeta, pvs) {
  const mode = { mode: 'Soglia' }
  await ready('setoption name SearchMode value Soglia')
  const full = await search(position(), 'go depth 3', mode)
  assert.equal(full.decisions, 3)
  assert.equal(full.interrupted, 0)
  assert.ok(full.questions > 0 && full.evaluations > 0)
  for (const [i, it] of full.iterations.entries()) {
    const ref = alphaBeta.iterations[i]
    assert.equal(it.move, ref.move)
    assert.match(ref.score, /^cp -?\d+$/)
    const exact = Number(ref.score.slice(3))
    assert.ok(it.lower <= exact && exact <= it.upper, `startpos d${it.depth}, atteso ${exact} in [${it.lower},${it.upper}]`)
  }
  const first = full.iterations[0]
  assert.ok(first.lower < first.upper)
  assert.equal(first.bound, 'lowerbound')
  await invalidMode()
  await invalidGo()
  assert.deepEqual(await search(position(), 'go depth 3', mode), full)

  // La prima candidata a1a7+ obbliga a cercare un'evasione in quiescenza.
  // Dopo radice e figlio la prima domanda è ancora in corso.
  const check = '8/r6k/8/8/8/8/8/R6K w - - 0 1'
  const reserve = await search(position(check), 'go nodes 0', mode)
  assert.equal(reserve.move, 'a1a7')
  assert.equal(reserve.nodes + reserve.decisions + reserve.questions + reserve.interrupted, 0)
  const cut1 = await search(position(check), 'go nodes 2', mode)
  assert.equal(cut1.nodes, 2)
  assert.equal(cut1.interrupted, 1)
  assert.equal(cut1.questions + cut1.decisions, 0)
  assert.equal(cut1.move, reserve.move)

  // Al livello successivo si devono conservare anche entrambi gli estremi.
  const completed = await search(position(), 'go depth 1', mode)
  assert.deepEqual(completed.iterations, [first])
  const budget = first.nodes + 2
  const cut2 = await search(position(), 'go nodes ' + budget, mode)
  assert.equal(cut2.nodes, budget)
  assert.equal(cut2.interrupted, 1)
  assert.equal(cut2.questions, completed.questions)
  assert.deepEqual(cut2.iterations, [first])
  assert.equal(cut2.move, first.move)

  // Il tempo puo' scadere a livelli diversi. Le decisioni pubblicate
  // devono coincidere con il prefisso comune della ricerca a profondita' fissa.
  const timed = await search(position(), 'go movetime 25', mode)
  assert.deepEqual(timed.iterations.slice(0, 3), full.iterations.slice(0, timed.decisions))

  // La stessa evasione è obbligata anche quando il reclamo sulla mossa o
  // quello immediato garantiscono già almeno la patta senza alcuna domanda.
  for (const [clock, lower, notices] of [
    [0, -29998, []],
    [99, 0, ['info string draw claim available with h8g8']],
    [100, 0, ['info string draw claim available now']]
  ]) {
    const only = await search(position(`7k/7R/6K1/8/8/8/8/8 b - - ${clock} 51`), 'go depth 1', mode)
    assert.equal(only.move, 'h8g8')
    assert.equal(only.questions + only.interrupted, 0)
    assert.equal(only.decisions, 1)
    assert.equal(only.iterations[0].lower, lower)
    assert.equal(only.iterations[0].upper, 29999)
    assert.deepEqual(only.notices, notices)
  }

  const mateFen = '7k/8/5KQ1/8/8/8/8/8 w - - 149 76'
  const mate = await search(position(mateFen), 'go depth 1', mode)
  assert.equal(mate.move, 'g6g7')
  assert.equal(mate.open, 0)
  assert.equal(mate.iterations[0].score, 'mate 1')
  assert.equal(mate.iterations[0].lower, 29999)
  assert.deepEqual(mate.notices, ['info string draw claim available now'])
  // Dal finale della partita di collaudo si dimostra il matto entro tre
  // mosse. Il limite lascia aperta la possibilita' di un matto piu' rapido.
  const win = await search(position('7k/8/4K3/8/8/8/8/1Q6 w - - 0 1'), 'go depth 5', mode)
  const last = win.iterations.at(-1)
  // Il matto e' gia' visibile a d3. La precedenza della scelta completa
  // a parita' di valore conserva e6f6 fino a d5 (oracolo finale-uci).
  assert.deepEqual(win.iterations.slice(2).map(r => r.move), ['e6f6', 'e6f6', 'e6f6'])
  assert.equal(win.move, 'e6f6')
  assert.equal(last.depth, 5)
  assert.deepEqual([last.lower, last.upper, last.score, last.bound], [29995, 29999, 'mate 3', 'lowerbound'])
  for (const [board, reason] of [
    [() => position(mateFen, ['g6g7']), 'checkmate'],
    [() => position('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), 'stalemate']
  ]) {
    const terminal = await search(board(), 'go depth 2', mode)
    assert.equal(terminal.move, '0000')
    assert.equal(terminal.decisions + terminal.questions + terminal.interrupted, 0)
    assert.deepEqual(terminal.notices, ['info string terminal ' + reason])
  }

  const active = await search(position(), 'go infinite', { ...mode, modeChange: 'PVS' })
  assert.deepEqual(active.iterations[0], first)
  assert.deepEqual(await search(position(), 'go depth 3', { mode: 'PVS' }), pvs)
  await ready('setoption name SearchMode value AlphaBeta')
  assert.deepEqual(await search(position(), 'go depth 3'), alphaBeta)
  console.log(`Soglia startpos d1 ${first.move} [${first.lower},${first.upper}], interruzioni a ${cut1.nodes} e ${cut2.nodes} nodi`)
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
    ['8/2P5/2K5/k7/8/8/8/8 w - - 0 1', 1, 'c7c8q', 15, 34]
  ]) {
    for (const [phase, budget] of Object.entries({ probe, research })) {
      const cut = await search(position(root), 'go nodes ' + budget, pvs)
      assert.equal(cut.nodes, budget)
      assert.ok(cut.notices.includes('info string pvs interrupted ' + phase))
      assert.equal(cut.iterations.length, depth)
      assert.equal(cut.move, move)
    }
  }

  // Vecchi budget della sottopromozione e primo sondaggio interrompibile.
  // Ora il matto in due viene riconosciuto gia' a d2 (50 visite).
  for (const [budget, depth] of [[18, 1], [19, 1], [49, 1], [50, 2], [62, 2]]) {
    const cut = await search(position('8/k1P5/2K5/8/8/8/8/8 w - - 0 1'), 'go nodes ' + budget, pvs)
    assert.equal(cut.nodes, budget)
    assert.equal(cut.iterations.length, depth)
    assert.equal(cut.move, 'c7c8r')
    if (budget === 19) assert.ok(cut.notices.includes('info string pvs interrupted probe'))
  }

  const full = await search(position(), 'go depth 3', pvs)
  const choices = r => r.iterations.map(({ depth, score, move }) => ({ depth, score, move }))
  assert.deepEqual(choices(full), choices(alphaBeta))
  const partial = await search(position(), 'go nodes ' + (full.nodes - 1), pvs)
  assert.equal(partial.nodes, full.nodes - 1)
  assert.deepEqual(partial.iterations, full.iterations.slice(0, -1))
  assert.equal(partial.move, full.iterations.at(-2).move)

  await invalidMode()
  assert.deepEqual(await search(position(), 'go depth 3', pvs), full)

  // Il cambio di modalità vale dal prossimo go. Questo doppio stop è
  // registrato separatamente dal campione originale dei tempi di arresto.
  const active = await search(position(), 'go infinite', { ...pvs, modeChange: 'AlphaBeta' })
  assert.ok(active.probes > 0)
  assert.deepEqual(await search(position(), 'go depth 3'), alphaBeta)
  console.log(`SearchMode AlphaBeta -> PVS -> AlphaBeta, matto in uno, sondaggi=${mate.probes}, seconde ricerche=${mate.researches}`)
  await threshold(alphaBeta, full)
}

async function orderedQuestions() {
  const fen = '8/k1P5/2K5/8/8/8/8/8 w - - 0 1'
  async function run(mode) {
    await ready('setoption name SearchMode value ' + mode)
    return search(position(fen), 'go depth 4', { mode })
  }
  const normal = await run('SogliaU3')
  assert.deepEqual(normal.notices, [])
  await ready('setoption name TraceQuestions value true')
  const original = await run('Soglia')
  const variant = await run('SogliaU3')
  assert.deepEqual(original.iterations.slice(0, 3), variant.iterations.slice(0, 3))
  assert.equal(original.move, variant.move)
  const first = result => result.notices.find(line => /^info string question 4 \S+ -?\d+ -?\d+ 1 /.test(line))
  assert.match(first(original), /^info string question 4 c7c8q 29998 0 1 32000 /)
  assert.match(first(variant), /^info string question 4 c6d5 29998 916 1 924 /)
  assert.deepEqual({ ...variant, notices: [] }, normal)
  await ready('setoption name TraceQuestions value false')
  assert.deepEqual(await run('SogliaU3'), normal)
  await ready('setoption name SearchMode value AlphaBeta')
}

async function confirmation() {
  const mode = 'SogliaConferma'
  const fen = '7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1'
  const run = (go = 'go depth 4') => search(position(fen), go, { mode })
  await ready('setoption name SearchMode value Soglia')
  const control = await search(position(fen), 'go depth 4', { mode: 'Soglia' })
  await ready('setoption name SearchMode value ' + mode)
  const full = await run()
  assert.deepEqual(full.notices, [])
  assert.deepEqual(full.iterations.slice(0, 3), control.iterations.slice(0, 3))
  assert.equal(full.move, control.move)
  await ready('setoption name TraceQuestions value true')
  const traced = await run()
  assert.deepEqual({ ...traced, notices: [] }, full)
  const questions = traced.notices.filter(s => s.startsWith('info string question 4 '))
  assert.match(questions[0], /^info string question 4 c2d3 23 23 0 32000 /)
  assert.match(questions[1], /^info string question 4 c2d3 24 31 2 32000 /)
  assert.equal(questions.filter(s => s.split(' ')[7] === '2').length, 1)
  const budget = full.iterations[2].nodes + 1 + Number(questions[0].split(' ').at(-1)) + 1
  const stopped = await run('go nodes ' + budget)
  assert.equal(stopped.nodes, budget)
  assert.equal(stopped.interrupted, 1)
  assert.deepEqual(stopped.iterations, full.iterations.slice(0, 3))
  assert.deepEqual(stopped.notices.filter(s => s.startsWith('info string question 4 ')), [questions[0]])
  await ready('setoption name TraceQuestions value false')
  assert.deepEqual(await run(), full)
  await ready('setoption name SearchMode value AlphaBeta')
  console.log('SogliaConferma UCI, arresto durante la conferma a ' + budget + ' nodi e ripetizione integra')
}

async function defense() {
  const fen = '7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1'
  for (const mode of ['PVS', 'SogliaConferma']) {
    const run = (go = 'go depth 4') => search(position(fen), go, { mode })
    await ready('setoption name SearchMode value ' + mode, 'setoption name TraceQuestions value true')
    const off = await run()
    const records = r => r.notices.filter(s => s.startsWith('info string defense ')).map(s => s.split(' ').slice(3))
    assert(records(off).length && records(off).every(e => e[9] === '0000' && +e[13] === 0))
    await ready('setoption name ReuseDefense value true')
    const invalid = []
    send('setoption name ReuseDefense value yes', 'isready')
    await waitFor('readyok', invalid)
    assert.deepEqual(invalid, ['info string errore ReuseDefense richiede true o false'])
    const on = await run()
    assert.deepEqual(on.iterations.slice(0, 3), off.iterations.slice(0, 3))
    assert.equal(on.move, off.move)
    const event = records(on).find(e => e[9] === 'g7f6' && e[11] === e[9] && +e[18] >= 2)
    assert(event && +event[13] > +event[14] && +event[19] >= +event[5])
    const budget = +event[17]
    await ready('setoption name TraceQuestions value false')
    const partial = await run('go nodes ' + budget)
    assert.equal(partial.nodes, budget)
    assert.deepEqual(partial.iterations, on.iterations.slice(0, 3))
    assert.deepEqual(await run(), { ...on, notices: [] })
    await ready('setoption name ReuseDefense value false')
    assert.deepEqual(await run(), { ...off, notices: [] })
    console.log('ReuseDefense UCI ' + mode + ' · g7f6, stop a ' + budget + ' nodi, d3 e ripristino verificati')
  }
  await ready('setoption name SearchMode value AlphaBeta')
}

async function protocol() {
  const id = []
  send('uci')
  await waitFor('uciok', id, 10000)
  stats.engine = id.find(line => line.startsWith('id name '))?.slice(8)
  assert.ok(stats.engine && id.some(line => line.startsWith('id author ')))
  assert.deepEqual(id.filter(line => line.startsWith('option name SearchMode ')),
    ['option name SearchMode type combo default AlphaBeta var AlphaBeta var PVS var Soglia var SogliaU3 var SogliaConferma'])
  assert.ok(id.includes('option name TraceQuestions type check default false'))
  assert.ok(id.includes('option name ReuseDefense type check default false'))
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
  await orderedQuestions()
  await confirmation()
  await defense()
  await rules()
  await game()
  send('quit')
  await waitFor('EOF')
  assert.deepEqual(await watchdog(closed, 'uscita', 3000), { code: 0, signal: null })
  assert.equal(stats.goCommands, stats.searches.length + 2) // Posizione e parametro non validi.
  assert.equal(stats.bestmoves, stats.goCommands)
  stats.ok = true
  const stops = stats.searches.filter(s => s.stop)
  console.log(`UCI: ${stats.searches.length} ricerche, 0 illegali, 0 blocchi, 0 doppie risposte`)
  console.log(`Comandi go=${stats.goCommands}, bestmove=${stats.bestmoves}`)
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
