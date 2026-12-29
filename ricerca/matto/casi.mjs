import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from '../banco/risposta.mjs'
import { hash, root } from '../build-tools/provenienza.mjs'
import { parsePgn } from '../passati/partite.mjs'
import { Chess, rootState } from '../qualita/base.mjs'
import { validate } from '../qualita/uci.mjs'

const roles = ['riferimento', 'candidato']
const targets = [[4, 30, 'Kf6', 64233], [122, 56, 'Qe8', 61220], [129, 45, 'b7', 70471]]

function source(name, digest) {
  const path = join(root, 'runs/P04-05', name)
  assert.equal(hash(path), digest, name)
  return readFileSync(path, 'utf8').replaceAll('\r', '')
}

// Ricostruzione dalla prima mossa. Gli ultimi tempi residui di ciascun colore
// permettono di riscontrare il comando UCI estratto dal registro di P04-05.
export function cases() {
  const games = source('partite.pgn', 'b9841ca5e3bb0c071a15e47d1ab1ac6ea25968b75c7beb36421857319f004b65')
    .trimEnd().split(/\n\n(?=\[Event ")/)
  const log = source('posizioni.log', 'dbcc228ef98249b20e6a07c4bd7276f38d4918efe9c6f6599bde146cb2acc2b7').split('\n')
  assert.equal(games.length, 192)
  return targets.map(([game, ply, san, nodes]) => {
    const { tags, moves: pgn } = parsePgn(games[game - 1])
    assert.equal(+tags.GameId, game)
    assert.equal(tags.Event, 'P04-05')
    assert.equal(tags.TimeControl, '2+0.02')
    assert.equal(pgn.length, ply + 3)
    const board = new Chess(), moves = [], clock = {}
    for (const move of pgn.slice(0, ply - 1)) {
      if (move.note !== 'book') clock[board.turn()] = Math.round(1000 * Number(move.note.match(/\btl=([\d.]+)s/)[1]))
      moves.push(board.move(move.san, { strict: true }).lan)
    }
    const turn = board.turn(), fen = board.fen()
    assert.equal(turn === 'w' ? tags.White : tags.Black, 'Andrea')
    const go = 'go wtime ' + clock.w + ' btime ' + clock.b + ' winc 20 binc 20'
    const tail = pgn.slice(ply - 1).map(m => m.san)
    assert.equal(tail[0], san)
    const bestmove = board.move(san, { strict: true }).lan
    for (const move of tail.slice(1)) board.move(move, { strict: true })
    assert(board.isCheckmate())
    const matches = log.filter(s => s.startsWith(game + ' ' + ply + ' '))
    assert.equal(matches.length, 1)
    const [line] = matches
    assert(line.includes("san: '" + san + "', note: '" + pgn[ply - 1].note + "' } " + go + ' info depth '))
    const [, depth, score, completeNodes, completeMs, move, total, ms] = line.match(
      /info depth (\d+) score (cp -?\d+) nodes (\d+) time (\d+) pv (\w+) info string total nodes (\d+) qnodes \d+ time (\d+) /)
    assert.equal(move, bestmove)
    assert.equal(+total, nodes)
    assert.equal(+depth, 3)
    const original = { go, san, bestmove, tail, score, depth: +depth, completeNodes: +completeNodes,
      extraNodes: nodes - completeNodes, nodes, completeMs: +completeMs, ms: +ms }
    return { id: 'P04-05-' + game, game, ply, turn, fen, moves, original }
  })
}

export function caseCalendar() {
  const roots = cases(), keys = []
  // Prima una coppia per caso a profondità 3, poi una al budget originale
  // di visite, infine tre giri a orologio. Invertire a ogni nuova coppia
  // inverte anche per ciascun caso fra giri consecutivi (tre casi).
  for (const kind of ['depth', 'nodes', 'clock']) {
    for (let rep = 1; rep <= (kind === 'clock' ? 3 : 1); rep++) {
      for (const { id, original } of roots) {
        const go = kind === 'depth' ? 'go depth 3' : kind === 'nodes' ? 'go nodes ' + original.nodes : original.go
        const first = (keys.length / 2) % 2
        for (let slot = 1; slot <= 2; slot++) keys.push({ id, go, rep, slot, role: roles[(first + slot - 1) % 2] })
      }
    }
  }
  assert.equal(keys.length, 30)
  return keys
}

// Come nella diagnosi di P04-05 si conservano le ripetizioni e si esplorano
// anche tratti senza scacco. Per il matto in due si salva un certificato
// con una risposta di matto per ciascuna difesa legale dopo il primo tratto.
function after(board, san, predicate) {
  board.move(san, { strict: true })
  try { return predicate(board) } finally { board.undo() }
}

function mate(board) {
  return !board.isGameOver() && board.moves().find(m => m.endsWith('#'))
}

function threat(board) {
  if (board.isGameOver()) return null
  const moves = board.moves()
  const immediate = moves.find(m => m.endsWith('#'))
  if (immediate) return { first: immediate, defenses: [] }
  moves.sort((a, b) => Number(b.endsWith('+')) - Number(a.endsWith('+')))
  for (const first of moves) {
    const defenses = after(board, first, b => {
      if (b.isGameOver()) return null
      const lines = []
      for (const reply of b.moves()) {
        const finish = after(b, reply, mate)
        if (!finish) return null
        lines.push([reply, finish])
      }
      return lines
    })
    if (defenses) return { first, defenses }
  }
  return null
}

function choice(row, bestmove) {
  const board = new Chess()
  for (const move of row.moves) board.move(move)
  assert.equal(board.fen(), row.fen)
  const move = board.move(bestmove)
  assert.equal(move.lan, bestmove)
  return { san: move.san, threat: threat(board) }
}

export function analyzeCases(entries) {
  const calendar = caseCalendar(), roots = cases()
  assert.equal(entries.length, calendar.length)
  const defenses = Object.fromEntries(roles.map(role => [role, { depth: 0, nodes: 0, clock: 0 }]))
  const rows = entries.map(({ key, req, raw, summary }, i) => {
    assert.deepEqual(key, calendar[i])
    const row = roots.find(r => r.id === key.id), state = rootState(row)
    assert.equal(req.position, state.position)
    assert.equal(req.go, key.go)
    assert.deepEqual(validate(state, 'PVS', key.go, raw).summary, summary)
    const p = parse(raw, 'PVS'), last = p.levels.at(-1)
    const kind = key.go.startsWith('go wtime ') ? 'clock' : key.go.split(' ')[1]
    if (kind === 'nodes') assert.equal(p.nodes, row.original.nodes)
    if (kind === 'depth') assert.equal(p.decisions, 3)
    const score = last ? raw.lines.findLast(l => l.startsWith('info depth ')).match(/ score ((?:cp|mate) -?\d+) /)[1] : null
    const completeNodes = last?.nodes ?? 0
    const decision = choice(row, p.move)
    if (!decision.threat) defenses[key.role][kind]++
    return { ...key, game: row.game, kind, ...summary, score, completeNodes, extraNodes: p.nodes - completeNodes,
      completeMs: last?.ms ?? null, ms: p.time, ...decision }
  })
  return { rows, defenses, markdown: render(roots, rows) }
}

const line = data => '| ' + data.join(' | ') + ' |'
const display = row => [row.san + ' (' + row.bestmove + ')', row.score ?? 'riserva', row.depth,
  row.completeNodes, row.extraNodes, row.nodes, row.completeMs ?? '—', row.ms,
  row.ns ? (row.ns / 1e6).toFixed(3).replace('.', ',') : '—']

function render(roots, rows) {
  const lines = ['# P02-08 · Le tre regressioni di P04-05', '',
    'Le posizioni vengono dal [PGN](../P04-05/partite.pgn) con tutta la storia. Tempi e comandi di partita sono nel [registro originale](../P04-05/posizioni.log). Ogni coppia inverte l’ordine dei motori rispetto alla precedente.', '',
    'Valutazione UCI dal lato al tratto. D è l’ultima profondità completa. N e ms a D sono cumulativi fino al suo annuncio. N extra conta le visite successive escluse dalla scelta, incluse invece in N totali. I millisecondi interni totali sono quelli del motore. I tempi esterni da go a bestmove riguardano il nuovo banco.', '',
    'La colonna Matto indica il primo tratto avversario che forza il matto entro due mosse contro ogni risposta legale, verificato con chess.js. Un «no» garantisce solo questa difesa a breve termine. La colonna Δ segnala le differenze di mossa, valutazione o profondità rispetto alla partita.']
  for (const root of roots) {
    const old = root.original
    const original = choice(root, old.bestmove)
    assert(original.threat)
    lines.push('', '## Partita ' + root.game + ' · semimossa ' + root.ply, '',
      'FEN ' + root.fen, '', 'Orologio ' + old.go + '. Budget originale di ' + old.nodes + ' visite.', '',
      '| Prova | Motore | Mossa | Valutazione | D | N a D | N extra | N totali | ms a D | ms totali | ms esterni | Matto | Δ |',
      '|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|',
      line(['P04-05', 'Andrea', ...display(old), original.threat.first, '—']))
    for (const r of rows.filter(r => r.id === root.id)) {
      const label = { depth: 'D3', nodes: 'Nodi', clock: 'Orologio ' + r.rep }[r.kind]
      const delta = [r.bestmove !== old.bestmove && 'mossa', r.score !== old.score && 'valore',
        r.depth !== old.depth && 'D'].filter(Boolean).join(', ')
      lines.push(line([label, r.role, ...display(r), r.threat?.first ?? 'no', delta || '—']))
    }
  }
  return lines.join('\n') + '\n'
}
