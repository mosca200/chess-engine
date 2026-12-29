import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { hashes, root } from '../../build-tools/provenienza.mjs'
import { Chess, json, shuffler } from '../../qualita/base.mjs'
import { keys } from '../../replica/simmetrie.mjs'
import { catalog, longest } from '../aperture.mjs'
import { read as priorRead } from '../base.mjs'
import { path as selection } from '../../selezione/base.mjs'
import { continuations } from './linee.mjs'
import { historical } from './storico.mjs'
import { binaries, checkEnvironment, commit, dir, now, path, plan, read, save, text } from './base.mjs'

const token = san => san.join(' ')
const notation = san => san.map((m, i) => (i % 2 ? '' : (i / 2 + 1) + '. ') + m).join(' ')

// catalog e longest restano quelli della conferma. Per mantenere verificabile
// il modulo congelato, qui si adattano le parti private del calendario.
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
  const { orbits, stats } = historical()
  const reserved = new Set(priorRead('separazione.json').reserved)
  const prior = priorRead('aperture.json')
  const earlier = JSON.parse(text(selection('aperture.json'))).book
  assert.equal(earlier.length, 320)
  assert(earlier.every(p => reserved.has(p.family) && orbits.has(p.orbit)))
  assert.equal(reserved.size, 90)
  for (const p of prior) reserved.add(p.family)
  assert.equal(reserved.size, 102)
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
        assert([10, 12, 14].includes(san.length))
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
    tally.stems = new Set(chosen.map(r => token(r.moves.slice(0, -2)))).size
    assert(tally.branches > 1 && tally.stems > 1, key)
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
  const tags = ['[Event "P04-04 ' + row.n + '"]', '[Site "Locale"]', '[Date "????.??.??"]',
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
const scripts = [
  ...Object.keys(priorRead('congelamento.json').scripts),
  'conferma/rapporto.mjs', 'conferma/tabelle.mjs',
  ...['base', 'aperture', 'linee', 'storico', 'gioca', 'statistiche', 'statistiche.test', 'aperture.test']
    .map(name => 'conferma/replica/' + name + '.mjs')
]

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
  console.log('Prefissi e diramazioni', s.counts.map(c => [c.family, c.prefixes.map(p => p.selected), c.branches, c.stems]))
  console.log(read('congelamento.json'))
}
