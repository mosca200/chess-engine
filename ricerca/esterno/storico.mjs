import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { hash } from '../build-tools/provenienza.mjs'
import { Chess } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { path, read, text } from '../conferma/replica/base.mjs'
import { historical as previous } from '../conferma/replica/storico.mjs'

export function historical() {
  const { orbits, stats } = previous()
  const manifest = path('SHA256SUMS')
  assert.equal(hash(manifest), '8d15246e3e43d90463d3280db0896a993a1f13cde001df6443132208e435c4a5')
  const hashes = new Map(text(manifest).trimEnd().split('\n').map(s => s.split('  ').reverse()))
  for (const name of ['separazione.json', 'aperture.json', 'aperture.pgn', 'eventi.jsonl.gz'])
    assert.equal(hash(path(name)), hashes.get(name), name)
  assert.deepEqual(stats, read('separazione.json').stats)

  function add(name, positions, details) {
    const before = orbits.size
    const distinct = new Set(positions.map(fen => keys(fen).orbit))
    for (const orbit of distinct) orbits.add(orbit)
    stats.sources.push({ file: 'ricerca/runs/P04-04/' + name, sha256: hashes.get(name), ...details,
      positions: positions.length, orbits: distinct.size, added: orbits.size - before })
  }

  // Una copia di ogni sequenza di libro, dal primo tratto alla radice.
  const book = read('aperture.json')
  const pgn = text(path('aperture.pgn')).trim().split(/\n\n(?=\[Event )/)
  assert.equal(book.length, 288)
  assert.equal(pgn.length, book.length)
  const prefixes = pgn.flatMap((game, i) => {
    const row = book[i], board = new Chess()
    board.loadPgn(game, { strict: true })
    const moves = board.history({ verbose: true })
    assert.equal(row.n, i + 1)
    assert.deepEqual(moves.map(m => m.san), [...row.prefix.san, ...row.added])
    assert.deepEqual(moves.map(m => m.lan), row.moves)
    assert.equal(board.fen(), row.fen)
    assert.equal(keys(row.fen).orbit, row.orbit)
    return moves.map(m => m.after)
  })
  assert.equal(prefixes.length, 3342)
  add('aperture.pgn', prefixes, { openings: book.length })

  // Entrambe le partite della coppia, fino alla posizione finale inclusa.
  // Nessuna condizione su valutazione o risultato.
  const positions = []
  const lines = gunzipSync(readFileSync(path('eventi.jsonl.gz'))).toString().trimEnd().split('\n')
  let cursor = 0
  const next = () => JSON.parse(lines[cursor++])
  const start = next()
  assert.equal(start.event, 'tournament_started')
  assert.equal(start.total_games, 2 * book.length)
  for (let game = 1; game <= start.total_games; game++) {
    const first = next(), round = Math.ceil(game / 2)
    assert.equal(first.event, 'game_started')
    assert.equal(first.game, game)
    assert.equal(first.round, round)
    assert.deepEqual(first.opening, book[round - 1].moves)
    let ply = first.opening.length
    let row = next()
    while (row.event === 'move') {
      assert.equal(row.game, game)
      assert.equal(row.ply, ++ply)
      assert(row.legal)
      const fen = row.fen
      positions.push(fen.split(' ')[3] === '-' ? fen : new Chess(fen).fen())
      row = next()
    }
    assert.equal(row.event, 'game_finished')
    assert.equal(row.game, game)
    assert.equal(row.plies, ply)
    assert(ply > first.opening.length)
  }
  assert.equal(next().event, 'tournament_finished')
  assert.equal(cursor, lines.length)
  assert.equal(positions.length, 64707)
  add('eventi.jsonl.gz', positions, { games: start.total_games })
  stats.orbits = orbits.size
  return { orbits, stats }
}
