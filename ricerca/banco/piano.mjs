import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { validateCatalogs } from './cataloghi.mjs'
import { recordPosition } from './ripetizioni.mjs'

const require = createRequire(new URL('../../laboratorio/tattica/package.json', import.meta.url))
const { Chess } = require('chess.js')

// L'analisi UCI continua dopo una triplice o 50 mosse reclamabili.
// Stessa precedenza di Board::result, con il generatore indipendente chess.js.
function terminalReason(board, moves, repetitions) {
  if (!moves.length) return board.isCheck() ? 'checkmate' : 'stalemate'
  if (board.isInsufficientMaterial()) return 'dead position'
  // Una cattura forzata può lasciare solo materiale morto. Una promozione
  // consente sempre la scelta della donna, una mossa tranquilla non toglie pezzi.
  if (moves.every(m => m.captured && !m.promotion) &&
      moves.every(m => new Chess(m.after).isInsufficientMaterial())) return 'dead position'
  if (repetitions >= 5) return 'fivefold repetition'
  if (Number(board.fen().split(' ')[4]) >= 150) return '75 moves'
}

export function positionData(position) {
  const match = position.match(/^position (startpos|fen [^\n]+?)(?: moves (.+))?$/)
  assert(match, position)
  const board = match[1] === 'startpos' ? new Chess() : new Chess(match[1].slice(4))
  const history = new Map()
  function record() {
    const count = recordPosition(history, board)
    const moves = board.moves({ verbose: true })
    return { moves, terminal: terminalReason(board, moves, count) }
  }
  let state = record()
  for (const move of match[2]?.split(' ') ?? []) {
    assert(!state.terminal, 'Mossa dopo il termine automatico')
    assert.match(move, /^[a-h][1-8][a-h][1-8][qrbn]?$/)
    board.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] })
    state = record()
  }
  const legal = state.moves.map(m => m.lan).sort()
  return { position, fen: board.fen(), legal, terminal: state.terminal }
}

const distinct = (list, label) => assert.equal(new Set(list).size, list.length, 'Duplicato ' + label)

// JSON.parse conserva solo l'ultimo valore delle chiavi ripetute. In JSON
// valido ogni ':' fuori dalle stringhe corrisponde a un campo. Se il conteggio
// diminuisce, è andata persa almeno una dichiarazione, anche con nomi in escape.
export function readDocument(file) {
  const text = readFileSync(file, 'utf8')
  const data = JSON.parse(text)
  const fields = json => json.replace(/"(?:\\.|[^"\\])*"/g, '').split(':').length - 1
  assert.equal(fields(text), fields(JSON.stringify(data)), 'Chiavi duplicate nel documento JSON')
  return data
}

export function loadPlan(file, executables) {
  const plan = readDocument(file)
  const sample = readFileSync(resolve(dirname(file), plan.sample), 'utf8').trimEnd().split('\n').map(l => JSON.parse(l))
  validatePlan(plan, sample, executables)
  return { plan, sample }
}

export function validatePlan(p, sample, executables) {
  assert([1, 2, 3].includes(p.version), 'Versione piano sconosciuta')
  if (p.version === 3) validateCatalogs(p, executables)
  if (p.version >= 2 && Object.values(p.phases).some(phases => phases.includes('mate'))) {
    assert.equal(p.mate?.command, 'go mate 1')
    assert(Number.isSafeInteger(p.mate.timeoutMs) && p.mate.timeoutMs > 0)
    assert.deepEqual(Object.keys(p.mate.expect ?? {}).sort(), ['new', 'old'], 'Attese go mate per eseguibile')
    for (const [engine, value] of Object.entries(p.mate.expect))
      assert(['timeout', 'refused'].includes(value), 'Attesa go mate per ' + engine)
  }
  assert.equal(p.count, sample.length)
  assert(p.count && p.threads === 1 && p.ttBytes > 0)
  assert.match(p.identity.go, /^go depth [1-9]\d*$/)
  assert.deepEqual(p.identity.ignore, ['time', 'peakbytes', 'ns'])
  for (const { id, fen } of sample) {
    assert.match(id, /^[\w.-]+$/)
    assert.equal(fen.split(' ').length, 6)
    assert(!/[\r\n]/.test(fen))
  }
  distinct(sample.map(x => x.id), 'ID')
  distinct(sample.map(x => x.fen.split(' ').slice(0, 4).join(' ')), 'FEN')
  for (const [group, count] of Object.entries(p.groups ?? {}))
    assert.equal(sample.filter(x => x.group === group).length, count, group)
  for (const { mode, reuse } of Object.values(p.configurations)) {
    assert.match(mode, /^\w+$/)
    assert.equal(typeof reuse, 'boolean')
  }
  for (const ids of [p.trace, p.profile?.details]) {
    distinct(ids ?? [], 'diagnostica')
    for (const id of ids ?? []) assert(sample.some(x => x.id === id), id)
  }
  for (const phases of Object.values(p.phases)) distinct(phases, 'fase')
}

export function positions(plan, sample) {
  const result = new Map()
  function add(id, position) {
    assert(!result.has(id) && typeof id === 'string', 'ID ripetuto ' + id)
    result.set(id, positionData(position))
  }
  for (const { id, fen } of sample) add(id, 'position fen ' + fen)
  for (const e of plan.edges?.positions ?? []) add(e.id, e.position)
  const observed = new Set(sample.map(p => result.get(p.id).fen.split(' ')[0]))
  for (const [i, position] of (plan.time?.warmup ?? []).entries()) {
    add('warmup-' + i, position)
    assert(!observed.has(result.get('warmup-' + i).fen.split(' ')[0]), 'Riscaldamento nel campione')
  }
  return result
}

// Mulberry32 come in laboratorio/alberi.mjs. Stato separato per calendario e bootstrap.
export function random(seed) {
  assert(Number.isSafeInteger(seed) && seed >= 0)
  return () => {
    seed = (seed + 0x6D2B79F5) >>> 0
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

function balanced(sample, config) {
  const { codes, sequences, seed } = config
  const rng = random(seed)
  function shuffle(items) {
    const list = [...items]
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  const combos = codes.flatMap(code => ['old', 'new'].map(engine => ({ code, engine })))
  const n = combos.length
  assert(n > 0 && sequences.length === n && n <= 26)
  distinct(codes, 'configurazione')
  const indexes = Array.from({ length: n }, (_, i) => i)
  const matrix = sequences.map(order => [...order].map(c => c.charCodeAt(0) - 65))
  const pairs = new Set()
  for (const row of matrix) {
    assert.deepEqual(row.toSorted((a, b) => a - b), indexes)
    for (let i = 1; i < n; i++) pairs.add(row[i - 1] + '/' + row[i])
  }
  for (const index of indexes) distinct(matrix.map(row => row[index]), 'posto ' + index)
  assert.equal(pairs.size, n * (n - 1), 'Precedenze non bilanciate')
  const assignment = new Map(sample.map(p => [p.id, shuffle(combos)]))
  return matrix.flatMap((order, rep) => shuffle(sample).flatMap(({ id }) =>
    order.map((k, slot) => ({ id, ...assignment.get(id)[k], rep: rep + 1, slot: slot + 1 }))))
}

// Una riga per coppia in equivalenza, una per ricerca in prestazioni.
// La fase, il codice e l'indice identificano la configurazione senza dipendere
// dall'ordine con cui il sistema operativo pianifica i due processi.
export function calendar(p, sample, phases) {
  const codes = Object.keys(p.configurations)
  const ids = sample.map(x => x.id)
  const batch = (list, variants) => list.flatMap(id => variants.map(code => ({ id, code })))
  const result = {}
  for (const phase of phases) {
    switch (phase) {
      case 'identity': result.identity = batch(ids, codes); break
      case 'trace': result.trace = batch(p.trace, codes); break
      case 'edges':
        result.edges = batch(p.edges.positions.map(e => e.id), codes).flatMap(item =>
          p.edges.commands.map((go, i) => ({ ...item, go, repeat: i > 0 && go === p.edges.commands[i - 1] })))
          .concat(p.edges.targeted)
        break
      case 'time':
        result.warmup = batch(p.time.warmup.map((_, i) => 'warmup-' + i), p.time.codes)
          .flatMap(row => ['old', 'new'].map(engine => ({ ...row, engine })))
        result.time = balanced(sample, p.time)
        break
      case 'profile': result.profile = batch(ids, p.profile.codes).map(row =>
        ({ ...row, engine: 'new', details: p.profile.details.includes(row.id) })); break
      case 'mate': result.mate = ['old', 'new'].map(engine => ({ engine })); break
      case 'clocks':
      case 'games': result[phase] = [{ config: phase }]; break
      default: throw new Error('Fase sconosciuta ' + phase)
    }
  }
  for (const rows of Object.values(result)) {
    assert(rows.length)
    for (const { code } of rows) if (code) assert(Object.hasOwn(p.configurations, code), code)
  }
  return result
}

export function command(plan, inputs, phase, row) {
  const { mode, reuse } = plan.configurations[row.code]
  const options = ['setoption name SearchMode value ' + mode, 'setoption name ReuseDefense value ' + reuse,
    'setoption name TraceQuestions value ' + (phase === 'trace')]
  if (phase === 'profile') options.push('setoption name ProfileSearch value ' + (row.details ? 'Detail' : 'Summary'))
  const position = inputs.get(row.id).position
  const go = row.go ?? plan.identity.go
  return row.repeat ? { go } : { position, go, options }
}
