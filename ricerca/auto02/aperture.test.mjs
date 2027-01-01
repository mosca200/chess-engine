import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Chess } from '../qualita/base.mjs'
import { gameFromStart } from '../banco/partite.mjs'
import { longest } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { costruisci } from './aperture.mjs'
import { analisi, rigioca, somma } from './aperture-storico.mjs'

// Cataloghi e divieti sintetici, senza generazione del calendario della prova.
function indice(n) {
  const righe = new Map()
  for (const [i, m] of new Chess().moves().slice(0, n).entries()) {
    righe.set(m, { family: 'famiglia' + i, san: [m], name: m, eco: 'A00', file: 'prova.tsv', line: i + 2 })
  }
  return righe
}
const vuoto = () => ({ famiglie: new Set(), tutte: new Set(), riepilogo: {} })

test('192 aperture riproducibili, sedici famiglie, due estensioni variabili, prefissi separati', () => {
  const idx = indice(17), storico = vuoto()
  storico.famiglie.add('famiglia0')
  const dati = costruisci(idx, storico)
  assert.deepEqual(costruisci(idx, storico), dati)
  const { calendario, separazione } = dati
  assert.equal(calendario.length, 192)
  assert.equal(separazione.usate.length, 16)
  assert(separazione.usate.every(r => r.fonti === 1 && r.linee === 12 && r.secondeAggiunte > 1))
  assert(!separazione.usate.some(r => r.famiglia === 'famiglia0'))
  const radici = new Set(), prefissi = new Set()
  for (const [i, r] of calendario.entries()) {
    assert.deepEqual([r.id, r.coppia, r.bianco, r.nero], [i + 1, i + 1, 'C', 'C'])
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
  assert.equal(radici.size, 192)
  assert.equal(radici.intersection(prefissi).size, 0)
  assert.deepEqual(somma(radici), separazione.radici)
  assert.deepEqual(somma(prefissi), separazione.prefissi)
  for (let i = 0; i < 192; i += 16) {
    assert.equal(new Set(calendario.slice(i, i + 16).map(r => r.famiglia)).size, 16)
  }
})

test('esclusione storica indipendente dai contatori e ripiego bilanciato sotto sedici famiglie', () => {
  const idx = indice(15), storico = vuoto()
  const fen = costruisci(idx, storico).calendario[0].fen
  const k = keys(fen.split(' ').slice(0, 4).join(' ') + ' 4 25').orbit
  storico.tutte.add(k)
  const { calendario, separazione } = costruisci(idx, storico)
  assert.equal(calendario.length, 192)
  assert.equal(separazione.usate.length, 15)
  assert.equal(separazione.usate.filter(r => r.linee === 13).length, 12)
  assert.equal(separazione.usate.filter(r => r.linee === 12).length, 3)
  assert(!calendario.some(r => r.chiave === k))
  assert(separazione.tentativi.at(-1).scarti.storica >= 1)
  assert.throws(() => costruisci(indice(7), vuoto()), /Meno di otto famiglie/)
})

test('lettura dei lotti per ID assoluto e delle continuazioni fino alla posizione finale', () => {
  const b = new Chess(), posizioni = new Set()
  const libro = { id: 129, mosse: [b.move('e4').lan], fen: b.fen() }
  const dopo = b.move('d5'), finale = b.move('exd5')
  const g = { ...libro, replies: [{ ply: 2, move: dopo.lan }, { ply: 3, move: finale.lan }], final: b.fen() }
  const leggi = nome => {
    assert.equal(nome, 'finale/uci/0129.jsonl.gz')
    return JSON.stringify(g) + '\n'
  }
  assert.equal(rigioca(leggi, 'finale/', [libro], 32, posizioni), 2)
  assert.deepEqual(posizioni, new Set([keys(dopo.after).orbit, keys(finale.after).orbit]))
  g.replies[1].ply++
  assert.throws(() => rigioca(leggi, 'finale/', [libro], 32, new Set()))
})

test('inclusione delle due risposte e di una terza mossa dopo l’aggiornamento', () => {
  const fen = new Chess().fen()
  const ramo = mosse => gameFromStart(mosse).board.fen()
  const giocata = { fen: ramo(['e2e4']), seguito: ramo(['e2e4', 'c7c5']) }
  const rivale = { fen: ramo(['d2d4']), seguito: ramo(['d2d4', 'd7d5']) }
  const viste = new Set([fen, giocata.fen, giocata.seguito, rivale.fen, rivale.seguito,
    ramo(['g1f3'])].map(f => keys(f).orbit))
  const dati = {
    'radici.json.gz': [{ id: 1, ply: 1, fen }],
    'confronti.json': [{ giocata, rivale }],
    'cambi.json': [{ id: 1, ply: 1, G2: 'g1f3' }],
    'controllo-finale.json': { rianalisi: somma(viste) }
  }
  const leggi = nome => JSON.stringify(dati[nome])
  assert.deepEqual(analisi(leggi), viste)
  delete rivale.seguito
  assert.throws(() => analisi(leggi))
})
