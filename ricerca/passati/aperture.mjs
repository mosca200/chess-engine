import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readDocument } from '../banco/piano.mjs'
import { positionKey } from '../banco/ripetizioni.mjs'
import { hash, root } from '../build-tools/provenienza.mjs'
import { Chess, records, dir as previousDir, plan as previousPlan } from '../qualita/base.mjs'

const dir = join(root, 'runs/P02-06')
const pgn = join(dir, 'aperture.pgn')

// Anche i tentativi poi sostituiti appartengono allo storico. La posizione
// all'inizio della ricerca del ply 13 e la sua bestmove danno 14 semimosse.
function historical(plan) {
  const positions = new Set()
  function include(moves, start) {
    const board = new Chess(start)
    for (const move of moves.slice(0, 14)) {
      board.move(move)
      positions.add(positionKey(board.fen()))
    }
  }

  assert.equal(plan.sample, previousPlan.id)
  const book = previousPlan.book.flatMap(f => f.variants.map(s => f.base + ' ' + s))
  assert.equal(book.length, 250)
  for (const line of book) include(line.split(' '))
  const path = join(previousDir, 'preparazione.jsonl.gz')
  assert.equal(hash(path), '80a6fd877dfa9997797b1f172cca9409543e931b13a4be03e6fc090b4458ca2f')
  const prefixes = records(path).filter(r => r.key.ply === 13)
  assert.equal(prefixes.length, 204)
  assert.equal(new Set(prefixes.map(r => r.key.id)).size, 204)
  for (const { req, summary } of prefixes) {
    assert(req.position.startsWith('position startpos moves '))
    const moves = req.position.split(' moves ')[1].split(' ')
    assert.equal(moves.length, 13)
    include([...moves, summary.bestmove])
  }
  const sample = join(previousDir, 'campione.json')
  assert.equal(hash(sample), plan.sampleSha256)
  for (const item of readDocument(sample)) {
    positions.add(positionKey(item.fen))
    if (item.start) include(item.moves, item.start)
  }
  return positions
}

export function openings() {
  const path = join(dir, 'piano.json')
  assert.equal(hash(path), '61b4d01179a686f0654c7b264571d042ad71153bc183bd5730885c0540e71c74')
  const plan = readDocument(path)
  assert.equal(hash(pgn), plan.openingsSha256)
  const prior = historical(plan)
  const games = readFileSync(pgn, 'utf8').trimEnd().split(/\n\n(?=\[Event ")/)
  assert.equal(games.length, 64)
  const finals = new Set(), lines = new Set()
  const result = games.map((game, i) => {
    const board = new Chess()
    board.loadPgn(game, { strict: true })
    const tags = board.getHeaders()
    assert.equal(tags.Event, 'P02-06 ' + String(i + 1).padStart(2, '0'))
    assert.equal(tags.Round, String(i + 1))
    assert.equal(tags.Result, '*')
    assert.match(tags.Family, /^[A-Za-z_-]+$/)
    assert(!tags.FEN && !tags.SetUp && !board.isGameOver())
    const moves = board.history({ verbose: true }).map(m => m.lan)
    assert(moves.length >= 8 && moves.length <= 14)
    const fen = board.fen(), key = positionKey(fen)
    assert(!prior.has(key), 'Prefisso noto ' + tags.Event)
    assert(!lines.has(moves.join(' ')) && !finals.has(key), 'Linea o trasposizione ripetuta ' + tags.Event)
    lines.add(moves.join(' '))
    finals.add(key)
    return { family: tags.Family, moves, fen }
  })
  const groups = Object.values(Object.groupBy(result, r => r.family))
  assert(groups.length === 16 && groups.every(g => g.length === 4))
  return result
}

if (import.meta.main) {
  console.log('Aperture', openings().length, 'famiglie 16, posizioni distinte, SHA-256', hash(pgn))
}
