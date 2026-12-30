import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { parseUnique } from '../banco/json.mjs'
import { legalAnswer, position, settings, startBoard } from '../banco/partite.mjs'
import { recordPosition } from '../banco/ripetizioni.mjs'

const commit = '591137377cafbe327f837578e6be278737a27a27'
const manifesto = '626185cfa5699e14b9f9bc0d1976c9cbda871a45e0351e99cc595c7d6f9239b1'
const S = 'b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e'
const impronta = 'c02f1ce2b328ae3c92d1b326f25c5029024d05d380bf32d4ffa02dac81d676a7'
const pesi = '68c937ae899bd0596449ee5a35947a45b81fae990074ff3e0f7a1fd907603993'
const totale = 262144, budget = 16384, soglia = 32768
const go = 'go nodes ' + totale
const opzioni = [...settings('PVS'), 'setoption name ProfileSearch value Off']

// Lista chiusa. Nessun checkout e nessun percorso scelto dal manifesto.
const nomi = Array.from({ length: 12 }, (_, i) =>
  'uci/' + String(1 + i * 40).padStart(4, '0') + '.jsonl.gz')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
function leggi(nome) {
  assert(nome === 'SHA256SUMS' || nomi.includes(nome))
  return execFileSync('git', ['show', commit + ':ricerca/runs/P03-01/' + nome], {
    cwd: fileURLToPath(new URL('../..', import.meta.url)), encoding: 'buffer',
    windowsHide: true, maxBuffer: 16 * 1024 * 1024
  })
}

function archivi() {
  const indice = leggi('SHA256SUMS')
  assert.equal(sha(indice), manifesto)
  const righe = indice.toString('utf8').trimEnd().split('\n')
  return nomi.map(nome => {
    const bytes = leggi(nome), hash = sha(bytes)
    const voci = righe.filter(s => s.endsWith('  ' + nome))
    assert.deepEqual(voci, [hash + '  ' + nome], 'Impronta del lotto ' + nome)
    return { nome, hash, bytes }
  })
}

// Per il congelamento verifica le sole impronte senza decomprimere i lotti.
export function fonti() {
  const lotti = Object.fromEntries(archivi().map(({ nome, hash }) => [nome, hash]))
  return { commit, manifesto, lotti }
}

export function scegli(livelli, legali) {
  const prefisso = livelli.find(l => l.nodes >= soglia) ?? null
  let astensione = null
  if (!prefisso) astensione = 'livello assente'
  else if (totale - prefisso.nodes < budget) astensione = 'budget insufficiente'
  else if (legali < 2) astensione = 'mossa unica'
  else if (prefisso.kind === 'mate') astensione = 'matto già segnalato'
  return { prefisso, A: prefisso?.move ?? null, astensione }
}

// Unica proiezione verso il verificatore. La storia parte sempre da startpos.
export function ingresso(r) {
  if (r.astensione !== null) return null
  return { storia: [...r.storia], A: r.A, budget }
}

export function simula(r, nodi) {
  assert(Number.isInteger(nodi) && nodi >= 0 && nodi <= budget)
  if (r.astensione !== null) assert.equal(nodi, 0)
  const residuo = totale - nodi
  const livello = r.livelli.findLast(l => l.nodes <= residuo) ?? null
  assert(livello || !r.finale, 'Manca il livello nel residuo')
  // Senza livelli non c'è verifica e la mossa di ripiego rimane invariata.
  const persi = livello ? r.finale.depth - livello.depth : 0
  return { residuo, livello, cambio: livello?.move !== r.finale?.move, persi }
}

// Regole del banco, con il matto prima di qualsiasi reclamo.
// Una mossa senza presa o promozione conserva il materiale vivo.
function termine(board, ripetizioni, mosse) {
  const patta = reason => ({ result: '1/2-1/2', reason })
  if (!mosse.length) return board.inCheck()
    ? { result: board.turn() === 'b' ? '1-0' : '0-1', reason: 'matto' }
    : patta('stallo')
  if (board.isInsufficientMaterial()) return patta('materiale insufficiente')
  if (mosse.every(san => {
    if (!san.includes('x') && !san.includes('=')) return false
    board.move(san)
    const morto = board.isInsufficientMaterial()
    board.undo()
    return morto
  })) return patta('materiale insufficiente dopo ogni mossa')
  if (ripetizioni >= 3) return patta('reclamo per triplice ripetizione')
  if (board.isDrawByFiftyMoves()) return patta('reclamo per 50 mosse')
}

export function rigioca(g, id) {
  assert.equal(g.id, id)
  assert.equal(g.fase, 1)
  assert.equal(g.bianco, 'S')
  assert.equal(g.nero, 'S')
  assert.deepEqual(g.eseguibili, { S })
  assert.equal(g.impronta, impronta)
  assert.equal(g.pesi, pesi)
  assert.equal(g.go, go)
  assert.deepEqual(g.options, opzioni)
  assert(g.replies.length)

  const board = startBoard(), storia = [], visite = new Map()
  let ripetizioni = recordPosition(visite, board)
  function gioca(move) {
    assert.equal(board.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] }).lan, move)
    storia.push(move)
    ripetizioni = recordPosition(visite, board)
  }
  for (const move of g.mosse) {
    assert(!termine(board, ripetizioni, board.moves()), 'Apertura oltre il termine')
    gioca(move)
  }
  assert.equal(board.fen(), g.fen)

  const decisioni = []
  for (const raw of g.replies) {
    const { lines, ns, move, ...richiesta } = raw
    const ply = storia.length + 1, colore = board.turn()
    assert.equal(colore, ply % 2 ? 'w' : 'b')
    assert.deepEqual(richiesta, { engine: colore === 'w' ? g.bianco : g.nero,
      ply, position: position(storia), go, timeoutMs: 120000 })
    const mosse = board.moves()
    assert(!termine(board, ripetizioni, mosse), 'Turno oltre il termine')
    const { move: scelta, levels, nodes } = legalAnswer(board, { lines, ns }, 'PVS', visite)
    assert(nodes === totale || (nodes > 0 && nodes < totale && levels.length === 128))
    assert.equal(scelta, move)
    const info = lines.filter(s => s.startsWith('info depth '))
    assert.equal(info.length, levels.length)
    const livelli = levels.map(({ depth, move, nodes, lower, upper }, i) => {
      assert.equal(lower, upper)
      const [, , , score, kind, valore] = info[i].split(' ')
      assert(score === 'score' && ['cp', 'mate'].includes(kind) && Number.isSafeInteger(+valore))
      return { depth, nodes, move, kind, value: +valore }
    })
    const finale = livelli.at(-1) ?? null
    if (finale) assert.equal(finale.move, move)
    const legali = mosse.length
    decisioni.push({ id, ply, colore, fen: board.fen(), storia: [...storia], legali,
      ...scegli(livelli, legali), finale, livelli, nodi: nodes, giocata: move })
    gioca(move)
  }
  assert.equal(board.fen(), g.final)
  assert.deepEqual(termine(board, ripetizioni, board.moves()), { result: g.result, reason: g.reason })
  return decisioni
}

export function estrai() {
  const decisioni = []
  let id = 0
  for (const { nome, bytes } of archivi()) {
    const righe = gunzipSync(bytes).toString('utf8').trimEnd().split('\n')
    assert.equal(righe.length, 40, nome)
    for (const riga of righe) {
      const g = parseUnique(riga, nome)
      decisioni.push(...rigioca(g, ++id))
    }
  }
  assert.equal(id, 480)
  assert.equal(decisioni.length, 55160)
  return decisioni
}
