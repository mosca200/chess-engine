import assert from 'node:assert/strict'
import { command } from './piano.mjs'
import { compare, isProfile, isTrace, parse } from './risposta.mjs'

const engines = ['old', 'new']
const terminalWork = ['qnodes', 'tthits', 'probes', 'researches', 'evaluations',
  'decisions', 'open', 'questions', 'interrupted']

export function factory(plan, inputs) {
  const prior = new Map()
  const key = row => row.id + '/' + row.code
  function request(phase, row) {
    return command(plan, inputs, phase, row)
  }
  async function collect(sessions, phase, row) {
    const req = request(phase, row)
    const raw = {}
    for (const engine of row.engine ? [row.engine] : engines) {
      try {
        raw[engine] = await sessions[engine].search(req)
      } catch (error) {
        error.partial = { raw, engine, request: req, exchange: error.exchange }
        throw error
      }
    }
    return raw
  }

  function verify(phase, row, raw) {
    const req = request(phase, row)
    const { position, legal, terminal } = inputs.get(row.id)
    const expected = row.engine ? [row.engine] : engines
    assert.deepEqual(Object.keys(raw), expected)
    const context = { id: row.id, code: row.code, position, ...req }
    if (expected.length === 2) compare(raw.old.lines, raw.new.lines, context)
    let parsed
    for (const engine of expected) {
      const result = raw[engine]
      const { lines } = result
      const { mode } = plan.configurations[row.code]
      parsed = parse(result, mode)
      assert.equal(parsed.ttbytes, plan.ttBytes)
      assert(legal.length ? legal.includes(parsed.move) : parsed.move === '0000', 'Risposta illegale ' + row.id)
      for (const level of parsed.levels) assert(legal.includes(level.move))
      assert.match(req.go, /^go (depth [1-9]\d*|nodes \d+)$/)
      const [_, budget, number] = req.go.split(' ')
      if (terminal) {
        // Prima del totale e di bestmove deve esserci solo la causa prevista.
        assert.deepEqual(lines.slice(0, -2), ['info string terminal ' + terminal], 'Terminale discordante')
        for (const field of terminalWork)
          assert.equal(parsed[field], 0, 'Lavoro alla radice terminale, contatore ' + field)
        assert.equal(parsed.nodes, budget === 'nodes' && +number === 0 ? 0 : 1, 'Visite alla radice terminale')
      } else {
        assert(!lines.some(l => l.startsWith('info string terminal ')), 'Terminale inatteso')
        if (budget === 'depth') {
          assert.equal(parsed.decisions, +number, 'Profondità incompleta')
          assert.equal(parsed.nodes, parsed.levels.at(-1).nodes)
          assert.equal(parsed.interrupted, 0)
        } else assert.equal(parsed.nodes, +number, 'Budget di visite inatteso')
      }
      if (row.expect === 'question') assert.equal(parsed.interrupted, 1)
      if (['research', 'probe'].includes(row.expect))
        assert(lines.includes('info string pvs interrupted ' + row.expect))
      if (row.expect?.startsWith('d')) assert.equal(parsed.decisions, +row.expect.slice(1))
      const detailed = lines.some(isTrace)
      const profiled = lines.some(isProfile)
      assert.equal(profiled, phase === 'profile')
      if (phase !== 'trace') assert(!detailed)
      else if (!terminal && mode !== 'AlphaBeta' && +number >= 4) assert(detailed, 'Traccia vuota')
      const simple = detailed || profiled ? lines.filter(l => !isTrace(l) && !isProfile(l)) : lines
      const id = key(row)
      // I due go successivi non reinviano position né modificano opzioni.
      if (phase === 'edges') {
        const k = engine + '/edges'
        if (row.repeat) compare(prior.get(k), simple, context)
        prior.set(k, simple)
      } else if (phase !== 'warmup') {
        if (prior.has(id)) compare(prior.get(id), simple, context)
        else prior.set(id, simple)
      }
    }
    return parsed
  }
  return { collect, verify, request }
}
