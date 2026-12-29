import assert from 'node:assert/strict'
import { test } from 'node:test'
import { llr, limit } from './sprt.mjs'

// Risultati di SPRT::getLLR(stats, true), modello logistic 0/30 con
// fastchess v1.8.3-alpha. SHA-256 del sorgente ufficiale sprt.cpp
// f07fe4c2617a0b13b6b18075401bcfcc2824d07305e8355fa7612978cb7794db.
// Gli ingressi sono conteggi sintetici, indipendenti dai motori.
function verify(counts, expected) {
  const value = llr(counts)
  assert(Math.abs(value - expected) < 1e-11, counts.join(',') + ' LLR ' + value)
  return value
}

test('LLR pentanomiale dal lato del candidato, zeri e cella centrale aggregata', () => {
  verify([1, 0, 0, 0, 0], -0.0902571153804506)
  verify([0, 1, 0, 0, 0], -0.09017112099621417)
  verify([0, 0, 1, 0, 0], -0.08528819294105613)
  verify([0, 0, 0, 1, 0], 0.08268107306046096)
  verify([0, 0, 0, 0, 1], 0.08278065172102027)
  verify([10, 20, 45, 20, 15], 0.0717728094351823)
  verify([0, 0, 320, 0, 0], -28.803045902424408)
})

test('limiti applicati prima di arrotondare come nella stampa dell’arbitro', () => {
  assert.equal(limit, Math.log(19))
  const inside = verify([68, 56, 67, 58, 63], -2.9442330150669145)
  const outside = verify([58, 60, 68, 57, 56], -2.9446152037402102)
  assert.equal(inside.toFixed(2), outside.toFixed(2))
  assert(outside < -limit && -limit < inside)
  assert(verify([8, 11, 20, 14, 27], 2.9393568154094742) < limit)
  assert(verify([44, 29, 48, 41, 67], 2.950078422235955) > limit)
})

test('conteggi malformati rifiutati', () => {
  for (const bad of [[0, 1, 2], [-1, 2, 0, 0, 0], [1, 2, 3, 4, 0.5], [1, 0, NaN, 0, 0]])
    assert.throws(() => llr(bad))
})
