import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { root, sha } from '../pilota/archivio.mjs'
import { apri, decidi } from '../auto08/alberi.mjs'
import { conta, estrai, sequenzeR34, verificaR34 } from './strategie.mjs'

// Il test usa soltanto dati costruiti qui, mai prepara() o gli archivi di gioco.
const albero = ['stasi', 3, 'A', 'C']
const fen = (stasi, turno) => '4k3/8/2p2b2/3N4/2P2P2/8/8/4K3 ' + turno + ' - - ' + stasi + ' 99'
const casi = Array.from({length: 101}, (_, i) => i).concat(1e9).flatMap(stasi =>
  ['w', 'b'].flatMap(turno => [0, 262143, 262144, 524288].map(credito =>
    ({argomenti: [albero, fen(stasi, turno), credito], tipo: stasi <= 3 ? 'A' : 'C'}))))

test('R34 sceglie A da 0 a 3 incluse, altrimenti C, per entrambi i colori e saldi diversi', () => {
  for (const {argomenti, tipo} of casi) assert.equal(decidi(...argomenti), tipo)
})

const skip = !existsSync(join(root, 'build/interprete.exe'))
test('interprete C++ di AUTO-08 e controllo JS concordano anche con dodici richieste', {skip}, async () => {
  const processo = await apri()
  try {
    for (let i = 0; i < casi.length; i += 12) {
      const gruppo = casi.slice(i, i + 12)
      const risposte = await Promise.all(gruppo.map(x => processo.decidi(...x.argomenti)))
      assert.deepEqual(risposte, gruppo.map(x => decidi(...x.argomenti)))
    }
  } finally { await processo.close() }
})

function archivio() {
  const dati = {'finalisti.json': {R: {id: 'R34', albero}}}
  let base = {id: 'A', albero: 'A'}
  for (const [generazione, percorso, seme, id, t] of [
    [1, 'ER', 18011, 'A', 'A'], [2, 'R', 18032, 'R24', ['centro', 3, 'C', 'S']], [3, 'R', 18033, 'R34', albero]
  ]) {
    const dir = 'gen' + generazione + '/'
    const strategie = [{...base, tipo: 'genitore'}, {}, {}, {}, {id, albero: t, tipo: 'nuova'}]
    dati[dir + 'popolazione.json'] = {[percorso]: {generazione, percorso, seme, genitore: base.id, strategie}}
    dati[dir + 'strategie.json'] = {strategie: {[id]: t}, fonti: {[id]: id}}
    base = {id, albero: t}
    dati[dir + 'selezione.json'] = {classifiche: {[percorso]: {vincitore: id}}, vincitori: {R: base}}
  }
  return dati
}

test('la selezione richiede continuità del percorso, identità dell’albero e origine nuova', () => {
  const dati = archivio()
  const leggi = nome => structuredClone(dati[nome])
  const v = verificaR34(leggi)
  assert.deepEqual(v.albero, albero)
  assert.deepEqual(v.genealogia.map(x => x.id), ['A', 'R24', 'R34'])
  for (const [nome, modifica] of [
    ['gen2/popolazione.json', d => { d.R.genitore = 'E22' }],
    ['gen3/popolazione.json', d => { d.R.strategie[4].tipo = 'foglia' }],
    ['gen3/strategie.json', d => { d.strategie.R34[1] = 1 }],
    ['gen3/selezione.json', d => { d.vincitori.R.albero[1] = 7 }],
    ['finalisti.json', d => { d.R.albero[3] = 'S' }]
  ]) assert.throws(() => verificaR34(file => {
    const d = leggi(file)
    if (file === nome) modifica(d)
    return d
  }))
})

test('in gen3 entrano solo i turni propri in ordine, una coppia per apertura, senza esiti', () => {
  const politica = sha(JSON.stringify(albero))
  const partite = [{chi: 'R24'}]
  for (let apertura = 1; apertura <= 24; apertura++) for (const bianco of ['R34', 'C']) {
    const nero = bianco === 'C' ? 'R34' : 'C'
    const mosse = Array(apertura % 2 + 8).fill('libro')
    const replies = []
    for (const stasi of [2, 4, 3]) for (let i = 0; i < 2; i++) {
      const muoveBianco = (mosse.length + replies.length) % 2 === 0
      const engine = muoveBianco ? bianco : nero
      replies.push(engine === 'R34' ? {engine, politica, fen: fen(stasi, muoveBianco ? 'w' : 'b'),
        creditoPrima: 0, tipo: stasi === 4 ? 'C' : 'A'} : {engine, tipo: 'C'})
    }
    partite.push({fase: 'gen3', chi: 'R34', apertura, bianco, nero, mosse, replies,
      get result() { throw Error('Vietato usare gli esiti') }})
  }
  const sequenze = sequenzeR34(partite, albero)
  assert.equal(sequenze.length, 48)
  assert(sequenze.every(s => s.join('') === 'ACA'))
  assert.throws(() => sequenzeR34(partite.slice(0, -1), albero))
  assert.throws(() => sequenzeR34([...partite, partite.at(-1)], albero))
  partite[1].replies.find(q => q.engine === 'R34').tipo = 'C'
  assert.throws(() => sequenzeR34(partite, albero))
})

test('il turno di arrivo decide la fascia, la partita nuova azzera la memoria', () => {
  const t = conta(['A'.repeat(20) + 'C'.repeat(20) + 'A'.repeat(20) + 'C'.repeat(5),
    'C'.repeat(20) + 'A'.repeat(20) + 'C'.repeat(20) + 'A'.repeat(5)])
  assert.deepEqual([t.partite, t.turni, t.A, t.C, t.cambi], [2, 130, 65, 65, 6])
  assert.deepEqual(t.righe.map(r => [r.fascia, r.precedente, r.A, r.C]), [
    ['1', null, 1, 1], ['2-20', 'A', 19, 0], ['2-20', 'C', 0, 19],
    ['21-40', 'A', 19, 1], ['21-40', 'C', 1, 19],
    ['41-60', 'A', 19, 1], ['41-60', 'C', 1, 19],
    ['61+', 'A', 4, 1], ['61+', 'C', 1, 4]
  ])
  assert.throws(() => conta(['AS']))
  assert.throws(() => { t.righe[1].A++ })
})

test('vettori di riferimento, soglia esatta, esclusione delle coordinate impossibili', () => {
  const t = conta(['A'.repeat(65), 'C'.repeat(65)])
  const u48 = 52706432938727
  assert.deepEqual(estrai(t, 1, 'bianco', 1, null),
    {tipo: 'A', apertura: 1, colore: 'bianco', turno: 1, precedente: null, fascia: '1', u48, A: 1, totale: 2})
  assert.deepEqual(estrai(t, 144, 'nero', 61, 'C'),
    {tipo: 'C', apertura: 144, colore: 'nero', turno: 61, precedente: 'C', fascia: '61+', u48: 140473508427141, A: 0, totale: 5})
  const altra = estrai(t, 144, 'nero', 61, 'A')
  assert.deepEqual([altra.tipo, altra.u48], ['A', 140473508427141])
  const soglia = structuredClone(t)
  for (const A of [u48, u48 + 1]) {
    Object.assign(soglia.righe[0], {A, C: 2**48 - A})
    assert.equal(estrai(soglia, 1, 'bianco', 1, null).tipo, A === u48 ? 'C' : 'A')
  }
  for (const arg of [[0, 'bianco', 1, null], [145, 'nero', 2, 'A'], [1, 'w', 1, null],
    [1, 'nero', 0, null], [1, 'nero', 1, 'A'], [1, 'nero', 2, null], [1, 'nero', 2, 'S']])
    assert.throws(() => estrai(t, ...arg))
})

test('288 flussi distinti, stessi prefissi e ripresa esatta anche invertendo l’ordine', () => {
  const t = conta(['AACC'.repeat(20), 'CAAC'.repeat(20)])
  function completa(apertura, colore, n, traccia = []) {
    while (traccia.length < n)
      traccia.push(estrai(t, apertura, colore, traccia.length + 1, traccia.at(-1)?.tipo ?? null))
    return traccia
  }
  const flussi = [], estrazioni = new Set()
  for (let a = 1; a <= 144; a++) for (const c of ['bianco', 'nero']) {
    const traccia = completa(a, c, 82)
    estrazioni.add(traccia[0].u48)
    flussi.push({a, c, traccia})
  }
  assert.equal(estrazioni.size, 288)
  for (const {a, c, traccia} of flussi.reverse()) {
    const prime = completa(a, c, 37)
    assert.deepEqual(prime, traccia.slice(0, 37))
    assert.deepEqual(completa(a, c, 82, JSON.parse(JSON.stringify(prime))), traccia)
  }
})
