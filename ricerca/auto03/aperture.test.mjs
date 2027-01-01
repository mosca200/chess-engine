import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Chess } from '../qualita/base.mjs'
import { gameFromStart } from '../banco/partite.mjs'
import { longest } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { costruisci, precedenti } from './aperture.mjs'
import { somma } from '../auto02/aperture-storico.mjs'

// Cataloghi e divieti sintetici, senza generazione del calendario della prova.
function indice(n) {
  const righe = new Map()
  for (const [i, m] of new Chess().moves().slice(0, n).entries()) {
    righe.set(m, { family: 'famiglia' + i, san: [m], name: m, eco: 'A00', file: 'prova.tsv', line: i + 2 })
  }
  return righe
}
const vuoto = () => ({ famiglie: new Set(), tutte: new Set(), riepilogo: {} })

test('48 radici, 12 famiglie, 4 combinazioni per linea e nessun prefisso sovrapposto', () => {
  const idx = indice(13), storico = vuoto()
  storico.famiglie.add('famiglia0')
  const dati = costruisci(idx, storico)
  assert.deepEqual(costruisci(idx, storico), dati)
  const { calendario, aperture, separazione } = dati
  assert.equal(calendario.length, 192)
  assert.equal(aperture.length, 48)
  assert.equal(separazione.usate.length, 12)
  assert(separazione.usate.every(r => r.fonti === 1 && r.linee === 4 && r.secondeAggiunte > 1))
  assert(!separazione.usate.some(r => r.famiglia === 'famiglia0'))
  const radici = new Set(), prefissi = new Set()
  for (const [i, r] of aperture.entries()) {
    assert.equal(r.apertura, i + 1)
    for (const [j, [bianco, nero]] of [['A','C'],['C','A'],['A','H'],['H','A']].entries()) {
      const k = i * 4 + j
      assert.deepEqual(calendario[k], { ...r, id: k + 1, fase: 1, coppia: 1 + Math.floor(k / 2),
        bianco, nero, avversario: j < 2 ? 'C' : 'H' })
    }
    const { board, end } = gameFromStart(r.mosse)
    assert.equal(end(), undefined)
    assert.equal(board.fen(), r.fen)
    assert.equal(keys(r.fen).orbit, r.chiave)
    assert(board.moves().length >= 2)
    const fonte = longest(idx, board.history())
    assert.equal(fonte.family, r.famiglia)
    assert.equal(r.fonte, fonte.file + ':' + fonte.line)
    assert.deepEqual(r.aggiunte, r.mosse.slice(fonte.san.length))
    for (const m of board.history({ verbose: true })) prefissi.add(keys(m.before).orbit)
    radici.add(r.chiave)
  }
  assert.equal(radici.size, 48)
  assert.equal(radici.intersection(prefissi).size, 0)
  assert.deepEqual(somma(radici), separazione.radici)
  assert.deepEqual(somma(prefissi), separazione.prefissi)
  for (let i = 0; i < 48; i += 12)
    assert.equal(new Set(aperture.slice(i, i + 12).map(r => r.famiglia)).size, 12)
})

test('Esclusione storica indipendente dai contatori e rifiuto di meno di 12 famiglie', () => {
  const idx = indice(12), storico = vuoto()
  const fen = costruisci(idx, storico).aperture[0].fen
  const k = keys(fen.split(' ').slice(0, 4).join(' ') + ' 4 25').orbit
  storico.tutte.add(k)
  const { calendario, separazione } = costruisci(idx, storico)
  assert.equal(calendario.length, 192)
  assert(!calendario.some(r => r.chiave === k))
  assert(separazione.scarti.storica >= 1)
  assert.throws(() => costruisci(indice(11), vuoto()), /Meno di dodici famiglie/)
})

test('Rianalisi, risposte e mosse di C invariate vengono tutte escluse', () => {
  const fen = new Chess().fen()
  const ramo = mosse => gameFromStart(mosse).board.fen()
  const righe = [1,2].map(id => ({ id, partita: id, ply: 1, fen }))
  const figli = { e2e4: { fen: ramo(['e2e4']), risposta: 'c7c5', seguito: ramo(['e2e4','c7c5']) },
    d2d4: { fen: ramo(['d2d4']) } }
  const dati = [
    { ...righe[0], base:{mossa:'e2e4'}, risultati:[{mossa:'d2d4'}], figli },
    { ...righe[1], base:{mossa:'g1f3'}, risultati:[{mossa:'g1f3'}], figli:{} }
  ]
  const attese = new Set([fen, figli.e2e4.fen, figli.e2e4.seguito, figli.d2d4.fen, ramo(['g1f3'])])
  assert.deepEqual(precedenti(righe, dati), attese)
  figli.e2e4.seguito = fen
  assert.throws(() => precedenti(righe, dati))
})
