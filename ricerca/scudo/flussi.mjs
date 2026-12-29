import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { hash } from '../build-tools/provenienza.mjs'
import { parseUnique } from '../banco/json.mjs'
import { plan as prior } from '../conferma/replica/base.mjs'
import { parsePgn } from '../passati/partite.mjs'
import { verifySeries } from '../selezione/partite.mjs'
import { pgn } from './aperture.mjs'
import { path, plan, read, text } from './base.mjs'

const names = ['Candidato', 'Riferimento']
const rounds = 16
const unzip = file => gunzipSync(readFileSync(file)).toString('utf8').replaceAll('\r\n', '\n')

// Oltre al replay di selezione/partite, confronta stdout partita per partita
// e ricalcola ogni riepilogo cumulativo dopo due coppie, come in P04-04.
function checkReports(output, games) {
  const lines = output.trimEnd().split('\n')
  assert(!/^(?:LLR:|Warning|Error|Fatal)/im.test(output))
  assert.equal(lines.filter(s => s === 'Finished match').length, 1)
  const reports = lines.filter(s => /^(?:Started game |Finished game |Games: |Ptnml\(0-2\): )/.test(s))
  const penta = [0, 0, 0, 0, 0]
  let wins = 0, losses = 0, draws = 0, cursor = 0, summaries = 0
  for (const [i, g] of games.entries()) {
    const vs = '(' + (g.white ? names : names.toReversed()).join(' vs ') + ')'
    assert.equal(reports[cursor++], 'Started game ' + g.id + ' of ' + games.length + ' ' + vs)
    assert.equal(reports[cursor++], 'Finished game ' + g.id + ' ' + vs + ': ' + g.result + ' {' + g.reported + '}')
    if (g.points === 1) wins++
    else if (g.points === 0) losses++
    else { assert.equal(g.points, 0.5); draws++ }
    if (i % 2) penta[2 * (g.points + games[i - 1].points)]++
    if ((i + 1) % 4) continue
    const m = reports[cursor++].match(/^Games: (\d+), Wins: (\d+), Losses: (\d+), Draws: (\d+), Points: ([\d.]+) /)
    assert.deepEqual(m.slice(1).map(Number), [i + 1, wins, losses, draws, wins + draws / 2])
    assert.deepEqual(JSON.parse(reports[cursor++].match(/^Ptnml\(0-2\): (\[[^\]]+\])/)[1]), penta)
    summaries++
  }
  assert.equal(cursor, reports.length)
  return summaries
}

// Il lettore condiviso controlla position, go, mosse e totali TT/PVS.
// Qui si verificano anche le opzioni a ogni ucinewgame e i PID di uscita.
function checkEngines(raw, log, games, book) {
  const seed = log.args[log.args.indexOf('-srand') + 1]
  assert.deepEqual([...raw.matchAll(/Setting seed to: (\d+)$/gm)].map(m => m[1]), [seed])
  const exits = [...raw.matchAll(/terminated with status: (.+)$/gm)].map(m => m[1])
  assert.deepEqual(exits, ['0', '0'])
  const engines = Object.fromEntries(names.map(name => [name, {
    identity: [], options: [], games: 0, moves: 0, ready: 0, answers: 0, closing: []
  }]))
  const expected = []
  for (const g of games) {
    const colors = g.white ? names : names.toReversed()
    for (let j = book[g.opening - 1].moves.length; j < g.plies; j++)
      expected.push([g.id, colors[j % 2]])
  }
  let cursor = 0
  for (const line of raw.split('\n')) {
    if (!line.startsWith('[Engine]')) continue
    const [, name, direction, cmd] = line.match(/^\[Engine\].*?>\s+(\w+) (<---|--->) (.+)$/)
    const e = engines[name]
    assert(e && !e.closing.includes('quit'))
    if (direction === '--->') {
      if (cmd.startsWith('id ') || cmd === 'uciok') e.identity.push(cmd)
      if (cmd === 'readyok') e.answers++
      continue
    }
    if (cmd === 'uci') e.identity.push(cmd)
    else if (cmd.startsWith('setoption ')) e.options.push(cmd)
    else if (cmd === 'ucinewgame') {
      assert.deepEqual(e.identity, ['uci', 'id name Ricerca 0.1', 'id author Progetto Ricerca', 'uciok'])
      assert.deepEqual(e.options, prior.options.slice(1))
      e.options = []
      e.games++
    } else if (cmd === 'isready') e.ready++
    else if (cmd.startsWith('go ')) {
      assert(e.ready && e.ready === e.answers)
      assert.deepEqual([e.games, name], expected[cursor++])
      e.moves++
    } else if (cmd === 'stop' || cmd === 'quit') {
      assert.equal(cursor, expected.length)
      e.closing.push(cmd)
    } else assert(cmd.startsWith('position '), cmd)
  }
  assert.equal(cursor, expected.length)
  for (const [name, e] of Object.entries(engines)) {
    assert.equal(e.games, games.length)
    assert.equal(e.ready, e.answers)
    assert.deepEqual(e.options, [])
    assert.deepEqual(e.closing, ['stop', 'quit'])
    e.options = prior.options.slice(1)
    const pid = log.processes.find(p => p.role === name.toLowerCase()).pid
    assert(raw.split('\n').some(s => s.endsWith('Process destructor called for ' + name + ' with pid ' + pid)))
  }
  return engines
}

function checkExtra(localPath, games) {
  const rows = unzip(localPath('eventi.jsonl.gz')).trim().split('\n')
    .map((s, i) => parseUnique(s, 'evento ' + (i + 1)))
  const { type, pgn: file, sprt, resumed } = rows[0]
  assert.deepEqual([type, file, sprt, resumed], ['roundrobin', 'partite.pgn', false, false])
  assert.equal(rows.at(-1).resumable, false)
  for (const row of rows) if (row.event === 'move') assert.equal(row.legal, true)
  const records = text(localPath('partite.pgn')).replaceAll('\r\n', '\n').trim().split(/\n\n(?=\[Event ")/)
  assert.equal(records.length, games.length)
  for (const [i, record] of records.entries()) {
    const { tags } = parsePgn(record)
    assert.equal(tags.Site, 'Locale')
    assert(!tags.SetUp && !tags.FEN)
    for (const color of ['White', 'Black']) {
      assert.equal(tags['Engine' + color + 'Name'], 'Ricerca 0.1')
      assert.equal(tags['Engine' + color + 'Author'], 'Progetto Ricerca')
    }
    games[i].start = tags.GameStartTime
    games[i].end = tags.GameEndTime
  }
}

function flow(book, seal, { instance, id, args, blocks }) {
  assert.equal(id, 'P02-07-' + instance)
  assert.deepEqual(blocks, [instance, instance + 4])
  const expected = prior.fastchess.args.slice()
  for (const [key, value] of [['-rounds', '16'], ['-event', id], ['-srand', args[args.indexOf('-srand') + 1]]])
    expected[expected.indexOf(key) + 1] = value
  assert.deepEqual(args, expected)
  const prefix = 'istanza-' + instance + '/'
  const localPath = name => path(prefix + name)
  const local = book.filter(row => row.instance === instance)
  assert.equal(local.length, rounds)
  for (const [i, row] of local.entries()) {
    assert.equal(row.round, i + 1)
    assert.equal(row.block, blocks[Math.floor(i / 8)])
  }
  const openings = seal.files[prefix + 'aperture.pgn']
  assert.equal(hash(localPath('aperture.pgn')), openings)
  assert.equal(text(localPath('aperture.pgn')), pgn(local))
  const log = read(prefix + 'serie.json')
  assert.match(log.head, /^[a-f0-9]{40}$/)
  assert.deepEqual(log.processes.map(p => p.role).sort(), ['candidato', 'fastchess', 'riferimento'])
  for (const p of log.processes) {
    assert.equal(p.instance, instance)
    assert.equal(p.priority, 'Normal')
    if (p.role === 'fastchess') {
      assert.equal(p.pid, log.pid)
      assert.equal(p.hash, plan.fastchess.exe)
    }
  }
  // Vista locale dei due registri, senza alterare file o identificativi globali.
  const info = {
    'congelamento.json': { time: seal.time, files: { 'aperture.pgn': openings } },
    'serie.json': log
  }
  const { games, audit, output } = verifySeries(local, {
    path: localPath, read: name => info[name], roles: plan.roles,
    plan: { id, rounds, bin: plan.bin, fastchess: { exe: plan.fastchess.exe, args } }
  })
  assert.equal(games.length, 2 * rounds)
  assert.equal(audit.stop, 'completed')
  assert.equal(audit.stderr, '')
  assert.deepEqual(audit.warnings, [])
  assert(audit.minMs > 0 && audit.wallMs > 0)
  checkExtra(localPath, games)
  audit.uci = checkEngines(unzip(localPath('arbitro.log.gz')), log, games, local)
  audit.plies = games.reduce((sum, g) => sum + g.plies, 0)
  audit.bookPlies = 2 * local.reduce((sum, row) => sum + row.moves.length, 0)
  assert.equal(audit.plies, audit.bookPlies + audit.moves)
  audit.summaries = checkReports(output, games)
  audit.reasons = Object.fromEntries(Object.entries(Object.groupBy(games, g => g.reason))
    .map(([reason, group]) => [reason, group.length]))
  const global = games.map(g => {
    const opening = local[g.opening - 1].n
    const id = 2 * opening - Number(g.white)
    return { ...g, instance, localId: g.id, round: g.opening, id, opening }
  })
  return { games: global, audit: { instance, ...audit }, files: log.files }
}

export function verifyFlows(book) {
  const seal = read('congelamento.json')
  assert.equal(plan.fastchess.exe, prior.fastchess.exe)
  assert.equal(plan.bin.riferimento, prior.bin.candidato)
  assert.notEqual(plan.bin.candidato, plan.bin.riferimento)
  assert.deepEqual(plan.roles, ['riferimento', 'candidato'])
  assert.deepEqual(plan.instances.map(p => p.instance), [1, 2, 3, 4])
  assert.equal(book.length, 64)
  for (const [i, row] of book.entries()) assert.equal(row.n, i + 1)
  assert.equal(new Set(book.map(row => row.orbit)).size, 64)
  const flows = plan.instances.map(item => {
    try { return flow(book, seal, item) }
    catch (error) { throw new Error('Istanza ' + item.instance + ', controlli falliti', { cause: error }) }
  })
  const audits = flows.map(f => f.audit)
  assert.equal(new Set(audits.map(a => a.head)).size, 1)
  for (const file of ['partite.pgn', 'eventi.jsonl.gz', 'arbitro.log.gz'])
    assert.equal(new Set(flows.map(f => f.files[file].original)).size, 4, 'Flusso duplicato ' + file)
  const games = flows.flatMap(f => f.games).sort((a, b) => a.id - b.id)
  assert.equal(games.length, 128)
  for (const [i, g] of games.entries()) {
    assert.equal(g.id, i + 1)
    assert.equal(g.opening, 1 + Math.floor(i / 2))
    assert.equal(g.white, i % 2 === 0)
  }
  return { games, audits }
}
