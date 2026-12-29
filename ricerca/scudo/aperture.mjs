import assert from 'node:assert/strict'
import { hash } from '../build-tools/provenienza.mjs'
import { Chess, shuffler } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { catalog } from '../conferma/aperture.mjs'
import { path, read, text } from '../esterno/base.mjs'
import { rotate } from '../esterno/aperture.mjs'
import { exclusions, prefixes } from '../esterno/eco.mjs'
import { historical } from '../esterno/storico.mjs'

export const seed = 52007
export const families = Object.freeze(['benonidefense', 'englishopening', 'grunfelddefense',
  'kingsindiandefense', 'nimzoindiandefense', 'queensgambit', 'ruylopez', 'siciliandefense'])
const blocks = 8, instances = 4

// Il calendario e le partite sono riprodotti dai PGN, senza leggere i tag ECO.
// Per le posizioni il tratto di libro si conta una volta, poi si includono
// entrambe le continuazioni fino alla posizione finale, qualunque sia l'esito.
function history(index) {
  const { orbits, stats } = historical()
  const excluded = exclusions()
  const manifest = path('SHA256SUMS')
  assert.equal(hash(manifest), '608bffd69f98a104cd8341e87096a86c4a01a5a4daa044c6e479a0b9ccc90ff1')
  const hashes = new Map(text(manifest).trimEnd().split('\n').map(s => s.split('  ').reverse()))
  for (const name of ['separazione.json', 'esclusioni.json', 'aperture.json', 'aperture.pgn', 'partite.pgn'])
    assert.equal(hash(path(name)), hashes.get(name), name)
  assert.deepEqual(stats, read('separazione.json').stats)
  assert.deepEqual(excluded, read('esclusioni.json'))
  const book = read('aperture.json')
  assert.equal(book.length, 96)

  function scan(name, games) {
    const file = 'ricerca/runs/P04-05/' + name, sha256 = hashes.get(name)
    const sequences = text(path(name)).trim().split(/\n\n(?=\[Event ")/)
    assert.equal(sequences.length, games ? 192 : 96)
    const before = orbits.size, distinct = new Set(), codes = new Set()
    let positions = 0, matches = 0, recognized = 0
    for (const [i, game] of sequences.entries()) {
      const row = book[games ? Math.floor(i / 2) : i], board = new Chess()
      board.loadPgn(game, { strict: true })
      const headers = board.getHeaders(), moves = board.history({ verbose: true })
      assert(!headers.SetUp && !headers.FEN)
      assert.equal(Number(headers.Round), row.n)
      assert.deepEqual(moves.slice(0, row.moves.length).map(m => m.lan), row.moves)
      if (games) {
        assert.equal(Number(headers.GameId), i + 1)
        assert.equal(Number(headers.PlyCount), moves.length)
        assert(moves.length > row.moves.length)
      } else {
        assert.equal(row.n, i + 1)
        assert.deepEqual(moves.map(m => m.san), row.san)
        assert.equal(board.fen(), row.fen)
        assert.equal(keys(row.fen).orbit, row.orbit)
      }
      for (const move of moves.slice(games ? row.moves.length : 0)) {
        distinct.add(keys(move.after).orbit)
        positions++
      }
      const found = prefixes(index, moves.slice(0, excluded.maxPlies).map(m => m.san))
      if (found.length) recognized++
      for (const hit of found) {
        matches++
        codes.add(hit.eco)
        excluded.first[hit.eco] ??= { file, sequence: i + 1, catalog: hit.file, line: hit.line, prefix: hit.pgn }
      }
    }
    for (const orbit of distinct) orbits.add(orbit)
    const counts = games ? { games: sequences.length } : { openings: sequences.length }
    stats.sources.push({ file, sha256, ...counts, positions, orbits: distinct.size, added: orbits.size - before })
    excluded.sources.push({ file, sha256, sequences: sequences.length, recognized, matches, codes: [...codes].sort() })
  }

  scan('aperture.pgn', false)
  scan('partite.pgn', true)
  stats.orbits = orbits.size
  excluded.codes = Object.keys(excluded.first).sort()
  excluded.first = Object.fromEntries(excluded.codes.map(code => [code, excluded.first[code]]))
  return { orbits, stats, excluded }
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

// Solo per la Benoni, la deroga consente una radice intermedia. Le 15
// candidate sono già disgiunte dallo storico e fra loro alla radice.
// L'ordine di visita preferisce le prime righe nella rotazione ECO in caso
// di parità sia di incroci sia di numero di codici diversi.
function benoni(pool, orbits) {
  assert.equal(pool.length, 15)
  const rows = rotate(pool, row => {
    assert.equal(row.file, 'a.tsv')
    const { orbit, path } = inspect(row.san)
    assert(!orbits.has(orbit) && !path.includes(orbit))
    return { line: row.line, eco: row.eco, orbit, path }
  }, pool.length)
  assert.equal(new Set(rows.map(r => r.orbit)).size, rows.length)
  const edges = rows.flatMap(root => rows.flatMap(other => other.path.flatMap((p, i) =>
    p === root.orbit ? [{ root: root.line, other: other.line, ply: i + 1 }] : [])))

  // Certificato del limite superiore senza deroga. Ogni coppia interna
  // a un gruppo ha almeno un conflitto, dunque se ne può prendere una sola.
  const groups = [[722], [735,736,737], [738,739], [740], [746,749,750,751], [747,748], [752,753]]
  const numeric = (a, b) => a - b
  assert.deepEqual(groups.flat().sort(numeric), rows.map(r => r.line).sort(numeric))
  for (const group of groups)
    for (const [i, root] of group.entries())
      for (const other of group.slice(i + 1))
        assert(edges.some(e => e.root === root && e.other === other))

  const tested = 2 ** rows.length, disjoint = Array(rows.length + 1).fill(0)
  const byOverlap = Array(edges.length + 1).fill(0)
  let best, witness = []
  for (let mask = tested - 1; mask >= 0; mask--) {
    const subset = rows.filter((_, i) => mask & (1 << (rows.length - 1 - i)))
    const lines = subset.map(r => r.line)
    const conflicts = edges.filter(e => lines.includes(e.root) && lines.includes(e.other))
    if (conflicts.length === 0) {
      disjoint[lines.length]++
      if (lines.length > witness.length) witness = lines
    }
    if (lines.length !== blocks) continue
    byOverlap[conflicts.length]++
    const codes = new Set(subset.map(r => r.eco)).size
    if (!best || conflicts.length < best.conflicts.length ||
        (conflicts.length === best.conflicts.length && codes > best.codes))
      best = { lines, codes, conflicts }
  }
  assert.equal(witness.length, groups.length)
  assert.equal(best.conflicts.length, 1)
  return { family: 'benonidefense', file: 'a.tsv', order: rows.map(r => r.line), edges, groups,
    tested, disjoint, maximum: witness.length, witness, required: blocks, byOverlap,
    minimum: best.conflicts.length, best }
}

export function schedule() {
  const index = catalog()
  const { orbits, stats, excluded } = history(index)
  const used = new Set(excluded.codes)
  const shuffle = shuffler(seed)
  const finals = new Set(), intermediate = new Set(), selected = new Map()
  const counts = []
  let proof
  for (const key of families) {
    const rows = [...index.values()].filter(p => p.family === key && p.san.length >= 8 && p.san.length <= 22)
    const pool = rows.filter(p => !used.has(p.eco))
    const tally = { family: key, rows: rows.length, available: pool.length,
      codes: [...new Set(pool.map(r => r.eco))].sort(), illegal: 0, terminal: 0,
      historical: 0, duplicate: 0, intermediate: 0 }
    const shuffled = shuffle(pool)
    const special = key === 'benonidefense'
    if (special) proof = benoni(shuffled, orbits)
    const chosen = rotate(shuffled, row => {
      if (special && !proof.best.lines.includes(row.line)) return
      let result
      try { result = inspect(row.san) }
      catch { tally.illegal++; return }
      if (!result) { tally.terminal++; return }
      const { orbit, path: before, ...other } = result
      if (orbits.has(orbit)) { tally.historical++; return }
      if (finals.has(orbit)) { tally.duplicate++; return }
      if (before.includes(orbit) || (!special && (intermediate.has(orbit) || before.some(p => finals.has(p))))) {
        tally.intermediate++
        return
      }
      finals.add(orbit)
      for (const p of before) intermediate.add(p)
      return { ...row, ...other, orbit }
    }, blocks)
    assert.equal(chosen.length, blocks, key + ' ' + JSON.stringify(tally))
    tally.selected = chosen.map(p => p.eco)
    tally.selectedLines = chosen.map(p => p.line)
    counts.push(tally)
    selected.set(key, chosen)
  }
  const book = [], rounds = Array(instances).fill(0)
  for (let block = 1; block <= blocks; block++) {
    const instance = (block - 1) % instances + 1
    let order
    do { order = shuffle(families) } while (order[0] === book.at(-1)?.family)
    for (const key of order)
      book.push({ n: book.length + 1, block, instance, round: ++rounds[instance - 1], ...selected.get(key)[block - 1] })
  }
  const overlap = [...finals].filter(k => orbits.has(k) || intermediate.has(k)).length
  const consecutive = book.filter((p, i) => p.family === book[i - 1]?.family).length
  const historicalOverlap = [...finals].filter(k => orbits.has(k)).length
  assert.equal(historicalOverlap, 0)
  assert.equal(overlap, 1)
  // Riconta tutte le occorrenze, anche quando più sequenze attraversano
  // la stessa posizione. È ammesso solo l'incrocio della Benoni verificato sopra.
  const collisions = []
  for (const row of book) {
    for (const [i, point] of inspect(row.san).path.entries()) {
      if (!finals.has(point)) continue
      const root = book.find(p => p.orbit === point)
      assert.equal(root.family, proof.family)
      assert.equal(row.family, proof.family)
      collisions.push({ root: root.line, other: row.line, ply: i + 1 })
    }
  }
  assert.deepEqual(collisions, proof.best.conflicts)
  assert.equal(consecutive, 0)
  assert.equal(finals.size, 64)
  assert.deepEqual(rounds, [16, 16, 16, 16])
  return { book, excluded, proof, separation: { stats, catalog: index.size, codes: new Set(book.map(p => p.eco)).size,
    counts, unique: finals.size, historicalOverlap, overlap, collisions, consecutive } }
}

// L'evento conserva l'identificativo globale anche nei quattro libri locali.
export function pgn(book) {
  const local = book.length === 16
  assert(local || book.length === 64)
  return book.map((row, i) => {
    if (local) assert.equal(row.instance, book[0].instance)
    assert.equal(local ? row.round : row.n, i + 1)
    const tags = ['[Event "P02-07 ' + row.n + '"]', '[Site "Locale"]', '[Date "????.??.??"]',
      '[Round "' + (i + 1) + '"]', '[White "?"]', '[Black "?"]', '[Result "*"]',
      '[ECO "' + row.eco + '"]', '[Family "' + row.family + '"]']
    const game = tags.join('\n') + '\n\n' + row.pgn + ' *'
    const board = new Chess()
    board.loadPgn(game, { strict: true })
    assert.equal(board.fen(), row.fen)
    assert.deepEqual(board.history({ verbose: true }).map(m => m.lan), row.moves)
    return game
  }).join('\n\n') + '\n'
}
