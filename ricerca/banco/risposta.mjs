import assert from 'node:assert/strict'

// Sono variabili il tempo interno (livelli e totale), il tempo sulle pipe
// e il picco di memoria del processo. La dimensione della TT resta vincolante.
const interval = /^info string interval depth (\d+) lower (-?\d+) upper (-?\d+)$/
const level = /^info depth (\d+)(?: score (cp|mate) (-?\d+)(?: (lowerbound|upperbound))?)? nodes (\d+) time (\d+) pv ([a-h][1-8][a-h][1-8][qrbn]?)$/
const end = /^bestmove (0000|[a-h][1-8][a-h][1-8][qrbn]?)$/
const counters = ['nodes', 'qnodes', 'time', 'tthits', 'ttbytes', 'peakbytes', 'mode', 'probes', 'researches',
  'evaluations', 'decisions', 'open', 'questions', 'interrupted']
const trace = /^info string (?:question|candidate|defense) /
export const isProfile = s => s.startsWith('info string profile ')

function total(line) {
  const values = line.split(' ').slice(3)
  assert.equal(values.length, counters.length * 2)
  const result = {}
  for (const [i, field] of counters.entries()) {
    assert.equal(values[2 * i], field)
    const raw = values[2 * i + 1]
    if (field === 'mode') result.mode = raw
    else {
      assert(/^\d+$/.test(raw) && Number.isSafeInteger(+raw), field)
      result[field] = +raw
    }
  }
  return result
}

export function parse({ lines, ns }, mode) {
  assert(Number.isSafeInteger(ns) && ns > 0)
  assert(lines.length >= 2 && end.test(lines.at(-1)), 'Manca bestmove')
  const move = lines.at(-1).match(end)[1]
  assert(lines.at(-2).startsWith('info string total nodes '), 'Manca il totale')
  const c = total(lines.at(-2))
  assert.equal(c.mode, mode)
  assert(c.qnodes <= c.nodes && c.tthits <= c.nodes && c.open <= c.decisions && c.interrupted <= 1)
  const levels = []
  let bounds
  for (const line of lines.slice(0, -2)) {
    if (trace.test(line) || isProfile(line)) continue
    const raw = line.match(interval)
    if (raw) {
      assert(!bounds && +raw[1] === levels.length + 1 && +raw[2] <= +raw[3])
      bounds = [+raw[2], +raw[3]]
      continue
    }
    const match = line.match(level)
    if (!match) {
      assert(/^info string (?:pvs interrupted (?:probe|research)$|terminal |draw claim available |limite di sicurezza )/.test(line),
        'Riga UCI inattesa ' + line)
      continue
    }
    const [, depth, kind, value, side, nodes, ms, best] = match
    assert.equal(+depth, levels.length + 1)
    assert(+nodes > (levels.at(-1)?.nodes ?? 0) && +nodes <= c.nodes)
    const score = kind === 'mate' ? (+value > 0 ? 30001 - 2 * value : -30000 - 2 * value) : +value
    if (!bounds) assert(kind && !side, 'Punteggio esatto assente')
    const [lower, upper] = bounds ?? [score, score]
    if (kind) {
      assert.equal(score, side === 'upperbound' ? upper : lower)
      assert.equal(Boolean(side), lower < upper)
    } else assert(lower === -29998 && upper === 29999)
    levels.push({ depth: +depth, move: best, nodes: +nodes, lower, upper, ms: +ms })
    bounds = undefined
  }
  assert(!bounds)
  assert.equal(levels.length, c.decisions)
  assert.equal(levels.filter(l => l.lower < l.upper).length, c.open)
  if (levels.length) assert.equal(move, levels.at(-1).move, 'Decisione incompleta pubblicata')
  return { move, levels, ...c }
}

export function canonical(line) {
  if (line.startsWith('info depth ') || line.startsWith('info string total '))
    return line.replace(/ time \d+ /, ' time * ').replace(/ peakbytes \d+ /, ' peakbytes * ')
  return line
}

// Il confronto avviene anche sulle righe di diagnostica, mantenendone l'ordine.
// La prima differenza conserva il dialogo necessario per riprodurla.
export function compare(before, after, request) {
  const n = Math.max(before.length, after.length)
  for (let i = 0; i < n; i++) {
    if (canonical(before[i] ?? '') !== canonical(after[i] ?? '')) {
      const error = new Error('Divergenza UCI alla riga ' + (i + 1))
      error.difference = { request, line: i + 1, old: before[i] ?? null, new: after[i] ?? null }
      throw error
    }
  }
}
export const isTrace = line => trace.test(line)
