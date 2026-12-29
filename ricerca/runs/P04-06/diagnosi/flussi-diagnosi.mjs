import assert from 'node:assert/strict'
import { hash } from '../../../build-tools/provenienza.mjs'
import { path as original } from '../../../esterno/base.mjs'
import { folder, path, plan, prior, read, text } from '../../../duello/base.mjs'
import { replay } from '../../../duello/flussi-partite.mjs'
import { nodeReport, nodeSummary } from '../../../duello/flussi-uci.mjs'

import { replayInvalid } from './partite-diagnosi.mjs'

// Rilettura successiva agli incidenti, dalla procedura duello/flussi.mjs.
// Non effettua stime di forza, sostituzioni o ripetizioni.
const rounds = 24
const versions = ['stabile', 'scudo']
const reports = ['partite.pgn', 'eventi.jsonl.gz', 'arbitro.log.gz']

function flow(book, records, seal, item) {
  const { instance, version, group, id, args, bin, openings } = item
  assert.equal(id, 'P04-06-' + instance)
  assert.equal(group, Math.floor((instance - 1) / 2))
  assert.equal(version, [1, 4, 5, 8].includes(instance) ? 'stabile' : 'scudo')
  assert.deepEqual(bin, { andrea: plan.bin[version], stockfish: prior.bin.stockfish })
  const expected = prior.fastchess.args.slice()
  expected[expected.indexOf('-event') + 1] = id
  expected[expected.indexOf('-rounds') + 1] = String(rounds)
  assert.deepEqual(args, expected)

  const local = book.filter(row => (row.n - 1) % 4 === group)
  assert.equal(local.length, rounds)
  assert.deepEqual(openings, local.map(row => row.n))
  for (const block of [1, 2, 3, 4, 5, 6])
    assert.equal(local.filter(r => r.block === block).length, 4)
  const prefix = folder(instance) + '/'
  const file = name => path(prefix + name)
  const log = read(prefix + 'serie.json')
  assert.deepEqual([log.instance, log.group, log.version], [instance, group, version])
  assert.match(log.head, /^[0-9a-f]{40}$/)
  assert.deepEqual(log.status, { code: 0, signal: null })
  assert.equal(log.error, undefined)
  assert.equal(log.arbiter, plan.fastchess.exe)
  assert.deepEqual(log.args, args)
  assert.deepEqual(log.bin, bin)
  assert.equal(log.book, seal.files[prefix + 'aperture.pgn'])
  assert.equal(log.book, hash(file('aperture.pgn')))
  assert.equal(text(file('aperture.pgn')).trimEnd(), openings.map(n => records[n - 1]).join('\n\n'))
  assert(seal.time <= log.start && log.start <= log.observed && log.observed <= log.end)
  assert.deepEqual(log.monitorErrors, [])
  assert.equal(log.load, hash(path('carico.json')))
  assert.deepEqual(log.processes.map(p => p.role).sort(), ['andrea', 'fastchess', 'stockfish'])
  for (const p of log.processes) {
    assert.equal(p.instance, instance)
    assert.equal(p.priority, 'Normal')
    assert.equal(p.hash, p.role === 'fastchess' ? log.arbiter : bin[p.role])
    if (p.role === 'fastchess') assert.equal(p.pid, log.pid)
  }
  const invalid = instance === 6 || instance === 7
  const inspect = invalid ? replayInvalid : replay
  const { games, audit, counters, incident } = inspect(local, log, id, file)
  assert.equal(Boolean(incident), invalid)
  return {
    games: games.map(g => ({ ...g, version, instance, localId: g.id, round: g.opening,
      id: (instance - 1) * 2 * rounds + g.id, opening: openings[g.opening - 1] })),
    counters: counters.map(c => ({ version, instance, ...c })),
    incident, audit: { instance, version, group, invalid, searches: audit.moves, ...audit, nodes: nodeSummary(counters) },
    files: log.files, pids: log.processes.map(p => p.pid)
  }
}

export function verifyInvalid(book) {
  const seal = read('congelamento.json')
  for (const k of ['threads', 'ttBytes', 'options', 'names']) assert.deepEqual(plan[k], prior[k])
  assert.equal(plan.bin.stabile, prior.bin.andrea)
  assert.equal(plan.bin.stockfish, prior.bin.stockfish)
  assert.notEqual(plan.bin.scudo, plan.bin.stabile)
  assert.equal(plan.fastchess.exe, prior.fastchess.exe)
  assert.deepEqual(plan.instances.map(p => p.instance), [1, 2, 3, 4, 5, 6, 7, 8])
  assert.equal(book.length, 96)
  assert.deepEqual(book, JSON.parse(text(original('aperture.json'))))
  const records = text(original('aperture.pgn')).trimEnd().split(/\n\n(?=\[Event ")/)
  assert.equal(records.length, book.length)
  for (const [i, row] of book.entries()) assert.equal(row.n, i + 1)
  const flows = plan.instances.map(item => {
    try { return flow(book, records, seal, item) }
    catch (error) { throw new Error('Istanza ' + item.instance + ', controlli falliti', { cause: error }) }
  })
  const audits = flows.map(f => f.audit)
  assert.equal(new Set(audits.map(a => a.head)).size, 1)
  assert.equal(new Set(flows.flatMap(f => f.pids)).size, 24)
  for (const file of reports)
    assert.equal(new Set(flows.map(f => f.files[file].original)).size, 8, 'Flusso duplicato ' + file)
  const games = flows.flatMap(f => f.games)
  assert.equal(games.length, 384)
  const expected = new Set(versions.flatMap(v => book.flatMap(row =>
    [true, false].map(w => [v, row.n, w].join('/')))))
  for (const [i, g] of games.entries()) {
    assert.equal(g.id, i + 1)
    assert(expected.delete([g.version, g.opening, g.white].join('/')), 'Terna estranea o ripetuta')
  }
  assert.equal(expected.size, 0)
  const incidents = flows.flatMap(f => f.incident ? [f.incident] : [])
  assert.deepEqual(incidents.map(v => v.id), [242, 290])
  assert.deepEqual(games.filter(g => g.timeForfeit).map(g => g.id), incidents.map(v => v.id))
  const report = nodeReport(flows.flatMap(f => f.counters))
  report.nodesMarkdown = '## Diagnosi di una serie tecnicamente invalida\n\n' +
    'I conteggi includono le ricerche di Andrea nelle due partite perse per tempo.\n\n' + report.nodesMarkdown
  return { invalid: true, incidents, games, audits, ...report }
}
