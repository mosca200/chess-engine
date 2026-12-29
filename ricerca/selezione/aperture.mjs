import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, hashes, root } from '../build-tools/provenienza.mjs'
import { Chess, environment, json, records, shuffler, plan as prior } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { blocked, family } from './famiglie.mjs'
import { binaries, commit, dir, now, path, plan, read, save } from './base.mjs'

const text = file => readFileSync(file, 'utf8')
function historical() {
  const x = prior.exclusions
  const lab = join(root, 'runs', x.historical, 'storico.jsonl.gz')
  const replica = join(root, 'runs', x.historical, 'manifest.json')
  const known = join(root, 'runs', prior.id, 'campione.json')
  const pilot = join(root, 'runs/P02-06/aperture.pgn')
  assert.equal(hash(lab), x.history)
  assert.equal(hash(replica), x.digest)
  assert.equal(hash(known), '0c53b3fcda07f755ad8c8839dd19a56f1c1ff25e389c1d05bcd65692a91a8d42')
  assert.equal(hash(pilot), '3203be1e38f2d40e252b612a13f026cb6c5b86d1f986fc0ebc09ea2e7b14ca6d')
  const past = [records(lab), JSON.parse(text(replica)).cases, JSON.parse(text(known))]
  assert.deepEqual(past.map(rows => rows.length), [1760, 960, 400])
  const orbits = new Set(past.flat().map(p => keys(p.fen).orbit))
  for (const name of ['sviluppo', 'r01-rev1']) {
    const lines = text(join(root, 'banco/campioni/' + name + '.jsonl')).trimEnd().split('\n')
    for (const line of lines) orbits.add(keys(JSON.parse(line).fen).orbit)
  }
  const lines = text(pilot).trim().split(/\n\n(?=\[Event )/)
  assert.equal(lines.length, 64)
  for (const pgn of lines) {
    const board = new Chess()
    board.loadPgn(pgn, { strict: true })
    orbits.add(keys(board.fen()).orbit)
  }
  return orbits
}

function source() {
  const candidates = []
  for (const file of plan.source.files) {
    const lines = text(path('fonte/' + file)).trimEnd().split(/\r?\n/)
    assert.equal(lines.shift(), 'eco\tname\tpgn')
    for (const [i, line] of lines.entries()) {
      const fields = line.split('\t')
      assert.equal(fields.length, 3)
      const [eco, name, pgn] = fields
      const san = pgn.split(/\s+/).filter(s => !/^\d+\.$/.test(s))
      candidates.push({ file, line: i + 2, eco, name, family: family(name), pgn, san })
    }
  }
  return shuffler(plan.seed)(candidates)
}

// La priorità cresce con il ritardo sul numero proporzionale di linee.
// La Map preserva l'ordine della prima occorrenza per gli spareggi.
export function interleave(rows) {
  const groups = new Map(), result = []
  for (const p of rows) {
    if (!groups.has(p.family)) groups.set(p.family, { items: [], used: 0 })
    groups.get(p.family).items.push(p)
  }
  while (result.length < rows.length) {
    let choice, best = -Infinity
    for (const [id, g] of groups) {
      if (groups.size > 1 && id === result.at(-1)?.family) continue
      const score = (result.length + 1) * g.items.length - rows.length * g.used
      if (score > best) { best = score; choice = id }
    }
    const group = groups.get(choice)
    result.push(group.items[group.used++])
    if (group.used === group.items.length) groups.delete(choice)
  }
  return result
}

export function selection() {
  const previous = historical(), seen = new Set(), counts = new Map(), accepted = []
  const rows = source()
  const stats = { source: rows.length, historicalOrbits: previous.size, blocked: [...blocked].sort(),
    short: 0, reserved: 0, quota: 0, illegal: 0, terminal: 0, historical: 0, collision: 0, fallback: 0 }
  for (const fallback of [false, true]) {
    for (const candidate of rows) {
      if (accepted.length === plan.rounds) break
      const { san, ...p } = candidate
      if ((san.length < 5 || san.length > 26) !== fallback) continue
      if (san.length < 4) { stats.short++; continue }
      if (blocked.has(p.family)) { stats.reserved++; continue }
      const n = counts.get(p.family) ?? 0
      if (n >= plan.cap) { stats.quota++; continue }
      const board = new Chess()
      let moves
      try {
        moves = san.map(move => board.move(move, { strict: true }).lan)
      } catch {
        stats.illegal++
        continue
      }
      if (board.isGameOver()) { stats.terminal++; continue }
      const fen = board.fen(), { orbit } = keys(fen)
      if (previous.has(orbit)) { stats.historical++; continue }
      if (seen.has(orbit)) { stats.collision++; continue }
      counts.set(p.family, n + 1)
      seen.add(orbit)
      if (fallback) stats.fallback++
      accepted.push({ ...p, moves, fen, orbit })
    }
    if (accepted.length === plan.rounds) break
  }
  assert.equal(accepted.length, plan.rounds, 'Aperture indipendenti insufficienti')
  const book = interleave(accepted)
  stats.consecutive = book.filter((p, i) => p.family === book[i - 1]?.family).length
  stats.sizes = Object.fromEntries([...counts].sort(([a], [b]) => a < b ? -1 : 1))
  assert.equal(seen.size, plan.rounds)
  assert(Math.max(...counts.values()) <= plan.cap)
  return { book, stats }
}

function game(row, i) {
  const lines = ['[Event "P04-02 ' + (i + 1) + '"]', '[Site "Locale"]', '[Date "????.??.??"]',
    '[Round "' + (i + 1) + '"]', '[White "?"]', '[Black "?"]', '[Result "*"]',
    '[ECO "' + row.eco + '"]', '[Family "' + row.family + '"]', '', row.pgn + ' *']
  const pgn = lines.join('\n')
  const board = new Chess()
  board.loadPgn(pgn, { strict: true })
  assert.equal(board.fen(), row.fen)
  assert.deepEqual(board.history({ verbose: true }).map(m => m.lan), row.moves)
  return pgn
}

export const sealed = ['piano.json', 'aperture.pgn', 'aperture.json', ...Object.keys(plan.source.sha256).map(n => 'fonte/' + n)]
export function openings(freeze = false) {
  const data = selection()
  const pgn = data.book.map(game).join('\n\n') + '\n'
  if (freeze) {
    assert.equal(commit(), plan.merge)
    const engines = binaries()
    save('aperture.json', data)
    writeFileSync(path('aperture.pgn'), pgn, { flag: 'wx' })
    save('congelamento.json', { ...engines, time: now(), head: commit(), environment: environment(),
      files: hashes(dir, sealed) })
  }
  assert.equal(text(path('aperture.json')), json(data))
  assert.equal(text(path('aperture.pgn')), pgn)
  const seal = read('congelamento.json')
  assert.deepEqual(seal.files, hashes(dir, sealed))
  assert.deepEqual(seal.bin, plan.bin)
  assert.equal(seal.fastchess, plan.fastchess.exe)
  assert.equal(seal.archive, plan.fastchess.zip)
  return data.book
}

if (import.meta.main) {
  assert(process.argv.length === 3 && ['congela', 'verifica'].includes(process.argv[2]))
  const book = openings(process.argv[2] === 'congela')
  console.log('Linee', book.length, 'famiglie', new Set(book.map(p => p.family)).size)
  console.log(read('aperture.json').stats)
  console.log(read('congelamento.json'))
}
