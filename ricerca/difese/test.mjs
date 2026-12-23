import assert from 'node:assert/strict'
import { calendar, codes, prepare, protocol, verifyBalance } from './piano.mjs'
import { validateLevels } from './protocollo.mjs'

const cases = Array.from({ length: 320 }, (_, i) => ({ id: 'caso-' + i }))
const warmup = [{ id: 'a' }, { id: 'b' }]
const plan = calendar(cases, warmup)
assert.deepEqual(plan, calendar(cases, warmup))
assert.deepEqual([protocol.seed, protocol.bootstrapSeed], [30304, 123456789])
for (const code of codes) {
  const part = plan.misure.filter(t => t.code === code)
  assert.equal(part.length, 1280)
  for (let slot = 1; slot <= 4; slot++) assert.equal(part.filter(t => t.slot === slot).length, 320)
}
const damaged = structuredClone(plan.misure)
const head = damaged.slice(0, 4)
const index = damaged.findIndex(t => t.rep === 2 && t.id === head[0].id)
damaged.splice(index, 4, ...head.map(t => ({ ...t, rep: 2 })))
assert.throws(() => verifyBalance(cases, damaged))
assert.throws(() => verifyBalance(cases, plan.misure.slice(4)))
assert.throws(() => calendar(cases.slice(1), warmup))

// Le prime tre iterazioni sono vincolate ai riferimenti. A d4 i limiti
// possono cambiare, ma devono contenere il punteggio esatto.
const iterations = Array.from({ length: 4 }, (_, i) => ({ move: 'a2a3', lower: 9, upper: 9, nodes: 100 + i }))
const pvs = { iterations, mode: 'PVS' }
const ref = { ...pvs, mode: 'SogliaConferma', code: 'S0', reuse: false }
const row = { ...structuredClone(ref), code: 'S1', reuse: true }
row.iterations[3] = { move: 'a2a3', lower: 8, upper: 10, nodes: 120 }
validateLevels(row, ref, pvs)
assert.throws(() => validateLevels({ ...row, reuse: false }, ref, pvs))
for (const [level, changes] of [[2, { nodes: 90 }], [3, { lower: 10 }], [3, { upper: 8 }], [3, { move: 'b2b3' }]]) {
  const invalid = structuredClone(row)
  Object.assign(invalid.iterations[level], changes)
  assert.throws(() => validateLevels(invalid, ref, pvs))
}
assert.throws(() => validateLevels({ ...row, mode: 'PVS' }, pvs, pvs))
assert.throws(() => prepare('20261223T223835200Z-T03-02'))
console.log('OK · rotazioni, 12 precedenze, prefissi, limiti, controllo PVS e rifiuto di dati alterati')
