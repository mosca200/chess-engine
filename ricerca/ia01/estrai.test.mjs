import assert from 'node:assert/strict'
import { test } from 'node:test'
import { position, settings, startBoard } from '../banco/partite.mjs'
import { ingresso, rigioca, scegli, simula } from './estrai.mjs'

const livello = (nodes, move = 'e2e4', kind = 'cp') => ({ nodes, move, kind })
test('primo livello, confini inclusivi e precedenza delle astensioni', () => {
  const livelli = [livello(32767), livello(32768, 'd2d4'), livello(62000)]
  assert.deepEqual(scegli(livelli, 2), { prefisso: livelli[1], A: 'd2d4', astensione: null })
  assert.equal(scegli([livello(245760)], 2).astensione, null)
  for (const [traccia, legali, motivo] of [
    [[], 1, 'livello assente'], [[livello(32767)], 2, 'livello assente'],
    [[livello(245761)], 1, 'budget insufficiente'], [[livello(32768, 'e2e4', 'mate')], 1, 'mossa unica'],
    [[livello(32768, 'e2e4', 'mate')], 2, 'matto già segnalato']
  ]) {
    const r = scegli(traccia, legali)
    assert.equal(r.astensione, motivo)
    assert.equal(r.A, motivo === 'livello assente' ? null : 'e2e4')
    assert.equal(ingresso(r), null)
  }
})

test('il residuo include il prefisso e ignora i livelli oltre il limite', () => {
  const livelli = [livello(32768), livello(245760, 'g1f3'), livello(245761), livello(262144)]
    .map((l, i) => ({ ...l, depth: i + 1 }))
  const r = { ...scegli(livelli, 2), livelli, finale: livelli.at(-1) }
  assert.deepEqual(simula(r, 16384), { residuo: 245760, livello: livelli[1], cambio: true, persi: 2 })
  assert.deepEqual(simula(r, 16383), { residuo: 245761, livello: livelli[2], cambio: false, persi: 1 })
  assert.deepEqual(simula(r, 0), { residuo: 262144, livello: r.finale, cambio: false, persi: 0 })
  for (const nodi of [16385, -1, 0.1]) assert.throws(() => simula(r, nodi))
  const vuoto = { ...scegli([], 2), livelli: [], finale: null }
  assert.deepEqual(simula(vuoto, 0), { residuo: 262144, livello: null, cambio: false, persi: 0 })
  assert.throws(() => simula(vuoto, 1))
})

// Esempi artificiali. Non legge i registri del pilota.
function partita(mosse, dopo, result, reason) {
  const go = 'go nodes 262144', storia = [...mosse], board = startBoard(mosse)
  const fen = board.fen()
  const replies = dopo.map(([prima, move, score]) => {
    const lines = [
      'info depth 1 score cp -31 nodes 32768 time 2 pv ' + prima,
      'info depth 2 score ' + score + ' nodes 262100 time 3 pv ' + move,
      'info string total nodes 262144 qnodes 0 time 4 tthits 0 ttbytes 125829120 peakbytes 0 mode PVS probes 0 researches 0 evaluations 1 decisions 2 open 0 questions 0 interrupted 1',
      'bestmove ' + move
    ]
    const raw = { engine: 'S', ply: storia.length + 1, position: position(storia),
      go, timeoutMs: 120000, lines, ns: 100, move }
    board.move(move)
    storia.push(move)
    return raw
  })
  return { id: 1, fase: 1, bianco: 'S', nero: 'S', mosse, fen, go, replies, result, reason, final: board.fen(),
    eseguibili: { S: 'b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e' },
    impronta: 'c02f1ce2b328ae3c92d1b326f25c5029024d05d380bf32d4ffa02dac81d676a7',
    pesi: '68c937ae899bd0596449ee5a35947a45b81fae990074ff3e0f7a1fd907603993',
    options: [...settings('PVS'), 'setoption name ProfileSearch value Off'] }
}

const mosse = ['f2f3', 'e7e5']
const matto = partita(mosse, [['g2g4', 'g2g4', 'mate -1'], ['b8c6', 'd8h4', 'mate 1']], '0-1', 'matto')

test('due colori, A distinta dal finale, proiezione isolata e senza futuro', () => {
  const [bianco, nero] = rigioca(matto, 1)
  assert.equal(bianco.colore, 'w')
  assert.equal(bianco.finale.value, -1)
  assert.equal(nero.colore, 'b')
  assert.equal(nero.ply, 4)
  assert.equal(nero.fen, startBoard([...mosse, 'g2g4']).fen())
  assert.equal(nero.legali, startBoard([...mosse, 'g2g4']).moves().length)
  assert.deepEqual(nero.finale, { depth: 2, nodes: 262100, move: 'd8h4', kind: 'mate', value: 1 })
  assert.equal(nero.prefisso.value, -31)
  const q = ingresso(nero)
  assert.deepEqual(q, { storia: [...mosse, 'g2g4'], A: 'b8c6', budget: 16384 })
  assert.deepEqual(ingresso({ ...nero, id: 42, finale: null, livelli: [], giocata: null }), q)
  q.storia.pop()
  assert.equal(nero.storia.length, 3)
  assert.deepEqual(bianco.storia, mosse)
})

test('senza un livello completo conserva il ripiego senza esporlo al verificatore', () => {
  const g = structuredClone(matto)
  const ultima = g.replies[1]
  ultima.lines.splice(0, 2)
  ultima.lines[0] = ultima.lines[0].replace('decisions 2', 'decisions 0')
  const r = rigioca(g, 1)[1]
  assert.equal(r.giocata, 'd8h4')
  assert.equal(r.finale, null)
  assert.equal(r.astensione, 'livello assente')
  assert.equal(ingresso(r), null)
})

test('la ripetizione considera i passaggi nel libro e la posizione iniziale', () => {
  const giro = ['g1f3', 'g8f6', 'f3g1', 'f6g8']
  const g = partita([...giro, ...giro.slice(0, 3)], [['f6g8', 'f6g8', 'cp 0']],
    '1/2-1/2', 'reclamo per triplice ripetizione')
  g.replies[0].lines.unshift('info string draw claim available with f6g8')
  assert.equal(rigioca(g, 1)[0].ply, 8)
  const falso = structuredClone(matto)
  falso.replies[0].lines.unshift('info string draw claim available with g2g4')
  assert.throws(() => rigioca(falso, 1))
})

test('rifiuta dati storici incoerenti e una favorita illegale nel prefisso', () => {
  const difetti = [
    g => g.id++, g => g.nero = 'C', g => g.eseguibili.S = 'altro', g => g.options.pop(),
    g => g.fen = g.final, g => g.final = g.fen, g => g.replies[0].ply++,
    g => g.replies[0].position = 'position startpos', g => g.replies[0].go = 'go nodes 262145',
    g => g.replies[0].move = 'e2e4', g => g.replies[0].lines[0] = g.replies[0].lines[0].replace('g2g4', 'd8h4'),
    g => g.replies[1].lines[3] = 'bestmove b8c6',
    g => g.replies[1].lines[2] = g.replies[1].lines[2].replace('mode PVS', 'mode AB')
  ]
  for (const difetto of difetti) {
    const g = structuredClone(matto)
    difetto(g)
    assert.throws(() => rigioca(g, 1), String(difetto))
  }
})
