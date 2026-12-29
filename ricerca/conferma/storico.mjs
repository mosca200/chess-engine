import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { DRAW, unpack } from '../../laboratorio/finali.mjs'
import { hash } from '../build-tools/provenienza.mjs'
import { Chess, plan as prior } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'

const runs = 'ricerca/runs/'
const path = file => new URL('../../' + file, import.meta.url)
const text = file => readFileSync(path(file), 'utf8')
const lines = file => gunzipSync(readFileSync(path(file))).toString().trimEnd().split('\n')

// Il laboratorio codifica le case partendo da a1. La FEN parte da a8.
// I codici da DRAW in poi rappresentano terminali senza una scacchiera.
function ending(piece, id) {
  const [w, p, b, black] = unpack(id)
  const board = Array(64).fill('.')
  board[w ^ 56] = 'K'
  board[p ^ 56] = piece
  board[b ^ 56] = 'k'
  const fen = board.join('').match(/.{8}/g).join('/').replace(/\.+/g, s => String(s.length))
  return fen + (black ? ' b' : ' w') + ' - - 0 1'
}

// I PGN qui usati partono tutti dalla posizione iniziale. Considera ogni
// prefisso, incluse le linee di P04-02 rimaste inutilizzate dopo l'arresto.
function prefixes(file, count) {
  const games = text(file).trim().split(/\n\n(?=\[Event )/)
  assert.equal(games.length, count)
  return games.flatMap(pgn => {
    const board = new Chess()
    const moves = pgn.split('\n\n')[1].trim().split(/\s+/).slice(0, -1)
    return moves.filter(s => !/^\d+\.$/.test(s)).map(s => board.move(s, { strict: true }).after)
  })
}

export function historical() {
  const orbits = new Set(), sources = []
  function add(file, positions, details = {}) {
    const before = orbits.size
    const distinct = new Set(positions.map(fen => keys(fen).orbit))
    for (const orbit of distinct) orbits.add(orbit)
    sources.push({ file, sha256: hash(path(file)), ...details, positions: positions.length,
      orbits: distinct.size, added: orbits.size - before })
  }

  // Stesse radici di P04-02, più le due posizioni di riscaldamento T03-03.
  const x = prior.exclusions
  const lab = runs + x.historical + '/storico.jsonl.gz'
  const manifest = runs + x.historical + '/manifest.json'
  const known = runs + prior.id + '/campione.json'
  assert.equal(hash(path(lab)), x.history)
  assert.equal(hash(path(manifest)), x.digest)
  const { cases, protocol } = JSON.parse(text(manifest))
  add(lab, lines(lab).map(s => JSON.parse(s).fen))
  add(manifest, [...cases.map(p => p.fen), ...protocol.warmup], { roots: cases.length, warmup: protocol.warmup.length })
  add(known, JSON.parse(text(known)).map(p => p.fen))
  for (const name of ['sviluppo', 'r01-rev1']) {
    const file = 'ricerca/banco/campioni/' + name + '.jsonl'
    add(file, text(file).trimEnd().split('\n').map(s => JSON.parse(s).fen))
  }
  assert.deepEqual(sources.map(s => s.positions), [1760, 962, 400, 320, 1])

  const r01 = runs + '20261224T104958708Z-R01/finale/derivati/partite.pgn'
  add(r01, prefixes(r01, 4), { games: 4 })
  for (const [id, openings, games, plies] of [['P02-06', 64, 128, 13890], ['P04-02', 320, 178, 19905]]) {
    const book = runs + id + '/aperture.pgn'
    add(book, prefixes(book, openings), { openings })
    // Solo eventi di mossa. Come nel verificatore, normalizza l'en passant.
    const file = runs + id + '/eventi.jsonl.gz'
    const moves = lines(file).filter(s => s.startsWith('{"event":"move"')).map(s => JSON.parse(s))
    assert.equal(moves.length, plies)
    assert.equal(new Set(moves.map(m => m.game)).size, games)
    add(file, moves.map(({ fen }) => fen.split(' ')[3] === '-' ? fen : new Chess(fen).fen()), { games })
  }

  // Due continuazioni per radice, comprese le interrotte e la ripetizione
  // del campione di pedoni. Nessun accesso a etichette o valutazioni.
  let trainingLines = 0
  for (const name of ['partite-Q', 'partite-R', 'partite-P', 'immediata-partite-P']) {
    const file = 'laboratorio/risultati/' + name + '.jsonl.gz'
    const rows = lines(file), ids = new Set()
    assert.equal(rows.length, 2000)
    for (const row of rows) {
      const { id, first, second } = JSON.parse(row)
      ids.add(id)
      for (const { line } of [first, second]) {
        assert(line.length > 0)
        trainingLines++
        for (const n of line) if (n < DRAW) ids.add(n)
      }
    }
    add(file, [...ids].map(id => ending(name.at(-1), id)), { roots: rows.length, lines: 2 * rows.length })
  }
  assert.equal(trainingLines, 16000)
  return { orbits, stats: { sources, orbits: orbits.size, trainingLines } }
}
