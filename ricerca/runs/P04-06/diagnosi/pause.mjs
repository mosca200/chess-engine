import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { folder, path, plan, read } from '../../../duello/base.mjs'
import { replay } from '../../../duello/flussi-partite.mjs'

const micros = time => {
  const [h, m, s, us] = time.split(/[:.]/).map(Number)
  return ((h * 60 + m) * 60 + s) * 1000000 + us
}

// Diagnosi a posteriori. Conserva separati gli avvisi per tempo e gli avvisi
// sulla prima mossa della PV di Stockfish già gestiti dal controllo originario.
export function pauses(book) {
  const interruptions = [], warnings = [], rejected = []
  for (const { instance, id, openings } of plan.instances) {
    const file = name => path(folder(instance) + '/' + name)
    const raw = gunzipSync(readFileSync(file('arbitro.log.gz'))).toString('utf8')
    let previous
    const forfeits = []
    for (const [j, line] of raw.split(/\r?\n/).entries()) {
      const match = line.match(/^\[\w+ *\] \[(\d\d:\d\d:\d\d\.\d{6})\]/)
      if (!match) continue
      const time = match[1]
      const entry = { line: j + 1, time, excerpt: line.slice(0, 94) }
      if (previous) {
        const gapUs = micros(time) - micros(previous.time)
        if (gapUs >= 1000000) interruptions.push({ instance, gapUs, previous, next: entry })
      }
      previous = entry
      if (line.startsWith('[WARN') && line.includes('loses on time')) {
        forfeits.push(line)
        warnings.push({ instance, line: j + 1, time, message: line })
      }
    }
    if (!forfeits.length) continue
    // Far fallire esplicitamente il controllo congelato di ogni singolo
    // flusso con timeout, anche quello successivo al primo rifiuto.
    assert.equal(forfeits.length, 1)
    const log = read(folder(instance) + '/serie.json')
    assert.throws(() => replay(openings.map(n => book[n - 1]), log, id, file), e =>
      e.code === 'ERR_ASSERTION' && e.message === forfeits[0])
    rejected.push(instance)
  }
  assert.deepEqual(rejected, [6, 7])
  const distanceUs = micros(warnings[1].time) - micros(warnings[0].time)
  const sameMillisecond = interruptions.filter(x => warnings.some(w => w.time.slice(0, 12) === x.next.time.slice(0, 12)))
  const load = read('carico.json').filter(row =>
    row.from <= '2026-12-29T22:27:49.351Z' && row.to >= '2026-12-29T22:27:49.351Z')
  assert.equal(load.length, 1)
  const { ours, ...sample } = load[0]
  return { valid: false, rejected, warnings, distanceUs, minimumGapUs: 1000000, interruptions,
    concurrentGaps: sameMillisecond.map(x => x.instance), sample: { ...sample, expectedProcesses: ours.length } }
}
