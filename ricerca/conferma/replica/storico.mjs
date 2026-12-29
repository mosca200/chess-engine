import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { hash } from '../../build-tools/provenienza.mjs'
import { Chess } from '../../qualita/base.mjs'
import { keys } from '../../replica/simmetrie.mjs'
import { path, read, text } from '../base.mjs'
import { historical as previous } from '../storico.mjs'

export function historical() {
  const { orbits, stats } = previous()
  const manifest = path('SHA256SUMS')
  assert.equal(hash(manifest), '4a3e0ba5566b642f1d72694eef0dcf651b1fcf12007cfc5029acea92a4e42b00')
  const hashes = new Map(text(manifest).trimEnd().split('\n').map(s => s.split('  ').reverse()))
  for (const file of ['separazione.json', 'aperture.json', 'aperture.pgn', 'eventi.jsonl.gz'])
    assert.equal(hash(path(file)), hashes.get(file), file)
  assert.deepEqual(stats, read('separazione.json').stats)

  function add(name, positions, details) {
    const before = orbits.size
    const distinct = new Set(positions.map(fen => keys(fen).orbit))
    for (const orbit of distinct) orbits.add(orbit)
    stats.sources.push({ file: 'ricerca/runs/P04-03/' + name, sha256: hashes.get(name), ...details,
      positions: positions.length, orbits: distinct.size, added: orbits.size - before })
  }

  // Il PGN contiene anche i prefissi di catalogo. Registra la posizione
  // dopo ogni semimossa del libro una sola volta per coppia, radice inclusa.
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
    return moves.map(m => m.after)
  })
  assert.equal(prefixes.length, 3244)
  add('aperture.pgn', prefixes, { openings: book.length })
  assert(book.every(row => orbits.has(row.orbit)))

  // Le mosse fuori libro comprendono anche l'ultima di ciascuna partita.
  // Controlla la continuità con il libro e il numero di semimosse dichiarato.
  // Solo le posizioni concorrono alle esclusioni, senza punteggi o esiti.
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
  assert.equal(positions.length, 63081)
  add('eventi.jsonl.gz', positions, { games: start.total_games })
  stats.orbits = orbits.size
  return { orbits, stats }
}
