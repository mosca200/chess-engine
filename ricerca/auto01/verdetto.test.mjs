import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { verdetto } from './verdetto.mjs'

// Risultati esclusivamente sintetici sul calendario preregistrato.
const piano = nome => JSON.parse(readFileSync(new URL('../runs/AUTO-01/' + nome + '.json', import.meta.url)))
const primo = piano('sviluppo'), secondo = piano('finali')
const nomi = arr => [...new Set(arr.map(r => r.famiglia))].sort()
const iniziali = [32, 3, 7, 8, 7, 30, 17, 11]
const finali = [0, 5, 7, 9, 10, 14, 12, 16, 2, 15, 4, 0, 9, 6, 16, 15]
const costo = { G1: 1100, C: 1000, G2: 1100, R: 1200 }

function sintetiche(G1 = finali, C = finali, R = finali) {
  function esiti(righe, vettori) {
    const famiglie = nomi(righe), usati = new Map()
    return righe.map(r => {
      const k = r.famiglia + '/' + r.avversario, indice = famiglie.indexOf(r.famiglia)
      const n = usati.get(k) ?? 0
      usati.set(k, n + 2)
      const punti = vettori[r.avversario][indice] - n
      const result = punti === 1 ? '1/2-1/2' : (punti >= 2) === (r.id % 2 === 1) ? '1-0' : '0-1'
      return { ...r, result }
    })
  }
  return [esiti(primo, { C: iniziali }), esiti(secondo, { G1, C, R })]
}

test('quattro serie, punteggi per colore, 64 coppie e bootstrap riproducibile', () => {
  const x = verdetto(...sintetiche(), costo, 0)
  const { v, p, s, punti, percentuale, bianco, nero, famiglie } = x.G1
  assert.deepEqual([v, p, s, punti, percentuale], [67, 6, 55, 70, 100 * 70 / 128])
  assert.equal(bianco.n, 64)
  assert.equal(nero.n, 64)
  assert.equal(bianco.punti + nero.punti, punti)
  assert.equal(famiglie.length, 16)
  assert.deepEqual(famiglie.flatMap(f => f.coppie.map(p => p.coppia)).sort((a, b) => a - b),
    Array.from({ length: 64 }, (_, i) => i + 1))
  assert.deepEqual(x.C.bootstrap, x.G1.bootstrap)
  assert.deepEqual(x.R.bootstrap, x.G1.bootstrap)
  // Vettori indipendenti calcolati con aritmetica BigInt modulo 2^32.
  for (const [serie, totali, limiti, impronta] of [
    [x.sviluppo, iniziali, [61, 176], 'ff40aa79b26f9145b839ec1ca0165c879bb0c2be07fedf4544cdb2987d606a13'],
    [x.G1, finali, [97, 182], '004af317f93ad945f78b8aba28a5e6d330b07cb65175bfb80172c1158c4ef61c']
  ]) {
    const b = serie.bootstrap
    assert.deepEqual([b.seme, b.estrazioni, b.repliche, b.ranghi], [11050, totali.length, 10000, [250, 9750]])
    assert.deepEqual(b.mezziPunti, totali)
    assert.deepEqual(b.limiti, limiti)
    assert.deepEqual(serie.ic, limiti.map(n => 100 * n / 256))
    assert.equal(createHash('sha256').update(JSON.stringify(b.istogramma)).digest('hex'), impronta)
  }
})

test('criterio di conservazione, margine di costo incluso e parità esclusa', () => {
  const pari = Array(16).fill(8)
  const x = verdetto(...sintetiche(), costo, 0)
  assert.equal(x.costoRelativo, 0.1)
  assert(x.candidato && !x.selezione)
  assert.equal(verdetto(...sintetiche(), { ...costo, G2: 1101 }, 0).candidato, false)
  assert.equal(verdetto(...sintetiche(pari), costo, 0).candidato, false)
  assert.equal(verdetto(...sintetiche(finali, pari), costo, 0).candidato, false)
  assert.equal(verdetto(...sintetiche(), costo, 1).candidato, false)
})

test('selezione autonoma distinta dal progresso, IC degenere e limite al 50%', () => {
  const mix = (a, b) => [...Array(8).fill(a), ...Array(8).fill(b)]
  const risultato = (R, n = 0) => verdetto(...sintetiche(Array(16).fill(4), finali, R), costo, n)
  const x = risultato(mix(16, 8))
  assert(!x.candidato && x.selezione)
  assert.deepEqual(x.R.ic, [62.5, 87.5])
  assert.equal(risultato(mix(16, 8), 1).selezione, false)
  for (const [totali, ic] of [[mix(14, 6), [50, 75]], [mix(16, 16), [100, 100]]]) {
    const r = risultato(totali)
    assert.deepEqual(r.R.ic, ic)
    assert.equal(r.selezione, false)
  }
})

test('rifiuta dati incompleti, aperture discordanti e confronti disallineati', () => {
  const [a, b] = sintetiche()
  for (const patch of [{ result: '*' }, { coppia: 0 }, { chiave: '?' }, { mosse: [] },
    { avversario: 'C' }, { bianco: 'C' }, { id: 1 }, { famiglia: 'altro' }])
    assert.throws(() => verdetto(a, b.with(1, { ...b[1], ...patch }), costo, 0))
  assert.throws(() => verdetto(a.slice(1), b, costo, 0))
  assert.throws(() => verdetto(a, b, { ...costo, C: 0 }, 0))
  assert.throws(() => verdetto(a, b, costo, -1))
})
