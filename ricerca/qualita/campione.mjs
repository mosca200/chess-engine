import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createZstdDecompress } from 'node:zlib'
import { hash, root } from '../build-tools/provenienza.mjs'
import { readDocument } from '../banco/piano.mjs'
import { recordPosition } from '../banco/ripetizioni.mjs'
import { keys, indexPositions } from '../replica/simmetrie.mjs'
import { parseLine } from '../replica/campione.mjs'
import { Chess, inspect, plan, play, records, shuffler, start } from './base.mjs'

function past() {
  const x = plan.exclusions, dir = join(root, 'runs', x.historical)
  const manifest = join(dir, 'manifest.json'), archive = join(dir, 'storico.jsonl.gz')
  assert.equal(hash(manifest), x.digest)
  assert.equal(hash(archive), x.history)
  const lab = records(archive), replica = readDocument(manifest).cases
  assert.equal(lab.length, 1760)
  assert.equal(replica.length, 960)
  const dev = readFileSync(join(root, 'banco/campioni/sviluppo.jsonl'), 'utf8').trimEnd().split('\n')
  assert.equal(dev.length, 320)
  for (const line of dev) {
    const { id, fen } = JSON.parse(line)
    assert(lab.some(p => p.id === id && p.fen === fen))
  }
  const all = [...lab, ...replica]
  for (const p of all) assert.equal(keys(p.fen).orbit, p.orbit)
  return indexPositions(all)
}

// Prefisso locale già pubblicato. Il primo frame è skippable e la riga
// finale senza LF è incompleta. Gli indici di parseLine sono a base zero.
async function source() {
  const src = readDocument(join(root, 'replica/dati/fonte.json'))
  const path = join(root, src.file)
  assert.equal(hash(path), plan.tactics.sha256)
  const data = readFileSync(path)
  assert.equal(data.readUInt32LE(0), 0x184d2a50)
  const stream = createZstdDecompress(), chunks = []
  for (let i = 8 + data.readUInt32LE(4); i < data.length; i += 65536)
    stream.write(data.subarray(i, i + 65536))
  stream.end()
  for await (const chunk of stream) chunks.push(chunk)
  const lines = Buffer.concat(chunks).toString().split('\n').slice(0, -1)
  assert.equal(lines.shift(), 'PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags,DailyDate')
  assert.equal(lines.length, plan.tactics.last)
  return lines
}

export async function solutions(sample) {
  const lines = await source()
  const answers = new Map()
  for (const p of sample.filter(p => p.group === 'tattica')) {
    const item = parseLine(lines[p.row - 1], p.row - 1)
    assert.equal(item.id, p.id)
    assert.equal(item.moves[0], p.moves[0])
    answers.set(p.id, item.moves[1])
  }
  return answers
}

export async function extract(search) {
  const previous = past(), current = indexPositions(), sample = [], rejected = []
  const warm = new Set(plan.warmup.map(cmd => keys(cmd === 'position startpos'
    ? new Chess().fen() : new Chess(cmd.slice(13)).fen()).orbit))
  function admit(info, state) {
    const { fen, terminal, legal } = state
    const p = { ...info, fen, turn: fen.split(' ')[1], ...keys(fen) }
    const a = previous.collision(p), b = current.collision(p)
    const reason = terminal ?? (legal.length < 2 ? 'scelte' : warm.has(p.orbit) ? 'riscaldamento' :
      a ? 'storico.' + a : b ? 'corrente.' + b : null)
    if (reason) return reason
    current.add(p)
    sample.push(p)
  }

  const cfg = plan.ordinary, shuffle = shuffler(plan.seeds.ply)
  const lines = new Set(), missing = []
  async function game(family, number, turn) {
    const opening = family.base + ' ' + family.variants[number - 1]
    const id = 'O-' + family.family + '-' + number
    const { board, history } = start()
    const moves = []
    for (const san of opening.split(' ')) {
      moves.push(board.move(san, { strict: true }).lan)
      recordPosition(history, board)
    }
    const plies = shuffle(Array.from({ length: cfg.last - cfg.first + 1 }, (_, i) => cfg.first + i)
      .filter(n => n % 2 === Number(turn === 'b')))
    const states = new Map()
    const check = ply => {
      const state = states.get(ply)
      if (!state) return 'partita terminata'
      if (state.terminal) return state.terminal
      if (state.check) return 'scacco'
      if (state.pieces < cfg.minPieces) return 'pezzi'
      return admit({ group: 'ordinaria', id, game: id, family: family.family,
        opening, ply, moves: moves.slice(0, ply) }, state)
    }
    while (moves.length <= cfg.last) {
      const ply = moves.length
      const state = inspect(board, history, 'position startpos moves ' + moves.join(' '))
      if (ply === cfg.first && lines.has(state.position)) {
        rejected.push({ id, turn, ply, reason: 'partita ripetuta' })
        return false
      }
      if (plies.includes(ply)) {
        states.set(ply, { ...state, check: board.inCheck(), pieces: board.board().flat().filter(Boolean).length })
        if (ply === plies[0]) {
          const reason = check(ply)
          if (!reason) break
          rejected.push({ id, turn, ply, reason })
        }
      }
      if (state.terminal || ply === cfg.last) break
      const result = await search({ id, ply }, state, cfg.mode, cfg.go)
      moves.push(result.bestmove)
      play(board, history, result.bestmove)
    }
    if (sample.at(-1)?.id !== id) {
      for (const ply of plies.slice(states.has(plies[0]) ? 1 : 0)) {
        const reason = check(ply)
        if (!reason) break
        rejected.push({ id, turn, ply, reason })
      }
    }
    if (sample.at(-1)?.id !== id) return false
    assert.equal(sample.at(-1).turn, turn)
    lines.add(states.get(cfg.first)?.position ?? 'position startpos moves ' + moves.slice(0, cfg.first).join(' '))
    return true
  }

  for (let n = 1; n <= 10; n++) {
    for (const f of plan.book) {
      if (n > 8 && !missing.length) break
      const turn = n > 8 ? missing[0] : n % 2 ? 'w' : 'b'
      const ok = await game(f, n, turn)
      if (n > 8 && ok) missing.shift()
      if (n <= 8 && !ok) missing.push(turn)
    }
    if (search.live) console.log('Aperture, variante', n, 'radici', sample.length, 'rimpiazzi in attesa', missing.length)
  }
  assert.equal(missing.length, 0)
  const families = Object.values(Object.groupBy(sample, p => p.family))
  assert(families.length >= 20 && families.every(group => group.length <= 10))

  const data = await source()
  const pool = Array.from({ length: plan.tactics.last - plan.tactics.first + 1 }, (_, i) => plan.tactics.first + i)
  const count = { w: 0, b: 0 }
  for (const row of shuffler(plan.seeds.puzzles)(pool)) {
    const { id, game, family, start: fen, moves } = parseLine(data[row - 1], row - 1)
    const { board, history } = start(fen)
    const prefix = 'position fen ' + fen
    let reason = inspect(board, history, prefix).terminal
    if (!reason) {
      play(board, history, moves[0])
      const state = inspect(board, history, prefix + ' moves ' + moves[0])
      const side = board.turn()
      reason = count[side] >= plan.quota[side] ? 'quota.' + side :
        board.board().flat().filter(Boolean).length <= 3 ? 'tre pezzi' :
        admit({ group: 'tattica', id, game, family, row, start: fen, moves: [moves[0]] }, state)
      if (!reason) count[side]++
    }
    if (reason) rejected.push({ id, row, reason })
    if (count.w + count.b === 200) break
  }
  for (const group of ['ordinaria', 'tattica'])
    for (const turn of ['w', 'b'])
      assert.equal(sample.filter(p => p.group === group && p.turn === turn).length, 100)
  for (const name of ['ids', 'games', 'fen', 'positions', 'orbits']) {
    assert.equal(current[name].size, 400)
    assert.equal(current[name].intersection(previous[name]).size, 0)
  }
  return { sample, rejected }
}
