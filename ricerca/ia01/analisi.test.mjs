import assert from 'node:assert/strict'
import test from 'node:test'
import { sintesi } from './analisi.mjs'
const modo = allarme => ({ nodi: 100, ns: 1000, cambio: false, ordinamento: 80, persi: 0, allarme })
function r(id, ply, f, p, forzanti = 'matto', esito = 'difesa') {
  return { id, ply, F: modo(f), P: modo(p), A: 'g1f3', giocata: 'g1f3',
    finale: { kind: 'cp', value: -50 }, giudizio: { esito, forzanti } }
}
test('una partita vale una volta anche se guadagna una seconda radice', () => {
  const rows = [r(39, 3, true, true), r(39, 7, false, true, 'escluso'), r(42, 4, false, true, 'ignoto')]
  const dati = () => sintesi(rows, [], [], [])
  assert.deepEqual(dati().totale.guadagni, [42])
  assert.deepEqual(dati().totale.necessarie, ['39/7'])
  assert.deepEqual(dati().P.fasce, { '>=-50': 3 })
  assert.equal(dati().seguito, false)
  rows.at(-1).giudizio.forzanti = 'escluso'
  assert.equal(dati().seguito, true)
  rows.at(-1).giudizio.esito = 'ignoto'
  assert.equal(dati().seguito, false)
})
test('confronto appaiato, soglia sui nodi e astensioni a zero', () => {
  const rows = [r(10, 4, true, false), r(127, 3, false, true, 'escluso'),
    r(239, 5, false, true, 'escluso'), r(338, 6, false, false)]
  rows[3].astensione = 'mossa unica'
  for (const m of ['F', 'P']) rows[3][m] = { ...modo(false), nodi: 0, ns: 0, ordinamento: 0 }
  const dati = () => sintesi(rows, [], [], [])
  assert.equal(dati().seguito, true)
  assert.equal(dati().guadagniSoloNoti, true)
  assert.deepEqual(dati().totale.perdite, [10])
  assert.equal(dati().P.media, 75)
  rows[0].P.nodi = rows[1].P.nodi = 16384
  assert.equal(dati().seguito, false)
})