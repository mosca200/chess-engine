import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reconstruct } from './tempi.mjs'

// Otto flussi sintetici che attraversano la mezzanotte locale. I tempi
// di avvio, dei PGN e degli intervalli UCI sono volutamente differenti.
function fixture() {
  const versions = ['stabile', 'scudo', 'scudo', 'stabile', 'stabile', 'scudo', 'scudo', 'stabile']
  const config = {
    fastchess: { exe: 'F' }, bin: { stabile: 'A', scudo: 'B', stockfish: 'S' },
    monitor: { aggregatePercent: 75, otherCore: 0.75, chessCore: 0.1 },
    instances: versions.map((version, i) => ({
      instance: i + 1, version, group: Math.floor(i / 2),
      bin: { andrea: version === 'stabile' ? 'A' : 'B', stockfish: 'S' }
    }))
  }
  const time = ms => new Date(Date.parse('2026-12-29T22:59:58Z') + ms).toISOString()
  const tag = ms => time(ms + 3600000).slice(0, 19) + ' +0100'
  const clock = ms => time(ms + 3600000).slice(11, 23)
  const games = [], logs = {}, traces = {}, all = []
  for (const { instance, group, version, bin } of config.instances) {
    const startMs = 10 * instance, endMs = 192000 + startMs
    const processes = ['fastchess', 'andrea', 'stockfish'].map((role, i) => ({
      role, instance, pid: instance * 100 + i, priority: 'Normal', hash: role === 'fastchess' ? 'F' : bin[role]
    }))
    logs[instance] = { instance, group, version, bin, processes, pid: processes[0].pid,
      startMs, endMs, durationMs: endMs - startMs, start: time(startMs), end: time(endMs),
      observed: time(5000), load: 'L', monitorErrors: [] }
    all.push(...processes.map(({ hash, ...p }) => p))
    const lines = []
    for (let i = 0; i < 48; i++) {
      const ms = i * 4000, n = i + 1
      games.push({ instance, id: (instance - 1) * 48 + n, localId: n, start: tag(ms),
        end: tag(ms + 4000), durationMs: 3000 })
      const marker = '[TRACE ] [00:00:00.000000] <  2> fastchess --- Game ' + n + ' between Andrea and Stockfish '
      const engine = t => '[Engine] [' + clock(ms + t)
      lines.push(marker + 'starting',
        engine(100 + startMs) + '001] <  2>  Andrea <--- go wtime 2000',
        engine(200) + '000] <  2>  Andrea ---> bestmove e2e4',
        engine(201) + '000] <  2>  Stockfish <--- go wtime 1900',
        engine(3900 - startMs) + '006] <  2>  Stockfish ---> bestmove e7e5',
        marker + 'finished')
    }
    traces[instance] = lines.join('\r\n')
  }
  const rows = []
  for (let i = -1; i <= 39; i++) {
    rows.push({ from: time((i - 1) * 5000), to: time(Math.min(i * 5000, 192090)),
      ours: i > 0 && i < 39 ? structuredClone(all) : [], total: i <= 1 ? 20 : 60,
      max: 0.05, chess: 0, engines: 0, gui: 0, unknown: 0, flags: [] })
  }
  return { games, rows, logs, traces,
    run: () => reconstruct(games, config, rows, 'L', i => logs[i], i => traces[i]) }
}

test('P04-06, otto istanze, 24 processi e sovrapposizione dai PGN e dalle ricerche', () => {
  const { games, run } = fixture()
  games.reverse()
  const t = run()
  assert.equal(t.wallMs, 192070)
  assert.equal(t.startSpreadMs, 70)
  assert.equal(t.overlapMs, 191930)
  assert.equal(t.gamesPerMinute, 384 * 60000 / 192070)
  assert.equal(t.pgn.overlapMs, 192000)
  assert.equal(t.pgn.minimumOverlapMs, 144000)
  assert.equal(t.trace.overlapMs, 174720.24)
  assert.equal(t.trace.byConcurrencyMs.length, 9)
  assert.deepEqual(t.trace.example.games, [1, 49, 97, 145, 193, 241, 289, 337])
  assert.equal(t.load.pids.length, 24)
  assert.equal(t.load.fullSamples, 38)
  assert.equal(t.load.maxTotal, 60)
  assert(Math.abs(t.load.meanTotal - (60 - 40 * 4990 / 192070)) < 1e-10)
})

test('P04-06, controlli sulle anomalie dei processi, delle marche e dei flussi', () => {
  for (const alter of [
    f => { f.logs[1].processes[1].hash = 'B' },
    f => { f.logs[8].processes[2].priority = 'High' },
    f => { f.logs[8].processes[2].pid = f.logs[1].processes[2].pid },
    f => { f.rows[7].ours.pop() },
    f => { f.rows[1].total = 26 },
    f => { f.rows[3].max = 1 },
    f => { f.games[0].durationMs = 1000 },
    f => { f.games[0].end = f.games[1].end },
    f => { f.traces[8] = f.traces[8].replace('Andrea ---> bestmove', 'Stockfish ---> bestmove') },
    f => { f.traces[1] = f.traces[1].slice(0, -20) }
  ]) {
    const f = fixture()
    alter(f)
    assert.throws(f.run, assert.AssertionError)
  }
})
