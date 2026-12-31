import assert from 'node:assert/strict'
import { test } from 'node:test'
import { esito } from './statistiche.mjs'

const riga = (id, attivo, fisso, famiglia = 'F' + id) => ({ id, famiglia, attivo, fisso })
const uniforme = (a, b) => Array.from({ length: 8 }, (_, i) => riga(i + 1, a, b))

test('Saldo · intere famiglie di dimensioni diverse e zeri nel denominatore', () => {
  const campione = [...uniforme(0, 0).slice(1), riga(1, 1, -1), riga(9, 1, -1, 'F1')]
  const v = esito(campione, 1.10)
  assert.deepEqual(v, esito(campione.toReversed(), 1.10))
  assert.equal(v.famiglie, 8)
  assert.equal(v.n, 9)
  assert.equal(v.attivo.saldo100, 200 / 9)
  assert.equal(v.attivo.zeri, 7)
  assert.equal(v.fisso.peggiori, 2)
  assert.equal(v.differenza.saldo100, 400 / 9)
  assert.deepEqual(v.differenza.coppie, [[0, 0, 0], [0, 7, 0], [2, 0, 0]])
  // Il numero di copie di F1 è binomiale con n=8, p=1/8.
  // Al rango superiore F1 ricorre tre volte e il campione conta 11 casi.
  assert.deepEqual(v.attivo.ic, [0, 600 / 11])
  assert.deepEqual(v.fisso.ic, [-600 / 11, 0])
  assert.deepEqual(v.differenza.ic, [0, 1200 / 11])
  assert(v.promettente && v.attivo.pareggioPossibile && v.differenza.pareggioPossibile)
})

test('Saldo · stessi sorteggi per entrambe le alternative', () => {
  const righe = [...uniforme(-1, -1).slice(0, 3), ...uniforme(1, 1).slice(3)]
  const v = esito(righe, .95)
  assert(v.attivo.ic[0] < v.attivo.ic[1])
  assert.deepEqual(v.attivo.ic, v.fisso.ic)
  assert.deepEqual(v.differenza.ic, [0, 0])
  assert(v.superaZero && !v.superaFisso && !v.promettente)
})

test('Saldo · soglie strette per le scelte e inclusive per il costo', () => {
  const v = esito(uniforme(1, 0), 1.10)
  assert(v.promettente && !v.attivo.pareggioPossibile)
  assert(!esito(uniforme(1, 0), 1.10000001).promettente)
  assert(!esito(uniforme(0, -1), .8).promettente)
  assert(!esito(uniforme(1, 1), .8).promettente)
})

test('Saldo · niente verdetto su input non appaiati, famiglie insufficienti o tempi errati', () => {
  const righe = uniforme(0, 0)
  assert.throws(() => esito(righe.slice(1), 1))
  assert.throws(() => esito([...righe, riga(9, 1, undefined)], 1))
  assert.throws(() => esito([...righe, riga(9, -2, 0)], 1))
  assert.throws(() => esito(righe, 0))
  assert.throws(() => esito(righe, NaN))
})
