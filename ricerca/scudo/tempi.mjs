import assert from 'node:assert/strict'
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

// Per ogni intervallo fra estremi consecutivi conta le partite in corso.
// Con margine 1000 resta solo tempo interno certo, anche se ogni partita
// fosse iniziata alla fine del secondo indicato nell'intestazione PGN.
function sweep(games, margin) {
  const edges = []
  for (const { id, instance, start, end } of games) {
    if (start + margin >= end) continue
    edges.push({ t: start + margin, instance, id }, { t: end, instance })
  }
  edges.sort((a, b) => a.t - b.t || Number(!!a.id) - Number(!!b.id))
  const active = new Map(), byConcurrencyMs = [0, 0, 0, 0, 0]
  let prior = edges[0]?.t, longest = 0, example = null
  for (const { t, instance, id } of edges) {
    const ms = t - prior
    byConcurrencyMs[active.size] += ms
    if (active.size === 4 && ms > longest) {
      longest = ms
      example = { start: iso(prior), end: iso(t), games: [1, 2, 3, 4].map(i => active.get(i)) }
    }
    if (id) {
      assert(!active.has(instance), 'Partite simultanee nella stessa istanza')
      active.set(instance, id)
    } else assert(active.delete(instance))
    prior = t
  }
  assert.equal(active.size, 0)
  return { byConcurrencyMs, example }
}

function checkFlags(row) {
  const { aggregatePercent, otherCore, chessCore } = plan.monitor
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

function loadSummary(instances, processes, start, end) {
  const rows = read('carico.json'), active = rows.slice(2)
  assert(utc(rows[1].to) <= utc(start) && utc(rows.at(-1).to) >= utc(end))
  const expected = new Map(processes.map(({ hash, ...p }) => [p.pid, p]))
  assert.equal(expected.size, 12, 'PID mancanti o condivisi fra istanze')
  for (const [i, row] of rows.entries()) {
    assert(utc(row.from) < utc(row.to))
    if (i) assert.equal(row.from, rows[i - 1].to)
    checkFlags(row)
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
  const fullSamples = active.filter(r => r.ours.length === 12).length
  assert(fullSamples > 0, 'Nessun campione con le quattro istanze complete')
  const peak = key => Math.max(...active.map(r => r[key]))
  return { samples: rows.length, activeSamples: active.length, fullSamples, pids: [...expected.keys()],
    maxTotal: peak('total'), maxOther: peak('max'), maxChess: peak('chess'),
    maxEngines: peak('engines'), maxGui: peak('gui'), maxUnknown: peak('unknown'),
    flags: rows.filter(r => r.flags.length) }
}

// Dopo verifyFlows. I tempi monotoni delle quattro istanze hanno un'origine
// comune. Il totale include avvio, partite e chiusura degli arbitri.
export function timing(games) {
  assert.equal(games.length, 128)
  const windows = [], processes = []
  const loadHash = hash(path('carico.json'))
  const instances = plan.instances.map(({ instance }) => {
    const log = read(folder(instance) + '/serie.json')
    const { start, end, startMs, endMs, durationMs, observed } = log
    assert.deepEqual(log.monitorErrors, [])
    assert.equal(log.load, loadHash)
    assert(utc(start) <= utc(observed) && utc(observed) <= utc(end))
    assert(Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs)
    assert(Math.abs(durationMs - (endMs - startMs)) < 0.000001)
    assert.deepEqual(log.processes.map(p => p.role).sort(), ['candidato', 'fastchess', 'riferimento'])
    for (const p of log.processes) {
      assert(Number.isInteger(p.pid) && p.pid > 0)
      assert.equal(p.priority, 'Normal')
      assert.equal(p.instance, instance)
      assert.equal(p.hash, p.role === 'fastchess' ? plan.fastchess.exe : plan.bin[p.role])
      if (p.role === 'fastchess') assert.equal(p.pid, log.pid)
      processes.push(p)
    }
    const local = games.filter(g => g.instance === instance).sort((a, b) => a.localId - b.localId)
    assert.equal(local.length, 32)
    let last = Math.floor(utc(start) / 1000) * 1000
    for (const [i, game] of local.entries()) {
      assert.equal(game.localId, i + 1)
      const from = stamp(game.start), to = stamp(game.end)
      assert(from >= last && from <= to && to <= utc(end))
      assert([0, 1000].includes(to - from - game.durationMs), 'Durata PGN incoerente')
      windows.push({ id: game.id, instance, start: from, end: to })
      last = to
    }
    return { instance, start, end, startMs, endMs, durationMs, observed, pids: log.processes.map(p => p.pid),
      pgnStart: iso(stamp(local[0].start)), pgnEnd: iso(last) }
  })
  const starts = instances.map(i => i.startMs), ends = instances.map(i => i.endMs)
  const start = instances[starts.indexOf(Math.min(...starts))].start
  const end = instances[ends.indexOf(Math.max(...ends))].end
  const startSpreadMs = Math.max(...starts) - Math.min(...starts)
  const wallMs = Math.max(...ends) - Math.min(...starts)
  const overlapMs = Math.min(...ends) - Math.max(...starts)
  assert(overlapMs > 0)
  const { byConcurrencyMs } = sweep(windows, 0)
  const conservative = sweep(windows, 1000)
  assert(byConcurrencyMs[4] > 0, 'Nessun intervallo di quattro partite simultanee nei PGN')
  const pgn = { resolutionMs: 1000, byConcurrencyMs, overlapMs: byConcurrencyMs[4],
    minimumOverlapMs: conservative.byConcurrencyMs[4], example: conservative.example }
  return { start, end, wallMs, gamesPerMinute: games.length * 60000 / wallMs, startSpreadMs,
    overlapMs, overlapPercent: 100 * overlapMs / wallMs, instances, pgn,
    load: loadSummary(instances, processes, start, end) }
}
