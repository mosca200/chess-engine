// Da root: node ricerca/banco/test/orologi-uci.mjs ricerca/build/motore.exe
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { open } from '../sessione.mjs'
import { compare, isProfile, parse } from '../risposta.mjs'
import { startBoard } from '../partite.mjs'

const mode = 'PVS'
const session = await open(resolve(process.argv[2]), { timeoutMs: 3000 })
const errors = []
try {
  await session.ready(['setoption name SearchMode value ' + mode, 'setoption name ProfileSearch value Summary'])
  for (const [moves, invalid, own] of [
    [[], ['btime 1200', 'winc 30', 'movestogo 30'], 'wtime'],
    [['e2e4'], ['wtime 1200', 'binc 30'], 'btime']
  ]) {
    const position = 'position startpos' + (moves.length ? ' moves ' + moves.join(' ') : '')
    const legal = new Set(startBoard(moves).moves({ verbose: true }).map(m => m.lan))
    function check(raw) {
      const result = parse(raw, mode)
      assert(legal.has(result.move) && result.levels.every(l => legal.has(l.move)))
      assert.equal(raw.lines.filter(isProfile).length, result.decisions)
      return result
    }
    const before = await session.search({ position, go: 'go depth 2' })
    assert.equal(check(before).decisions, 2)
    for (const params of invalid) {
      const go = 'go ' + params
      // search effettua anche la barriera isready / readyok dopo bestmove.
      const raw = await session.search({ position, go, stopAfterMs: 250 })
      const recovery = await session.search({ go: 'go depth 2' })
      const result = check(recovery)
      assert.equal(result.decisions, 2)
      const simple = r => r.lines.filter(line => !isProfile(line))
      compare(simple(before), simple(recovery), { position, go })
      console.log(position, go, 'stop esterno', raw.stopNs !== null, (raw.ns / 1e6).toFixed(3) + ' ms',
        raw.lines.at(-1), 'readyok, recupero PVS Summary d2', result.move)
      // Raccogliamo tutti e cinque gli esiti anche sul riferimento difettoso.
      if (raw.stopNs !== null || raw.lines.length !== 2 ||
          raw.lines[0] !== 'info string errore orologio mancante per il lato al tratto' ||
          raw.lines[1] !== 'bestmove 0000') errors.push(go)
    }
    for (const params of [own + ' 1200', own + ' 0']) {
      const raw = await session.search({ position, go: 'go ' + params, stopAfterMs: 1000 })
      const result = check(raw)
      assert.equal(raw.stopNs, null)
      if (params.endsWith(' 0')) assert.equal(result.nodes, 0)
      console.log(position, 'go', params, 'bestmove', result.move, 'visite', result.nodes)
    }
  }
  for (const go of ['go btime 1200 nodes 1', 'go winc 30 depth 2', 'go movestogo 30 movetime 25',
    'go', 'go infinite', 'go btime 1200 infinite']) {
    const stop = go === 'go' || go.endsWith(' infinite')
    const raw = await session.search({ position: 'position startpos', go, stopAfterMs: stop ? 40 : 1000 })
    assert.equal(raw.stopNs !== null, stop)
    const result = parse(raw, mode)
    assert(startBoard().moves({ verbose: true }).some(m => m.lan === result.move))
    if (go.endsWith('nodes 1')) assert.equal(result.nodes, 1)
    if (go.endsWith('depth 2')) assert.equal(result.decisions, 2)
    console.log(go, 'stop esterno', stop, 'bestmove', result.move)
  }
} finally { await session.close() }
if (errors.length) {
  console.error('Rifiuto assente o non conforme per', errors.join(', '))
  process.exitCode = 1
} else console.log('OK · cinque rifiuti singoli senza ricerca, cinque recuperi e dieci controlli validi')
