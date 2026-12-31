import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { root, sha } from '../auto01/comune.mjs'
import { apri, canonico, decidi, equivalenti, popola, soglie } from './alberi.mjs'

// Solo scacchiere costruite qui. Nessuna lettura del campione o degli esiti.
const scacchiere = [
  '4k3/8/2p2b2/3N4/2P2P2/8/8/4K3',
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
  '4k3/1pp3pp/2p2b2/3N4/2P2P2/1P4Q1/6PP/4K3',
  '2r1k2r/1pp3pp/2pq1b2/3Np3/2P1PP2/1PB2N2/5PPP/R3K2R'
]
const bianco = scacchiere[0] + ' w - - 1 11'
const nero = scacchiere[0] + ' b - - 1 11'
const campione = scacchiere.flatMap(b => ['w', 'b'].flatMap(turno =>
  [6, 11, 17, 25, 33, 41, 49, 65].flatMap((m, i) => [0, 131072, 262144, 524288].map(credito =>
    ({fen: [b, turno, '-', '-', i, m].join(' '), credito})))))
const A = {id: 'A', albero: 'A'}
const albero = ['credito', 131071, ['saldo', -1, 'S', 'A'], ['semimosse', 20, 'C', 'S']]

test('segnali al tratto, inclusione della soglia e cambio di modalità con il saldo', () => {
  for (const [s, q] of Object.entries({centro: 5, saldo: 1, pedoni: 6, pezzi: 2, donne: 0, stasi: 1, semimosse: 20, credito: 0}))
    assert.equal(decidi([s, q, 'A', 'S'], bianco, 0), 'A')
  for (const [s, q] of Object.entries({centro: 3, saldo: 0, stasi: 0, credito: 0}))
    assert.equal(decidi([s, q, 'A', 'S'], bianco, 1), 'S')
  assert.equal(decidi(albero, bianco, 131071), 'A')
  assert.equal(decidi(albero, nero, 131071), 'S')
  assert.equal(decidi(albero, bianco, 131072), 'C')
  assert.equal(decidi(albero, nero, 131072), 'S')
  assert.throws(() => decidi(albero, nero, -1))
})

test('grammatica, riduzioni ricorsive e confronto fra ordinamenti diversi', () => {
  for (const t of ['X', ['famiglia', 1, 'C', 'A'], ['credito', 1, 'C', 'A'], ['stasi', 0, 'A'],
    ['credito', 0, 'C', albero], ['stasi', 0, 'C', albero]]) assert.throws(() => canonico(t))
  assert.equal(canonico(['credito', 0, ['saldo', 0, 'A', 'A'], 'A']), 'A')
  const a = ['credito', 0, ['saldo', 0, 'A', 'C'], 'C']
  const b = ['saldo', 0, ['credito', 0, 'A', 'C'], 'C']
  assert(equivalenti(a, b))
  assert(!equivalenti(a, ['saldo', -1, ['credito', 0, 'A', 'C'], 'C']))
  assert(!equivalenti('C', 'S'))
  assert(equivalenti('A', 'A'))
})

test('tre generazioni ripetibili, controllo indipendente e vincoli di diversità comuni', () => {
  const comune = popola(1, 'ER', A, campione)
  assert.equal(comune.seme, 18011)
  const tipi = new Set(), estrazioniR = new Map()
  function controlla(gruppo, base) {
    const {generazione, percorso, strategie, n, scarti, tentativi} = gruppo
    assert.deepEqual(gruppo, popola(generazione, percorso, base, campione.map(x => ({...x, id: 'ignorato'}))))
    assert.equal(strategie[0].id, base.id)
    assert.deepEqual(strategie[0].albero, base.albero)
    assert.equal(n, campione.length)
    assert.equal(Object.values(scarti).reduce((a, b) => a + b, 0) + 4, tentativi)
    assert.equal(new Set(strategie.map(s => s.id)).size, 5)
    assert.equal(new Set(strategie.map(s => s.impronta)).size, 5)
    const risposte = strategie.map(s => campione.map(({fen, credito}) => decidi(s.albero, fen, credito)).join(''))
    for (const [i, s] of strategie.entries()) {
      assert.equal(s.impronta, sha(risposte[i]))
      for (const m of ['A', 'C', 'S']) assert.equal(s.frequenze[m], risposte[i].split(m).length - 1)
      if (!i) continue
      assert.equal(s.cambi, s.distanze[base.id])
      assert(s.dimensione >= 1 && s.dimensione <= 3)
      assert.equal(Object.keys(s.foglie).length, s.dimensione + 1)
      assert(Math.min(...Object.values(s.foglie)) * 50 >= n)
      assert(Math.max(...Object.values(s.frequenze)) * 10 <= 9*n)
      assert.equal(s.tipo === 'nuova', percorso !== 'E')
      if (percorso === 'E') {
        const copia = {radice: structuredClone(base.albero)}
        let genitore = copia, chiave = 'radice'
        for (const lato of s.via) {
          genitore = genitore[chiave]
          chiave = lato === 'V' ? 2 : 3
        }
        const prima = genitore[chiave]
        if (s.tipo === 'foglia') assert(typeof prima === 'string' && typeof s.nuovo === 'string')
        if (s.tipo === 'decisione') assert.deepEqual(prima.slice(2), s.nuovo.slice(2))
        if (s.tipo === 'sottoalbero' && Array.isArray(base.albero)) assert(s.via.length > 0)
        genitore[chiave] = s.nuovo
        assert.deepEqual(canonico(copia.radice), s.albero)
      } else if (percorso === 'R') {
        // A parità di numero di estrazione, il controllo propone lo stesso albero anche cambiando genitore.
        const chiave = generazione + '/' + s.tentativo
        if (estrazioniR.has(chiave)) assert.deepEqual(s.albero, estrazioniR.get(chiave))
        else estrazioniR.set(chiave, s.albero)
        assert(!Object.hasOwn(s, 'via') && !Object.hasOwn(s, 'nuovo'))
      }
      tipi.add(s.tipo)
      for (let j = 0; j < i; j++) {
        assert(!equivalenti(s.albero, strategie[j].albero))
        const d = [...risposte[i]].filter((m, k) => m !== risposte[j][k]).length
        assert.equal(s.distanze[strategie[j].id], d)
        assert(d * 20 >= n)
      }
    }
  }
  controlla(comune, A)
  for (const percorso of ['E', 'R']) {
    for (const base of comune.strategie) {
      const due = popola(2, percorso, base, campione)
      controlla(due, base)
      const scelta = due.strategie[2]
      controlla(popola(3, percorso, scelta, campione), scelta)
    }
  }
  assert.deepEqual(tipi, new Set(['nuova', 'decisione', 'foglia', 'sottoalbero']))
})

const skip = !existsSync(join(root, 'build/interprete.exe'))
test('C++20 e riferimento JS concordano sulle soglie e su dodici richieste concorrenti', {skip}, async () => {
  const banco = await apri()
  try {
    const richieste = ['A', 'C', 'S', albero].map(t => [t, bianco, 0])
    for (const [s, tagli] of Object.entries(soglie)) for (const q of tagli) {
      for (const {fen, credito} of campione.filter((_, i) => i % 23 === 0))
        richieste.push([[s, q, 'A', 'S'], fen, credito])
      if (s === 'credito') for (const credito of [q, q+1]) richieste.push([[s, q, 'S', 'C'], nero, credito])
    }
    for (const {fen, credito} of campione) richieste.push([albero, fen, credito])
    for (let i = 0; i < richieste.length; i += 12) {
      const lotto = richieste.slice(i, i + 12)
      const scelte = await Promise.all(lotto.map(x => banco.decidi(...x)))
      assert.deepEqual(scelte, lotto.map(x => decidi(...x)))
    }
  } finally {
    await banco.close()
  }
  await assert.rejects(banco.decidi(albero, nero, 0))
})

test('errore del processo invalida la coda senza trasformarlo in una scelta', {skip}, async () => {
  const banco = await apri()
  const esiti = await Promise.allSettled([banco.decidi('C', 'invalida', 0), banco.decidi('A', nero, 0)])
  assert(esiti.every(r => r.status === 'rejected'))
  await assert.rejects(banco.close())
})
