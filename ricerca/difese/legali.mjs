// Verifica indipendente facoltativa delle tracce archiviate. Nessuna ricerca.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { root as precedence } from '../ordine/diagnosi.mjs'
import { hash, json, read, runs } from './piano.mjs'
import { loadRun } from './protocollo.mjs'
import { inspect } from './tracce.mjs'

const require = createRequire(new URL('../../laboratorio/tattica/package.json', import.meta.url))
const { Chess } = require('chess.js')
const version = require('chess.js/package.json').version
assert.equal(version, '1.4.0')
const none = '0000'
const square = i => 'abcdefgh'[i & 7] + (8 - (i >> 4))
const uci = m => square(m.from) + square(m.to) + (m.promotion || '')
const coverage = { traces: 0, children: 0, searched: 0, cuts: 0, offers: 0, legal: 0, illegal: 0, changes: 0 }
let currentId, cache

// Come nel laboratorio usiamo le mosse interne 0x88 di chess.js 1.4.0.
// La cache riguarda solo elenchi legali dello stesso percorso sulla stessa FEN.
function verifyBoard(p, row, top, parents) {
  if (currentId !== p.id) {
    currentId = p.id
    cache = new Map()
  }
  coverage.traces++
  const board = new Chess(p.fen)
  function check(parent, path) {
    if (parent.exit) return
    if (!cache.has(path)) {
      const moves = new Map(board._moves().map(m => [uci(m), m]))
      const legal = [...moves.keys()]
      assert(legal.length > 0)
      const ordered = legal.length === 1 ? legal :
        precedence({ fen: board.fen(), legal }).moves.map(m => m.move)
      cache.set(path, { moves, ordered })
    }
    const { moves, ordered } = cache.get(path)
    const order = [...ordered]
    const promote = (move, to) => {
      const old = order.indexOf(move)
      assert(old >= to, 'Mossa assente o posizione errata ' + path + ' ' + move)
      order.splice(old, 1)
      order.splice(to, 0, move)
    }
    const calls = parents.get(parent.start)
    if (parent === top) {
      assert.deepEqual([...moves.keys()].sort(), p.legal)
      if (row.mode === 'PVS') promote(row.iterations[2].move, 0)
    } else {
      coverage.searched++
      if (parent.tt !== none) promote(parent.tt, 0)
      if (parent.reply !== none && parent.source !== parent.move) {
        coverage.offers++
        const old = order.indexOf(parent.reply)
        assert.equal(parent.before, old + 1, 'Posto originario ' + path + ' ' + parent.reply)
        if (old < 0) coverage.illegal++
        else {
          coverage.legal++
          const to = parent.tt !== none && parent.tt !== parent.reply ? 1 : 0
          assert.equal(parent.capture, Number(Boolean(moves.get(parent.reply).captured)))
          assert.equal(parent.after, to + 1)
          if (to < old) coverage.changes++
          promote(parent.reply, to)
        }
      }
      if (parent.cut !== none) {
        coverage.cuts++
        assert(moves.has(parent.cut))
        assert.equal(parent.cutCapture, Number(Boolean(moves.get(parent.cut).captured)))
        if (parent.cost) assert(order.indexOf(parent.cut) >= order.indexOf(parent.reply))
      }
    }

    if (!calls) {
      assert.equal(parent.ply, 3) // Le visite restanti sono di quiescenza.
      return
    }
    if (parent !== top || row.mode === 'PVS') {
      const actual = [...new Set(calls.map(e => e.move))]
      const end = parent.cut === none ? order.length : order.indexOf(parent.cut) + 1
      assert.deepEqual(actual, order.slice(0, end), 'Ordine dei figli ' + path)
    }
    for (const e of calls) {
      coverage.children++
      const m = moves.get(e.move)
      assert(m, path + ' ' + e.move)
      board._makeMove(m)
      check(e, path + '/' + e.move)
      board._undoMove()
    }
  }
  check(top, '')
  assert.equal(board.fen(), p.fen)
}

const [id, flag] = process.argv.slice(2)
assert(!flag || flag === '--verifica')
const run = await loadRun(id, (p, row, line) => inspect(p, row, line, verifyBoard))
const engine = read(join(runs, run.config.suite, 'verifica.json'))
const moduleHash = hash(require.resolve('chess.js'))
assert.equal(moduleHash, engine.sha256['../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js'])
const path = join(run.dir, 'legali.json')
const result = json({ id, version, moduleHash, tracesHash: run.status.sha256.tracce, coverage, differences: 0 })
if (flag) assert.equal(readFileSync(path, 'utf8'), result)
else writeFileSync(path, result)
console.log(id, 'chess.js', version, coverage, 'differenze=0')
