import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { hash } from '../../../build-tools/provenienza.mjs'
import { folder, path, plan, read, text } from '../../../duello/base.mjs'
import { reconstruct } from '../../../duello/tempi.mjs'
import { parsePgn } from '../../../passati/partite.mjs'

const file = (instance, name) => path(folder(instance) + '/' + name)
const series = instance => read(folder(instance) + '/serie.json')
const unzip = (instance, name) => gunzipSync(readFileSync(file(instance, name))).toString('utf8')
const utc = tag => Date.parse(tag.replace(' ', ''))
const stamp = line => line.match(/^\[\w+ *\] \[(\d\d:\d\d:\d\d\.\d{6})\]/)[1]
const micros = time => time.slice(0, 8).split(':').reduce((s, part) => 60 * s + Number(part), 0) * 1e6 +
  Number(time.slice(-6))

// Isola l'ultima richiesta del motore sanzionato. I tempi sono quelli
// scritti dall'arbitro locale. Non provano quando il motore abbia scritto
// sul proprio canale o perché fastchess abbia contabilizzato la durata.
function timeout(entry, lines, tags, events) {
  const { id, instance, localId } = entry
  const warnings = lines.flatMap((line, i) => line.includes(' loses on time by ') ? [i] : [])
  assert.equal(warnings.length, 1)
  const warning = lines[warnings[0]]
  const [, engine, over] = warning.match(/Engine (\w+) loses on time by (\d+)ms$/)
  const white = tags.White === engine
  assert(white || tags.Black === engine)
  assert.equal(tags.Result, white ? '0-1' : '1-0')
  const goIndex = lines.findLastIndex(l => l.includes(engine + ' <--- go '))
  assert(goIndex >= 0)
  const last = lines.slice(goIndex)
  const go = last[0]
  const [, w, b] = go.match(/go wtime (\d+) btime (\d+) winc 20 binc 20$/)
  const availableMs = Number(white ? w : b)
  const overrunMs = Number(over)
  const chargedMs = availableMs + overrunMs
  const best = last.find(l => l.includes(engine + ' ---> bestmove '))
  const move = best.match(/bestmove (\w+)/)[1]
  const times = {
    go: stamp(go), bestmove: stamp(best),
    done: stamp(last.find(l => l.includes(engine + ' is done thinking'))),
    isready: stamp(last.find(l => l.includes(engine + ' <--- isready'))),
    warning: stamp(warning), stop: stamp(last.find(l => l.includes(engine + ' <--- stop'))),
    finished: stamp(lines.at(-1))
  }
  // I due episodi ricadono nello stesso minuto locale, senza cambio di giorno.
  const delta = (a, b) => micros(times[b]) - micros(times[a])
  const goToDoneUs = delta('go', 'done')
  assert.equal(Math.floor(goToDoneUs / 1000), chargedMs)
  const end = events.find(e => e.event === 'game_finished' && e.game === localId)
  assert.equal(end.termination, 'time_forfeit')
  assert.equal(end.result, tags.Result)
  assert.equal(end.reason, (white ? 'White' : 'Black') + ' loses on time (' + overrunMs + 'ms overrun)')
  const lastMove = events.findLast(e => e.event === 'move' && e.game === localId)
  const recorded = lastMove.engine === engine
  if (recorded) {
    assert.equal(lastMove.move, move)
    assert.equal(lastMove.time_ms, chargedMs)
  }
  const total = last.find(l => l.includes(engine + ' ---> info string total '))
  return { id, instance, localId, engine, availableMs, chargedMs, overrunMs, move,
    recorded, lastEventMove: lastMove.move, times, offset: tags.GameStartTime.slice(-5),
    totalUciMs: total ? Number(total.match(/ time (\d+) /)[1]) : null,
    goToBestmoveUs: delta('go', 'bestmove'), bestmoveToDoneUs: delta('bestmove', 'done'),
    goToDoneUs, afterIsready: delta('isready', 'bestmove') > 0, stopToFinishUs: delta('stop', 'finished') }
}

export function timing(games) {
  const durationChecks = [], anomalies = [], timeouts = [], windows = []
  if (games) assert.equal(games.length, 384)
  for (const { instance } of plan.instances) {
    const log = series(instance)
    for (const name of ['partite.pgn', 'arbitro.log.gz', 'eventi.jsonl.gz'])
      assert.equal(hash(file(instance, name)), log.files[name].stored)
    const pgn = text(file(instance, 'partite.pgn')).trim().replaceAll('\r\n', '\n').split(/\n\n(?=\[Event ")/)
    assert.equal(pgn.length, 48)
    for (const [i, record] of pgn.entries()) {
      const { tags } = parsePgn(record)
      const localId = i + 1, id = (instance - 1) * 48 + localId
      assert.equal(Number(tags.GameId), localId)
      const start = tags.GameStartTime, end = tags.GameEndTime
      const durationMs = tags.GameDuration.split(':').reduce((s, part) => 60 * s + Number(part), 0) * 1000
      if (games) {
        const g = games.find(game => game.id === id)
        assert.deepEqual([g.instance, g.localId, g.start, g.end, g.durationMs], [instance, localId, start, end, durationMs])
      }
      const elapsedMs = utc(end) - utc(start)
      const deltaMs = elapsedMs - durationMs
      const entry = { id, instance, localId, start, end, durationMs, elapsedMs, deltaMs }
      durationChecks.push(entry)
      if (![0, 1000].includes(deltaMs)) anomalies.push({ type: 'GameDuration', ...entry })
      if (tags.Termination === 'time forfeit') {
        const raw = unzip(instance, 'arbitro.log.gz').split(/\r?\n/)
        const marker = 'Game ' + localId + ' between '
        const a = raw.findIndex(l => l.includes(marker) && l.endsWith(' starting'))
        const b = raw.findIndex(l => l.includes(marker) && l.endsWith(' finished'))
        assert(a >= 0 && b > a)
        const events = unzip(instance, 'eventi.jsonl.gz').trim().split('\n').map(l => JSON.parse(l))
        const details = timeout(entry, raw.slice(a, b + 1), tags, events)
        timeouts.push(details)
        anomalies.push({ type: 'time_forfeit', id, instance, localId,
          engine: details.engine, overrunMs: details.overrunMs })
      } else assert.equal(tags.Termination, 'normal')
      // Solo per misurare la sovrapposizione delle finestre [inizio, fine).
      // La durata della finestra deriva dai due estremi. GameDuration è
      // verificata separatamente sopra, conservando integralmente gli scarti.
      windows.push({ id, instance, localId, start, end, durationMs: elapsedMs })
    }
  }
  assert.deepEqual(timeouts.map(t => [t.instance, t.localId]), [[6, 2], [7, 2]])
  const aggregate = reconstruct(windows, plan, read('carico.json'), hash(path('carico.json')), series,
    instance => unzip(instance, 'arbitro.log.gz'))
  return { valid: false, ...aggregate, durationChecks, anomalies, timeouts }
}
