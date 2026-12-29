import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { cpus, release, totalmem } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { parseUnique } from '../banco/json.mjs'
import { positionData, random } from '../banco/piano.mjs'
import { positionKey, recordPosition } from '../banco/ripetizioni.mjs'
import { hash, root } from '../build-tools/provenienza.mjs'

const lab = createRequire(new URL('../../laboratorio/tattica/package.json', import.meta.url))
export const { Chess } = lab('chess.js')
export const id = '20261229T164709580Z-P02-02'
export const dir = join(root, 'runs', id)
export const file = name => join(dir, name)
export const json = x => JSON.stringify(x, null, 2) + '\n'
export const read = name => parseUnique(readFileSync(file(name), 'utf8'), name)
export const save = (name, data) => writeFileSync(file(name), json(data), { flag: 'wx' })
export const records = path => gunzipSync(readFileSync(path)).toString().trimEnd().split('\n')
  .map((s, i) => parseUnique(s, path + ' riga ' + (i + 1)))
export const digests = names => Object.fromEntries(names.map(name => [name, hash(file(name))]))
export const now = () => new Date().toISOString()
export const plan = read('piano.json')
assert.equal(hash(file('piano.json')), '8064db28c9e5c48ecbcc0524ffbf8807037d671a196679ea4d3248cf5842d182')
assert.equal(lab('chess.js/package.json').version, plan.chess)
export const environment = () => ({ node: process.version, os: process.platform, version: release(),
  arch: process.arch, cpu: cpus()[0].model.trim(), logical: cpus().length, ram: totalmem(),
  chess: hash(lab.resolve('chess.js')), lock: hash(join(root, '../laboratorio/tattica/package-lock.json')) })

export function revision() {
  const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true, encoding: 'utf8' }).trim()
  assert.equal(git('status', '--porcelain', '--untracked-files=all', '--', '..', ':(top,exclude)ricerca/runs'), '')
  return git('rev-parse', 'HEAD')
}

export function shuffler(seed) {
  const rng = random(seed)
  return items => {
    const list = [...items]
    for (let i = list.length - 1; i > 0; --i) {
      const j = Math.floor(rng() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
}

// La FEN conserva il contatore. Le ripetizioni dipendono dall'intero prefisso disponibile.
export function inspect(board, history, position) {
  const fen = board.fen()
  const { legal, terminal } = positionData('position fen ' + fen)
  const count = history.get(positionKey(fen))
  assert(count > 0)
  const reason = count >= 5 && (!terminal || terminal === '75 moves') ? 'fivefold repetition' : terminal
  return { position, fen, legal, history, terminal: reason ?? null,
    claim: !reason && (count >= 3 || Number(fen.split(' ')[4]) >= 100) }
}

export function start(fen) {
  const board = new Chess(fen)
  const history = new Map()
  recordPosition(history, board)
  return { board, history }
}

export function play(board, history, move) {
  assert.match(move, /^[a-h][1-8][a-h][1-8][qrbn]?$/)
  assert.equal(board.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] }).lan, move)
  recordPosition(history, board)
}

export function child(parent, move) {
  assert(!parent.terminal && parent.legal.includes(move), 'Figlio illegale ' + move)
  const board = new Chess(parent.fen), history = new Map(parent.history)
  play(board, history, move)
  const command = parent.position + (parent.position.includes(' moves ') ? ' ' : ' moves ') + move
  return inspect(board, history, command)
}

export function rootState(row) {
  const { board, history } = start(row.start ?? undefined)
  for (const move of row.moves) play(board, history, move)
  const prefix = row.start ? 'position fen ' + row.start : 'position startpos'
  const state = inspect(board, history, prefix + ' moves ' + row.moves.join(' '))
  assert.equal(state.fen, row.fen, row.id)
  assert(!state.terminal && state.legal.length >= 2)
  return state
}
