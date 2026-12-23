import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { createZstdDecompress, gunzipSync } from 'node:zlib'
import { shuffled } from '../../laboratorio/alberi.mjs'
import { hash, root, warmup } from '../misure/piano.mjs'
import { indexPositions, keys } from './simmetrie.mjs'

const require = createRequire(new URL('../../laboratorio/tattica/package.json', import.meta.url))
const { Chess } = require('chess.js')
const version = require('chess.js/package.json').version
assert.equal(version, '1.4.0')
const source = JSON.parse(readFileSync(join(root, 'replica/dati/fonte.json')))
const development = '20261223T224025893Z-T03-02-d4'
const logs = [
  'tattica-matto', 'tattica-vantaggio', 'tattica-replica', 'tattica-matto3',
  'estesa-breve', 'estesa-lunga', 'parita-breve-1024', 'parita-lunga-1024',
  'sfida-breve-4096', 'sfida-lunga-4096'
]
const sampleSeed = 30303, block = 32768, quota = 480
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0
const increment = (obj, key) => { obj[key] = (obj[key] ?? 0) + 1 }

function prefix(file) {
  const name = join(root, file.file)
  assert.equal(hash(name), file.sha256)
  const bytes = readFileSync(name)
  assert.equal(bytes.length, file.bytes)
  return bytes
}

// Come nel laboratorio, salta il frame iniziale e ignora la coda senza LF.
async function decode(bytes) {
  assert.equal(bytes.readUInt32LE(0), 0x184d2a50)
  const stream = createZstdDecompress(), parts = []
  for (let i = 8 + bytes.readUInt32LE(4); i < bytes.length; i += 65536) stream.write(bytes.subarray(i, i + 65536))
  stream.end()
  for await (const chunk of stream) parts.push(chunk)
  const lines = Buffer.concat(parts).toString().split('\n').slice(0, -1)
  assert.equal(lines.shift(), 'PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags,DailyDate')
  return lines
}

export function parseLine(line, i) {
  const fields = line.split(',')
  assert.equal(fields.length, 11)
  assert(!line.includes('"'), 'CSV con virgolette inattese')
  const [id, start, text, , , , , themes, url, opening] = fields
  const game = url.match(/^https:\/\/lichess\.org\/(?:game\/)?([a-zA-Z0-9]{8})(?:\/black)?#\d+$/)?.[1]
  assert(game, url)
  assert.match(id, /^[a-zA-Z0-9]{5}$/)
  const moves = text.split(' '), tags = themes.split(' ')
  const group = moves.length === 4 ? 'breve' : moves.length >= 6 ? 'lunga' : null
  const tactical = tags.includes('middlegame') && !tags.includes('mate') &&
    (tags.includes('advantage') || tags.includes('crushing'))
  return { id, row: i + 1, start, moves, group, tactical, game, family: opening.split(' ')[0] || null }
}

function play(board, move) {
  assert.match(move, /^[a-h][1-8][a-h][1-8][qrbn]?$/)
  const played = board.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] })
  assert.equal(played.lan, move)
}

function position(item) {
  const board = new Chess(item.start)
  play(board, item.moves[0])
  const fen = board.fen()
  const { id, game, family, row } = item
  return { board, info: { id, game, row, family, turn: board.turn(), fen, ...keys(fen) } }
}

function historical(original) {
  const lookup = new Map(original.map(r => [r.id, r]))
  const unique = new Map(), files = {}
  for (const name of logs) {
    const file = '../laboratorio/risultati/' + name + '.jsonl.gz'
    const path = join(root, file)
    const lines = gunzipSync(readFileSync(path)).toString().trimEnd().split('\n')
    files[file] = { sha256: hash(path), rows: lines.length }
    for (const line of lines) {
      const { id, fen } = JSON.parse(line)
      if (!unique.has(id)) unique.set(id, { ...position(lookup.get(id)).info, logs: [] })
      const p = unique.get(id)
      assert.equal(p.fen, fen, 'Radice storica diversa per ' + id)
      if (!p.logs.includes(name)) p.logs.push(name)
    }
  }
  const history = [...unique.values()].sort(byId)
  assert.equal(history.length, 1760)
  assert.equal(new Set(history.map(p => p.game)).size, 1760)
  const file = 'runs/' + development + '/manifest.json'
  const pilot = JSON.parse(readFileSync(join(root, file))).config.cases
  assert.equal(new Set(pilot.map(p => p.id)).size, 320)
  for (const p of pilot) {
    const old = unique.get(p.id)
    assert.equal(old.fen, p.fen)
    assert(old.logs.includes('sfida-' + p.group + '-4096'))
  }
  return { history, files, pilot: { file, sha256: hash(join(root, file)), matched: pilot.length } }
}

const legal = board => board.moves({ verbose: true }).map(m => m.lan).sort()
function select(pool, history) {
  const past = indexPositions(history), current = indexPositions()
  const groups = { breve: [], lunga: [] }, exclusions = [], counts = {}
  const candidates = shuffled(pool.toSorted(byId), sampleSeed)
  assert.equal(new Set(pool.map(r => r.id)).size, pool.length)
  function check(item, rank) {
    const { id, game, group, moves } = item
    if (past.ids.has(id)) return 'storico.id'
    if (past.games.has(game)) return 'storico.partita'
    if (current.games.has(game)) return 'campione.partita'
    if (!group) return 'lunghezza'
    if (!item.tactical) return 'temi'
    if (groups[group].length === quota) return 'quota.' + group
    const { board, info } = position(item)
    const collision = past.collision(info)
    if (collision) return 'storico.' + collision
    const duplicate = current.collision(info)
    if (duplicate) return 'campione.' + duplicate
    const pieces = board.board().flat().filter(Boolean).length
    if (pieces < 10) return 'pezzi'
    const choices = legal(board)
    if (choices.length < 2) return 'mosse'
    for (const m of moves.slice(1)) play(board, m)
    groups[group].push({ ...info, rank, group, plies: moves.length, pieces, legal: choices })
    current.add(info)
  }
  for (const [i, item] of candidates.entries()) {
    const reason = check(item, i + 1)
    if (reason) {
      increment(counts, reason)
      exclusions.push({ rank: i + 1, id: item.id, row: item.row, reason })
    }
    if (groups.breve.length === quota && groups.lunga.length === quota) break
  }
  const cases = [...groups.breve, ...groups.lunga]
  return { cases, exclusions, counts }
}

function profile(items) {
  const turn = { w: 0, b: 0 }, families = {}
  for (const p of items) {
    increment(turn, p.turn)
    if (p.family) increment(families, p.family)
  }
  const known = items.filter(p => p.family).length
  return { n: items.length, turn, known, missing: items.length - known,
    families: Object.fromEntries(Object.entries(families).sort(([a], [b]) => a < b ? -1 : 1)) }
}

export async function extract() {
  const bytes = prefix(source.original)
  const original = (await decode(bytes)).map(parseLine)
  const { history, files, pilot } = historical(original)
  const past = indexPositions(history)
  const upperBound = { breve: 0, lunga: 0 }
  for (const p of original) if (p.group && p.tactical && !past.ids.has(p.id)) increment(upperBound, p.group)
  assert(Math.min(upperBound.breve, upperBound.lunga) < quota, 'Il prefisso storico potrebbe bastare')
  const extended = prefix(source)
  assert(bytes.equals(extended.subarray(0, bytes.length)))
  const lines = await decode(extended)
  let size = block, result
  for (;;) {
    assert(lines.length >= size, 'Occorre un prefisso più lungo')
    result = select(lines.slice(0, size).map(parseLine), history)
    if (result.cases.length === 2 * quota) break
    size += block
  }
  const { cases, exclusions, counts } = result
  const current = indexPositions(cases)
  const overlaps = {}, distinct = {}
  for (const field of ['ids', 'games', 'fen', 'positions', 'orbits']) {
    distinct[field] = { history: past[field].size, sample: current[field].size }
    overlaps[field] = current[field].intersection(past[field]).size
    assert.equal(overlaps[field], 0, field)
    assert.equal(current[field].size, cases.length, field)
  }
  const preparation = warmup.map((fen, i) => {
    assert(!current.orbits.has(keys(fen).orbit))
    return { id: 'warmup-' + i, fen, legal: legal(new Chess(fen)) }
  })
  const groups = Object.fromEntries(['breve', 'lunga'].map(g => [g, profile(cases.filter(p => p.group === g))]))
  const total = profile(cases), previous = profile(history)
  const sharedFamilies = Object.keys(total.families).filter(f => previous.families[f])
  const sampling = {
    source, files, pilot, version, originalRows: original.length, upperBound, completeRows: lines.length,
    pool: size, sampleSeed, generator: 'Fisher-Yates, Mulberry32, ID ASCII', quota,
    examined: cases.length + exclusions.length, excluded: counts, distinct, overlaps,
    previous, ...groups, total, sharedFamilies,
    legalMoves: cases.reduce((s, p) => s + p.legal.length, 0)
  }
  return { sampling, history, exclusions, cases, preparation }
}
