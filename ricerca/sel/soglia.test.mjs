import assert from 'node:assert/strict'
import { test } from 'node:test'
import { startBoard } from '../banco/partite.mjs'
import { llr, limit } from '../selezione/sprt.mjs'
import { decisione, rendiconto, verificaPGN } from './soglia.mjs'

// Risultati artificiali dalla parte di C, indicizzati per mezzi punti.
function dati(celle) {
  return celle.flatMap((cella, i) => {
    const turni = [Math.min(cella, 2), Math.max(cella - 2, 0)]
    return turni.map((n, k) => ({
      id: 2 * i + k + 1, coppia: i + 1, bianco: k ? 'S' : 'C', nero: k ? 'C' : 'S',
      famiglia: i % 2 ? 'alfa' : 'beta', result: ['0-1', '1/2-1/2', '1-0'][k ? 2 - n : n]
    }))
  })
}

test('la prima lacuna blocca anche coppie successive complete e il primo passaggio rimane definitivo', () => {
  const games = dati([...Array(36).fill(4), 0, 0, 0])
  const parziale = games.filter(g => g.id !== 69).toReversed()
  assert.deepEqual(decisione([]), { stop: false, esito: 'in corso', prefisso: 0, llr: 0, conteggi: [0, 0, 0, 0, 0] })
  assert.equal(decisione(parziale).prefisso, 34)
  assert.equal(decisione(parziale).stop, false)
  // Inserendo il solo ID 69 diventano disponibili le coppie 35–39.
  // La 36 supera la soglia e la 37 rientrerebbe nell'intervallo.
  const chiuse = [...parziale, games[68]]
  assert(llr([0, 0, 0, 0, 35]) < limit)
  assert(llr([0, 0, 0, 0, 36]) > limit)
  assert(llr([1, 0, 0, 0, 36]) < limit)
  const d = decisione(chiuse)
  assert.deepEqual(d, { stop: true, esito: 'positiva', prefisso: 36,
    llr: llr([0, 0, 0, 0, 36]), conteggi: [0, 0, 0, 0, 36] })
  assert.deepEqual(d, decisione(games.slice(0, 72)))
  const report = rendiconto(chiuse)
  assert.deepEqual(report, rendiconto(games))
  assert.equal(report.andamento.length, 36)
  assert.equal(report.valide.bianco.punti, 36)
  assert.equal(report.valide.nero.punti, 36)
  assert.equal(report.extra.coppie, 3)
  assert.equal(report.extra.totale.sconfitte, 6)
  assert.equal(report.extra.totale.punti, 0)
})

test('segno dal lato di C, cinque celle, due patte e una vittoria per parte, prima soglia negativa', () => {
  const games = dati([0, 1, 2, 3, 4, 2])
  games[10].result = games[11].result = '1/2-1/2'
  assert.deepEqual(decisione(games).conteggi, [1, 1, 2, 1, 1])
  const bad = dati([...Array(33).fill(0), 4, 4])
  assert(llr([33, 0, 0, 0, 1]) > -limit)
  const r = rendiconto(bad.toReversed())
  assert.equal(r.decisione.esito, 'negativa')
  assert.equal(r.decisione.prefisso, 33)
  assert.equal(r.valide.totale.sconfitte, 66)
  assert.equal(r.extra.totale.vittorie, 4)
  assert.equal(r.extra.totale.punti, 4)
})

test('tetto a 320 coppie, nessuna decisione con il solo ID 639', () => {
  const games = dati(Array.from({ length: 320 }, (_, i) => i % 20 < 18 && i % 2 === 0 ? 0 : 4))
  assert.equal(decisione(games.slice(0, -1)).stop, false)
  const r = rendiconto(games)
  assert.equal(r.decisione.esito, 'inconcludente')
  assert.equal(r.decisione.stop, true)
  assert.equal(r.decisione.prefisso, 320)
  assert.equal(r.andamento.length, 320)
  assert.equal(r.extra.coppie, 0)
  assert.deepEqual(r.valide.conteggi, [144, 0, 0, 0, 176])
  assert.equal(r.valide.totale.punti, 352)
  assert.equal(r.valide.famiglie.reduce((s, f) => s + f.totale.punti, 0), 352)
})

test('rifiuto di coppie incoerenti, doppi ID, esiti incompleti e lacune anche negli extra', () => {
  const games = dati(Array(40).fill(4))
  for (const patch of [{ id: 0 }, { id: 641 }, { bianco: 'S' }, { coppia: 2 }, { result: '*' }])
    assert.throws(() => decisione([{ ...games[0], ...patch }]))
  assert.throws(() => decisione([games[1], games[1]]))
  assert.throws(() => rendiconto(games.slice(0, 40)))
  assert.throws(() => rendiconto(games.slice(0, -1)))
  assert.throws(() => rendiconto(games.filter(g => g.coppia !== 38)))
  assert.throws(() => rendiconto([{ ...games[0], famiglia: 'altra' }, ...games.slice(1)]))
})

test('ricalcolo solo dai PGN sintetici a coppie invertite, rigetto di intestazioni e mosse alterate', () => {
  const mosse = ['f2f3', 'e7e5', 'g2g4']
  const fen = startBoard(mosse).fen()
  const calendario = dati(Array(34).fill(2)).map(({ result, ...r }) => ({ ...r, fen, mosse }))
  const games = calendario.map(r => ({ ...r, result: '0-1' }))
  const pgn = games.toReversed().map(g => [
    '[Event "PVS go nodes 262144"]', '[Site "Locale"]', '[Date "????.??.??"]', '[Round "' + g.id + '"]',
    '[White "' + g.bianco + '"]', '[Black "' + g.nero + '"]', '[Result "0-1"]', '[Termination "matto"]',
    '', '1. f3 e5 2. g4 Qh4# 0-1'
  ].join('\n')).join('\n\n') + '\n'
  const r = verificaPGN(pgn, calendario)
  assert.deepEqual(r, rendiconto(games))
  assert.equal(r.decisione.prefisso, 33)
  assert.equal(r.extra.coppie, 1)
  assert.equal(r.valide.bianco.punti, 0)
  assert.equal(r.valide.nero.punti, 33)
  for (const [prima, dopo] of [
    ['[Result "0-1"]', '[Result "1-0"]'], ['Qh4# 0-1', 'Qh4# 1-0'], ['Qh4#', 'Nc6'],
    ['PVS go nodes 262144', 'PVS go nodes 65536'], ['[White "S"]', '[White "C"]'],
    ['[Round "68"]', '[Round "68"]\n[Round "68"]']
  ]) assert.throws(() => verificaPGN(pgn.replace(prima, dopo), calendario))
})
