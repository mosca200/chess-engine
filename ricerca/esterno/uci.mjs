import assert from 'node:assert/strict'
import { names, plan } from './base.mjs'

// Come in passati/partite.mjs, una sola ricerca in corso e cronologia
// integrale per confrontare ogni richiesta con la partita ricostruita.
export function engineTrace(text) {
  const starts = [], searches = [], warnings = []
  const engines = Object.fromEntries(names.map(name => [name, {
    options: [], games: 0, moves: 0, ready: 0, answers: 0, ponderReplies: 0
  }]))
  let pending
  for (const line of text.split('\n')) {
    if (/^\[(?:WARN|ERR|FATAL)/.test(line)) {
      const match = line.match(/^\[WARN .+Warning; Bestmove does not match beginning of last PV - move (\w+) from Stockfish$/)
      assert(match, line)
      const search = searches.at(-1)
      assert.equal(search.name, 'Stockfish')
      assert.equal(search.move, match[1])
      assert(!search.warning)
      search.warning = true
      warnings.push(searches.length)
    }
    const start = line.match(/Starting engine (\w+) at (.*)$/)
    if (start) {
      const [, name, file] = start
      assert(names.includes(name) && file === name.toLowerCase() + '.exe')
      starts.push(name)
    }
    const match = line.match(/^\[Engine\].*?>\s+(\w+) (<---|--->) (.+)$/)
    if (!match) continue
    const [, name, direction, cmd] = match
    const e = engines[name], role = name.toLowerCase()
    assert(e && starts.includes(name))
    if (direction === '<---') {
      if (cmd.startsWith('setoption ')) {
        assert(e.uci && !pending)
        e.options.push(cmd)
      } else if (cmd === 'isready') e.ready++
      else if (cmd === 'ucinewgame') {
        assert.equal(e.id, plan.names[role])
        assert(e.uci && e.ready === e.answers)
        assert.deepEqual(e.options, plan.options[role].map(o => 'setoption name ' + o.replace('=', ' value ')))
        e.options = []
        e.games++
      } else if (cmd.startsWith('position ')) {
        assert(!pending && e.games)
        pending = { name, position: cmd, game: e.games }
      } else if (cmd.startsWith('go ')) {
        assert.equal(pending.name, name)
        assert.equal(pending.go, undefined)
        assert(e.answers && e.ready === e.answers)
        pending.go = cmd
      } else if (cmd === 'stop' || cmd === 'quit') assert(!pending && e.games === 2 * plan.rounds)
      else assert.equal(cmd, 'uci')
    } else if (cmd.startsWith('id name ')) {
      assert(!e.id)
      e.id = cmd.slice(8)
    } else if (cmd === 'uciok') e.uci = true
    else if (cmd === 'readyok') e.answers++
    else if (cmd.startsWith('option name EvalFile ')) {
      assert.equal(name, 'Stockfish')
      assert.equal(cmd, 'option name EvalFile type string default ' + plan.stockfish.network)
      e.network = plan.stockfish.network
    } else if (cmd === 'option name Ponder type check default false') e.ponderOff = true
    else if (cmd === 'option name SyzygyPath type string default <empty>') e.emptySyzygy = true
    else if (cmd.startsWith('info string Using ')) {
      assert.equal(name, 'Stockfish')
      assert.equal(cmd, 'info string Using 1 thread')
      e.single = true
    } else if (cmd.startsWith('info string NNUE evaluation using ')) {
      assert.equal(name, 'Stockfish')
      assert(cmd.startsWith('info string NNUE evaluation using ' + plan.stockfish.network + ' '))
      assert.equal(pending.name, name)
      pending.network = e.activeNetwork = plan.stockfish.network
    } else if (name === 'Stockfish' && cmd.startsWith('info depth ') && cmd.includes(' pv ')) {
      if (!/ multipv (?!1 )/.test(cmd)) pending.pv = cmd.split(' pv ')[1].split(' ')[0]
    } else if (cmd.startsWith('info string total ')) {
      assert.equal(name, 'Andrea')
      assert.equal(pending.name, name)
      assert(pending.go && !pending.total)
      assert(cmd.includes(' ttbytes ' + plan.ttBytes + ' ') && cmd.includes(' mode PVS '))
      pending.total = true
    } else if (cmd.startsWith('bestmove ')) {
      assert(pending.go && pending.name === name)
      if (name === 'Andrea') assert(pending.total)
      else assert(e.single && e.network && pending.network && pending.pv && e.ponderOff && e.emptySyzygy)
      // Il suffisso ponder è un suggerimento dell'avversario. Ogni go
      // deve contenere soltanto orologi e incrementi, verificati nel replay.
      const move = cmd.match(/^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)(?: ponder ([a-h][1-8][a-h][1-8][qrbn]?))?$/)
      assert(move, cmd)
      if (move[2]) e.ponderReplies++
      e.moves++
      searches.push({ ...pending, move: move[1] })
      pending = undefined
    }
  }
  assert(!pending)
  assert.deepEqual(starts, names)
  for (const s of searches) if (s.name === 'Stockfish') assert.equal(Boolean(s.warning), s.pv !== s.move)
  for (const [name, e] of Object.entries(engines)) {
    assert.equal(e.options.length, 0)
    e.options = plan.options[name.toLowerCase()]
    assert.equal(e.games, 2 * plan.rounds)
    assert.equal(e.ready, e.answers)
  }
  return { starts, searches, engines, warnings }
}
