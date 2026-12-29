import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { hashes, root } from '../build-tools/provenienza.mjs'
import { Chess, json, shuffler } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { blocked, family } from '../selezione/famiglie.mjs'
import { path as previous } from '../selezione/base.mjs'
import { continuations } from './linee.mjs'
import { historical } from './storico.mjs'
import { binaries, checkEnvironment, commit, dir, now, path, plan, read, save, text } from './base.mjs'

const token = san => san.join(' ')
const notation = san => san.map((m, i) => (i % 2 ? '' : (i / 2 + 1) + '. ') + m).join(' ')

// Il confronto avviene sulla sequenza SAN completa, indipendentemente
// dall'ordine dei file e dalla lunghezza del prefisso usato per generare.
export function catalog() {
  const index = new Map()
  for (const file of plan.source.files) {
    const lines = text(previous('fonte/' + file)).trimEnd().split(/\r?\n/)
    assert.equal(lines.shift(), 'eco\tname\tpgn')
    for (const [i, line] of lines.entries()) {
      const [eco, name, pgn] = line.split('\t')
      const san = pgn.split(/\s+/).filter(s => !/^\d+\.$/.test(s))
      assert(!index.has(token(san)))
      index.set(token(san), { file, line: i + 2, eco, name, pgn, san, family: family(name) })
    }
  }
  assert.equal(index.size, 3865)
  return index
}

export function longest(index, san) {
  for (let i = san.length; i; i--) {
    const row = index.get(token(san.slice(0, i)))
    if (row) return row
  }
}

// Ogni ramo offre una linea per giro fino all'esaurimento. L'ordine di
// ingresso è già mescolato. Le prime mosse del ramo includono le eventuali
// estensioni di catalogo rispetto al prefisso più breve della famiglia.
function* alternate(pool) {
  const groups = new Map()
  for (const row of pool) {
    if (!groups.has(row.branch)) groups.set(row.branch, [])
    groups.get(row.branch).push(row)
  }
  for (let i = 0; groups.size; i++) {
    for (const [name, group] of groups) {
      yield group[i]
      if (i + 1 === group.length) groups.delete(name)
    }
  }
}

function inspect(san) {
  const board = new Chess(), moves = [], positions = []
  for (const m of san) {
    const move = board.move(m, { strict: true })
    assert.equal(move.san, m)
    moves.push(move.lan)
    positions.push(keys(board.fen()).orbit)
  }
  if (board.isGameOver()) return null
  return { moves, fen: board.fen(), orbit: positions.pop(), path: positions }
}

export function schedule() {
  const index = catalog()
  const prior = JSON.parse(text(previous('aperture.json'))).book
  assert.equal(prior.length, 320)
  const reserved = new Set([...blocked, ...prior.map(r => r.family)])
  const { orbits, stats } = historical()
  assert(prior.every(p => orbits.has(p.orbit)))
  const shuffle = shuffler(plan.seed)
  const finals = new Set(), intermediate = new Set(), selected = new Map()
  const counts = []
  for (const key of plan.families) {
    assert(!reserved.has(key), key)
    const prefixes = [...index.values()].filter(p => p.family === key)
    const depth = Math.min(...prefixes.map(p => p.san.length))
    const pool = []
    const tally = { family: key, generated: 0, longer: 0, illegal: 0, terminal: 0,
      historical: 0, duplicate: 0, intermediate: 0 }
    for (const prefix of prefixes) {
      for (const added of continuations(prefix)) {
        tally.generated++
        const san = [...prefix.san, ...added]
        assert(san.length >= 10 && san.length <= 14)
        if (longest(index, san) !== prefix) { tally.longer++; continue }
        pool.push({ family: key, prefix, added, branch: token(san.slice(depth, depth + 2)), pgn: notation(san) })
      }
    }
    const chosen = []
    for (const row of alternate(shuffle(pool))) {
      let result
      try { result = inspect([...row.prefix.san, ...row.added]) }
      catch { tally.illegal++; continue }
      if (!result) { tally.terminal++; continue }
      const { orbit, path: before, ...other } = result
      if (orbits.has(orbit)) { tally.historical++; continue }
      if (finals.has(orbit)) { tally.duplicate++; continue }
      if (intermediate.has(orbit) || before.includes(orbit) || before.some(p => finals.has(p))) {
        tally.intermediate++
        continue
      }
      finals.add(orbit)
      for (const p of before) intermediate.add(p)
      chosen.push({ ...row, ...other, orbit })
      if (chosen.length === plan.blocks) break
    }
    assert.equal(chosen.length, plan.blocks, key + ' ' + JSON.stringify(tally))
    tally.branches = new Set(chosen.map(r => r.branch)).size
    assert(tally.branches > 1, key)
    tally.prefixes = prefixes.map(p => ({ file: p.file, line: p.line, name: p.name,
      selected: chosen.filter(r => r.prefix === p).length }))
    counts.push(tally)
    selected.set(key, shuffle(chosen))
  }
  const book = []
  for (let block = 1; block <= plan.blocks; block++) {
    let order
    do { order = shuffle(plan.families) } while (order[0] === book.at(-1)?.family)
    for (const key of order)
      book.push({ n: book.length + 1, block, ...selected.get(key)[block - 1] })
  }
  const overlap = [...finals].filter(k => orbits.has(k) || intermediate.has(k)).length
  assert.equal(overlap, 0)
  assert.equal(finals.size, plan.rounds)
  assert.equal(book.length, plan.rounds)
  return { book, separation: { stats, catalog: index.size, reserved: [...reserved].sort(),
    counts, unique: finals.size, overlap, consecutive: book.filter((p, i) => p.family === book[i - 1]?.family).length } }
}

function game(row) {
  const tags = ['[Event "P04-03 ' + row.n + '"]', '[Site "Locale"]', '[Date "????.??.??"]',
    '[Round "' + row.n + '"]', '[White "?"]', '[Black "?"]', '[Result "*"]',
    '[ECO "' + row.prefix.eco + '"]', '[Family "' + row.family + '"]',
    '[Prefix "' + row.prefix.pgn + '"]', '[Added "' + token(row.added) + '"]']
  const pgn = tags.join('\n') + '\n\n' + row.pgn + ' *'
  const board = new Chess()
  board.loadPgn(pgn, { strict: true })
  assert.equal(board.fen(), row.fen)
  assert.deepEqual(board.history({ verbose: true }).map(m => m.lan), row.moves)
  return pgn
}

export const sealed = ['piano.json', 'aperture.json', 'aperture.pgn', 'separazione.json', 'comandi.md']
const scripts = ['conferma/base.mjs', 'conferma/aperture.mjs', 'conferma/linee.mjs', 'conferma/storico.mjs',
  'conferma/gioca.mjs', 'conferma/statistiche.mjs', 'conferma/statistiche.test.mjs', 'conferma/aperture.test.mjs',
  'selezione/gioca.mjs', 'selezione/partite.mjs', 'selezione/famiglie.mjs', 'passati/partite.mjs',
  'passati/statistiche.mjs', 'replica/simmetrie.mjs', 'qualita/base.mjs', 'banco/piano.mjs']

export function openings(freeze = false) {
  const { book, separation } = schedule()
  assert.equal(separation.consecutive, 0)
  const pgn = book.map(game).join('\n\n') + '\n'
  if (freeze) {
    assert.equal(commit(), plan.merge)
    const environment = checkEnvironment(), live = binaries()
    save('aperture.json', book)
    save('separazione.json', separation)
    writeFileSync(path('aperture.pgn'), pgn, { flag: 'wx' })
    save('congelamento.json', { ...live, time: now(), head: commit(), environment,
      files: hashes(dir, [...sealed]), scripts: hashes(root, scripts) })
  }
  const seal = read('congelamento.json')
  assert.equal(seal.head, plan.merge)
  assert.deepEqual(seal.environment, plan.environment)
  assert.deepEqual(seal.bin, plan.bin)
  assert.equal(seal.fastchess, plan.fastchess.exe)
  assert.equal(seal.archive, plan.fastchess.zip)
  assert.deepEqual(hashes(dir, [...sealed]), seal.files)
  assert.deepEqual(hashes(root, scripts), seal.scripts)
  assert.equal(text(path('aperture.pgn')), pgn)
  assert.equal(text(path('aperture.json')), json(book))
  assert.equal(text(path('separazione.json')), json(separation))
  return book
}

if (import.meta.main) {
  const mode = process.argv[2]
  assert(process.argv.length === 3 && ['congela', 'verifica'].includes(mode))
  const book = openings(mode === 'congela')
  const s = read('separazione.json')
  console.log(mode, book.length, 'linee, blocchi', plan.blocks, 'famiglie', s.counts.length)
  console.log('Orbite storiche', s.stats.orbits, 'continuazioni di addestramento', s.stats.trainingLines)
  console.log('Radici distinte', s.unique, 'collisioni', s.overlap, 'consecutive', s.consecutive)
  console.log('Prefissi e diramazioni', s.counts.map(c => [c.family, c.prefixes.map(p => p.selected), c.branches]))
  console.log(read('congelamento.json'))
}
