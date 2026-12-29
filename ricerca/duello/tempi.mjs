import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { hash } from '../build-tools/provenienza.mjs'
import { plan, read, folder, path } from './base.mjs'

const iso = ms => new Date(ms).toISOString()
const utc = value => {
  const ms = Date.parse(value)
  assert.equal(iso(ms), value)
  return ms
}

function stamp(tag) {
  // fastchess salva l'ora locale con offset esplicito, troncata al secondo.
  const [, local, offset] = tag.match(/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d) ([+-]\d{4})$/)
  const ms = Date.parse(local + offset)
  assert(Number.isFinite(ms))
  return ms
}

// I log fastchess indicano l'ora locale con sei decimali. Per ciascun
// estremo si usa il giorno del relativo tag PGN, anche a cavallo di mezzanotte.
// I microsecondi UTC sono interi esatti per le date di questo esperimento.
function microseconds(time, tag) {
  const ms = Date.parse(tag.slice(0, 11) + time.slice(0, -3) + tag.slice(-5))
  assert(Number.isFinite(ms))
  const day = 86400000
  const corrected = ms + Math.round((stamp(tag) - ms) / day) * day
  return corrected * 1000 + Number(time.slice(-3))
}

// Finestra di gioco dal primo go all'ultimo bestmove, inclusi i cambi
// di tratto. L'avvio degli eseguibili e le pause tra partite sono esclusi.
function traceWindows(games, raw) {
  const windows = []
  let current
  for (const line of raw.split(/\r?\n/)) {
    const event = line.match(/^\[TRACE \].* fastchess --- Game (\d+) between (?:Andrea and Stockfish|Stockfish and Andrea) (starting|finished)$/)
    if (event) {
      const g = games[windows.length]
      assert.equal(Number(event[1]), g.localId)
      if (event[2] === 'starting') {
        assert(!current)
        current = { moves: 0 }
      } else {
        assert(current.moves && !current.pending)
        const start = microseconds(current.first, g.start)
        const end = microseconds(current.last, g.end)
        assert(start >= stamp(g.start) * 1000 && start <= end && end < (stamp(g.end) + 1000) * 1000)
        windows.push({ id: g.id, instance: g.instance, start, end })
        current = null
      }
      continue
    }
    const uci = line.match(/^\[Engine\] \[(\d\d:\d\d:\d\d\.\d{6})\] < *\d+>\s+(Andrea|Stockfish) (<--- go|---> bestmove) /)
    if (!uci) continue
    assert(current)
    const [, time, role, message] = uci
    if (message === '<--- go') {
      assert(!current.pending)
      current.pending = role
      current.first ??= time
    } else {
      assert.equal(current.pending, role)
      current.pending = null
      current.last = time
      current.moves++
    }
  }
  assert(!current)
  assert.equal(windows.length, games.length)
  return windows
}

const stampUs = t => iso(Math.floor(t / 1000)).slice(0, -1) + String(t % 1000).padStart(3, '0') + 'Z'
const ids = [1, 2, 3, 4, 5, 6, 7, 8]

// Per ogni intervallo fra estremi consecutivi conta le partite in corso.
// Con margine di un secondo resta solo tempo interno certo, anche se ogni partita
// fosse iniziata alla fine del secondo indicato nell'intestazione PGN.
function sweep(games, margin) {
  const edges = []
  for (const { id, instance, start, end } of games) {
    if (start + margin >= end) continue
    edges.push({ t: start + margin, instance, id }, { t: end, instance })
  }
  edges.sort((a, b) => a.t - b.t || Number(!!a.id) - Number(!!b.id))
  const active = new Map(), byConcurrencyUs = Array(ids.length + 1).fill(0)
  let prior = edges[0]?.t, longest = 0, example = null
  for (const { t, instance, id } of edges) {
    const us = t - prior
    byConcurrencyUs[active.size] += us
    if (active.size === ids.length && us > longest) {
      longest = us
      example = { start: stampUs(prior), end: stampUs(t), games: ids.map(i => active.get(i)) }
    }
    if (id) {
      assert(!active.has(instance), 'Partite simultanee nella stessa istanza')
      active.set(instance, id)
    } else assert(active.delete(instance))
    prior = t
  }
  assert.equal(active.size, 0)
  const byConcurrencyMs = byConcurrencyUs.map(us => us / 1000)
  return { byConcurrencyMs, overlapMs: byConcurrencyMs[ids.length], example }
}

function checkFlags(row, monitor) {
  const { aggregatePercent, otherCore, chessCore } = monitor
  const { flags, total, max, chess, engines, gui, unknown } = row
  assert(total >= 0 && total <= 100 && max >= chess && chess >= 0)
  for (const count of [engines, gui, unknown]) assert(Number.isInteger(count) && count >= 0)
  const limits = [['cpu', total, aggregatePercent], ['processo', max, otherCore],
    ['scacchi', chess, chessCore]]
  assert.deepEqual(flags, limits.map(([flag]) => flag).filter(f => flags.includes(f)))
  // La soglia è applicata prima di salvare quattro decimali. L'uguaglianza
  // arrotondata da sola non distingue i due lati della soglia.
  for (const [flag, value, limit] of limits) {
    if (flag === 'scacchi' && engines > 0) assert(flags.includes(flag))
    else if (value !== limit) assert.equal(flags.includes(flag), value > limit)
  }
}

function loadSummary(instances, processes, start, end, rows, monitor) {
  const active = rows.slice(2)
  const from = utc(start), to = utc(end)
  let weighted = 0, duration = 0
  assert(utc(rows[1].to) <= utc(start) && utc(rows.at(-1).to) >= utc(end))
  const expected = new Map(processes.map(({ hash, ...p }) => [p.pid, p]))
  assert.equal(expected.size, 24, 'PID mancanti o condivisi fra istanze')
  for (const [i, row] of rows.entries()) {
    assert(utc(row.from) < utc(row.to))
    if (i) assert.equal(row.from, rows[i - 1].to)
    checkFlags(row, monitor)
    // Si pesa la CPU per la parte di ogni intervallo sovrapposta alla serie.
    // I valori del primo e ultimo intervallo riflettono anche il margine esterno.
    const ms = Math.max(0, Math.min(to, utc(row.to)) - Math.max(from, utc(row.from)))
    weighted += ms * row.total
    duration += ms
    if (i < 2) assert(row.total < 25 && !row.flags.length && !row.ours.length)
    const pids = new Set(row.ours.map(p => p.pid))
    assert.equal(pids.size, row.ours.length)
    for (const p of row.ours) assert.deepEqual(p, expected.get(p.pid))
    for (const item of instances) {
      // Un campione durante la chiusura può contenere solo parte dei processi.
      if (row.to >= item.observed && row.to <= item.pgnEnd)
        for (const pid of item.pids) assert(pids.has(pid), 'Processo atteso assente durante le partite')
    }
  }
  for (const item of instances) {
    const snapshot = active.find(row => row.to === item.observed)
    for (const pid of item.pids) assert(snapshot.ours.some(p => p.pid === pid))
  }
  const fullSamples = active.filter(r => r.ours.length === 24).length
  assert(fullSamples > 0, 'Nessun campione con le otto istanze complete')
  assert(duration > 0 && duration === to - from)
  const peak = key => Math.max(...active.map(r => r[key]))
  return { samples: rows.length, activeSamples: active.length, fullSamples, pids: [...expected.keys()],
    meanTotal: weighted / duration, maxTotal: peak('total'), maxOther: peak('max'), maxChess: peak('chess'),
    maxEngines: peak('engines'), maxGui: peak('gui'), maxUnknown: peak('unknown'),
    flags: rows.filter(r => r.flags.length) }
}

// Dopo verifyFlows. I tempi monotoni delle otto istanze hanno un'origine
// comune. Il totale include avvio, partite e chiusura degli arbitri.
export function timing(games) {
  return reconstruct(games, plan, read('carico.json'), hash(path('carico.json')),
    i => read(folder(i) + '/serie.json'),
    i => gunzipSync(readFileSync(path(folder(i) + '/arbitro.log.gz'))).toString('utf8'))
}

export function reconstruct(games, config, samples, loadHash, series, traceLog) {
  assert.equal(games.length, 384)
  assert.deepEqual(config.instances.map(p => p.instance), ids)
  const windows = [], traces = [], processes = []
  const instances = config.instances.map(({ instance, version, group, bin }) => {
    const log = series(instance)
    assert.deepEqual([log.instance, log.version, log.group], [instance, version, group])
    assert.deepEqual(log.bin, bin)
    assert.deepEqual(bin, { andrea: config.bin[version], stockfish: config.bin.stockfish })
    const { start, end, startMs, endMs, durationMs, observed } = log
    assert.deepEqual(log.monitorErrors, [])
    assert.equal(log.load, loadHash)
    assert(utc(start) <= utc(observed) && utc(observed) <= utc(end))
    assert(Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs)
    assert(Math.abs(durationMs - (endMs - startMs)) < 0.000001)
    assert.deepEqual(log.processes.map(p => p.role).sort(), ['andrea', 'fastchess', 'stockfish'])
    for (const p of log.processes) {
      assert(Number.isInteger(p.pid) && p.pid > 0)
      assert.equal(p.priority, 'Normal')
      assert.equal(p.instance, instance)
      assert.equal(p.hash, p.role === 'fastchess' ? config.fastchess.exe : bin[p.role])
      if (p.role === 'fastchess') assert.equal(p.pid, log.pid)
      processes.push(p)
    }
    const local = games.filter(g => g.instance === instance).sort((a, b) => a.localId - b.localId)
    assert.equal(local.length, 48)
    let last = Math.floor(utc(start) / 1000) * 1000
    for (const [i, game] of local.entries()) {
      assert.equal(game.localId, i + 1)
      assert.equal(game.id, (instance - 1) * 48 + game.localId)
      const from = stamp(game.start), to = stamp(game.end)
      assert(from >= last && from <= to && to <= utc(end))
      assert([0, 1000].includes(to - from - game.durationMs), 'Durata PGN incoerente')
      windows.push({ id: game.id, instance, start: from * 1000, end: to * 1000 })
      last = to
    }
    traces.push(...traceWindows(local, traceLog(instance)))
    return { instance, version, group, start, end, startMs, endMs, durationMs, observed, pids: log.processes.map(p => p.pid),
      pgnStart: iso(stamp(local[0].start)), pgnEnd: iso(last) }
  })
  const starts = instances.map(i => i.startMs), ends = instances.map(i => i.endMs)
  const start = instances[starts.indexOf(Math.min(...starts))].start
  const end = instances[ends.indexOf(Math.max(...ends))].end
  const startSpreadMs = Math.max(...starts) - Math.min(...starts)
  const wallMs = Math.max(...ends) - Math.min(...starts)
  const overlapMs = Math.min(...ends) - Math.max(...starts)
  assert(overlapMs > 0)
  const conservative = sweep(windows, 1000000)
  const pgn = { resolutionMs: 1000, ...sweep(windows, 0),
    minimumOverlapMs: conservative.overlapMs, example: conservative.example }
  const trace = { resolutionMs: 0.001, ...sweep(traces, 0) }
  assert(pgn.overlapMs > 0 && trace.overlapMs > 0, 'Nessun intervallo di otto partite simultanee')
  return { start, end, wallMs, gamesPerMinute: games.length * 60000 / wallMs, startSpreadMs,
    overlapMs, overlapPercent: 100 * overlapMs / wallMs, instances, pgn, trace,
    load: loadSummary(instances, processes, start, end, samples, config.monitor) }
}
