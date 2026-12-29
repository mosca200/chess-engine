import assert from 'node:assert/strict'
import { names, plan } from '../esterno/base.mjs'
import { isProfile, isTrace, parse } from '../banco/risposta.mjs'

export const authors = { Andrea: 'Progetto Ricerca', Stockfish: 'the Stockfish developers (see AUTHORS file)' }

// Le marche dell'arbitro servono solo all'involucro del parser UCI del banco.
// Per il rapporto dei nodi non si usano né tempi né valutazioni del PGN.
function micros(line) {
  const [, h, m, s, us] = line.match(/^\[Engine\] \[(\d\d):(\d\d):(\d\d)\.(\d{6})\]/)
  return ((+h * 60 + +m) * 60 + +s) * 1e6 + +us
}

export function andreaCounters(lines, ns) {
  assert(!lines.some(s => isTrace(s) || isProfile(s) || s.startsWith('info string limite di sicurezza ')))
  const { nodes, ttbytes, decisions, levels, open } = parse({ lines, ns }, 'PVS')
  assert.equal(ttbytes, plan.ttBytes)
  assert.equal(open, 0)
  assert(nodes > 0)
  const last = levels.at(-1)?.nodes ?? null
  return { depth: decisions, total: nodes, last, after: last === null ? null : nodes - last }
}

// Protocollo congelato di esterno/uci.mjs, con numero di coppie locale.
// Il replay confronta le richieste con la storia e gli orologi delle partite.
export function engineTrace(text, rounds) {
  const starts = [], searches = [], warnings = []
  const engines = Object.fromEntries(names.map(name => [name, {
    options: [], closing: [], games: 0, moves: 0, ready: 0, answers: 0, ponderReplies: 0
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
    if (!match) {
      assert(!line.startsWith('[Engine]'), line)
      continue
    }
    const [, name, direction, cmd] = match
    const e = engines[name], role = name.toLowerCase()
    assert(e && starts.includes(name) && !e.closing.includes('quit'))
    if (name === 'Andrea' && direction === '--->' && pending?.name === name && pending.go)
      pending.lines.push(cmd)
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
        if (name === 'Andrea') {
          pending.lines = []
          pending.from = micros(line)
        }
      } else if (cmd === 'stop' || cmd === 'quit') {
        assert(!pending && e.games === 2 * rounds)
        e.closing.push(cmd)
      } else {
        assert(cmd === 'uci' && !e.uci)
      }
    } else if (cmd.startsWith('id name ')) {
      assert(!e.id)
      e.id = cmd.slice(8)
    } else if (cmd.startsWith('id author ')) {
      assert(!e.author)
      e.author = cmd.slice(10)
      assert.equal(e.author, authors[name])
    } else if (cmd === 'uciok') {
      assert(e.author && e.id && !e.uci)
      e.uci = true
    } else if (cmd === 'readyok') e.answers++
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
      if (name === 'Andrea') {
        assert(pending.total)
        const elapsed = micros(line) - pending.from
        const ns = 1000 * (elapsed < 0 ? elapsed + 86400e6 : elapsed)
        pending.counters = andreaCounters(pending.lines, ns)
        delete pending.lines
        delete pending.from
      } else assert(e.single && e.network && pending.network && pending.pv && e.ponderOff && e.emptySyzygy)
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
    assert.deepEqual(e.closing, ['stop', 'quit'])
    assert.equal(e.options.length, 0)
    e.options = plan.options[name.toLowerCase()]
    assert.equal(e.games, 2 * rounds)
    assert.equal(e.ready, e.answers)
  }
  return { starts, searches, engines, warnings }
}

export function nodeSummary(rows) {
  const included = rows.filter(r => r.depth > 0)
  const sum = key => included.reduce((s, r) => s + r[key], 0)
  const totalNodes = sum('total'), lastNodes = sum('last'), afterNodes = sum('after')
  assert(Number.isSafeInteger(totalNodes) && totalNodes >= lastNodes)
  assert.equal(afterNodes, totalNodes - lastNodes)
  const share = totalNodes ? afterNodes / totalNodes : null
  return { searches: rows.length, completed: included.length, withoutDepth: rows.length - included.length,
    totalNodes, lastNodes, afterNodes, share, percent: share === null ? null : 100 * share }
}

export function nodeReport(rows) {
  const nodes = {}
  const table = ['## Nodi di Andrea dopo l’ultima profondità completata', '',
    '| Versione | Ricerche | Con profondità | Senza profondità | Nodi totali inclusi | Nodi all’ultimo livello | Nodi successivi | Quota |',
    '|---|---:|---:|---:|---:|---:|---:|---:|']
  for (const version of ['stabile', 'scudo']) {
    const s = nodes[version] = nodeSummary(rows.filter(r => r.version === version))
    const pct = s.percent === null ? 'n.d.' : s.percent.toFixed(4).replace('.', ',') + '%'
    table.push('| ' + [version, s.searches, s.completed, s.withoutDepth,
      s.totalNodes, s.lastNodes, s.afterNodes, pct].join(' | ') + ' |')
  }
  assert.equal(rows.length, nodes.stabile.searches + nodes.scudo.searches)
  table.push('', 'Dai soli log UCI di Andrea. Per ogni ricerca con almeno un livello completato sottraggo ' +
    'il conteggio cumulativo dell’ultima riga `info depth` dal totale `info string total nodes`. ' +
    'Divido la somma delle differenze per la somma degli stessi totali. Le ricerche senza profondità ' +
    'completata restano fuori da entrambe le somme. Il rapporto descrive il lavoro svolto a fine ricerca. ' +
    'La sua utilità resta da valutare.', '', '[Contatori per singola ricerca](nodi.csv)', '')
  const csv = ['versione,istanza,partita_locale,apertura,semimossa,profondita,nodi_totali,nodi_ultimo_livello,nodi_successivi']
  for (const r of rows) csv.push([r.version, r.instance, r.localId, r.opening, r.ply, r.depth,
    r.total, r.last, r.after].join(','))
  return { nodes, nodesCsv: csv.join('\n') + '\n', nodesMarkdown: table.join('\n') }
}
