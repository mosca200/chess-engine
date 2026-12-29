import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { hashes, root } from '../build-tools/provenienza.mjs'
import { Chess, json, shuffler } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { catalog } from '../conferma/aperture.mjs'
import { read as priorRead } from '../conferma/replica/base.mjs'
import { exclusions } from './eco.mjs'
import { historical } from './storico.mjs'
import { binaries, checkEnvironment, commit, dir, now, path, plan, read, save, text } from './base.mjs'

// Gli indici del catalogo, il generatore e le simmetrie sono quelli del banco.
// Si consuma un turno per codice solo dopo una linea ammessa o a coda esaurita.
export function rotate(pool, accept, limit) {
  const groups = new Map(), chosen = []
  for (const row of pool) {
    if (!groups.has(row.eco)) groups.set(row.eco, [])
    groups.get(row.eco).push(row)
  }
  while (groups.size) {
    for (const [code, group] of groups) {
      while (group.length) {
        const line = accept(group.shift())
        if (!line) continue
        chosen.push(line)
        if (chosen.length === limit) return chosen
        break
      }
      if (!group.length) groups.delete(code)
    }
  }
  return chosen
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
  const excluded = exclusions()
  const used = new Set(excluded.codes)
  const shuffle = shuffler(plan.seed)
  const finals = new Set(), intermediate = new Set(), selected = new Map()
  const counts = []
  for (const key of plan.families) {
    const rows = [...index.values()].filter(p => p.family === key && p.san.length >= 8 && p.san.length <= 22)
    const pool = rows.filter(p => !used.has(p.eco))
    const tally = { family: key, rows: rows.length, available: pool.length,
      codes: [...new Set(pool.map(r => r.eco))].sort(), illegal: 0, terminal: 0,
      historical: 0, duplicate: 0, intermediate: 0 }
    const chosen = rotate(shuffle(pool), row => {
      let result
      try { result = inspect(row.san) }
      catch { tally.illegal++; return }
      if (!result) { tally.terminal++; return }
      const { orbit, path: before, ...other } = result
      if (orbits.has(orbit)) { tally.historical++; return }
      if (finals.has(orbit)) { tally.duplicate++; return }
      if (intermediate.has(orbit) || before.includes(orbit) || before.some(p => finals.has(p))) {
        tally.intermediate++
        return
      }
      finals.add(orbit)
      for (const p of before) intermediate.add(p)
      return { ...row, ...other, orbit }
    }, plan.blocks)
    assert.equal(chosen.length, plan.blocks, key + ' ' + JSON.stringify(tally))
    tally.selected = chosen.map(p => p.eco)
    counts.push(tally)
    selected.set(key, chosen)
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
  return { book, excluded, separation: { stats, catalog: index.size, codes: new Set(book.map(p => p.eco)).size,
    counts, unique: finals.size, overlap, consecutive: book.filter((p, i) => p.family === book[i - 1]?.family).length } }
}

function game(row) {
  const tags = ['[Event "P04-05 ' + row.n + '"]', '[Site "Locale"]', '[Date "????.??.??"]',
    '[Round "' + row.n + '"]', '[White "?"]', '[Black "?"]', '[Result "*"]',
    '[ECO "' + row.eco + '"]', '[Family "' + row.family + '"]']
  const pgn = tags.join('\n') + '\n\n' + row.pgn + ' *'
  const board = new Chess()
  board.loadPgn(pgn, { strict: true })
  assert.equal(board.fen(), row.fen)
  assert.deepEqual(board.history({ verbose: true }).map(m => m.lan), row.moves)
  return pgn
}

export const sealed = ['piano.json', 'aperture.json', 'aperture.pgn', 'esclusioni.json',
  'separazione.json', 'comandi.md', 'identita.log']
const scripts = [
  ...Object.keys(priorRead('congelamento.json').scripts),
  'esterno/carico.ps1',
  ...['base', 'aperture', 'aperture.test', 'eco', 'eco.test', 'storico', 'gioca', 'carico',
    'statistiche', 'statistiche.test'].map(name => 'esterno/' + name + '.mjs')
]

export function openings(freeze = false) {
  const { book, excluded, separation } = schedule()
  assert.equal(separation.consecutive, 0)
  const pgn = book.map(game).join('\n\n') + '\n'
  if (freeze) {
    assert.equal(commit(), plan.mandate)
    const environment = checkEnvironment(), live = binaries()
    save('aperture.json', book)
    save('esclusioni.json', excluded)
    save('separazione.json', separation)
    writeFileSync(path('aperture.pgn'), pgn, { flag: 'wx' })
    save('congelamento.json', { ...live, time: now(), head: commit(), environment,
      files: hashes(dir, [...sealed]), scripts: hashes(root, scripts) })
  }
  const seal = read('congelamento.json')
  assert.equal(seal.head, plan.mandate)
  assert.deepEqual(seal.environment, plan.environment)
  assert.deepEqual(seal.bin, plan.bin)
  assert.equal(seal.fastchess, plan.fastchess.exe)
  assert.equal(text(path('esclusioni.json')), json(excluded))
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
  console.log('Codici esclusi', read('esclusioni.json').codes.length, 'selezionati', s.codes)
  console.log('Codici per famiglia', s.counts.map(c => [c.family, ...c.selected]))
  console.log('Impronte', read('congelamento.json').files)
}
