import assert from 'node:assert/strict'
import { plan, shuffler } from './base.mjs'

export function calendar(sample) {
  const shuffle = shuffler(plan.seeds.order), rows = []
  for (const { budget, go, rounds } of plan.blocks) {
    const pairs = []
    for (const group of ['ordinaria', 'tattica']) {
      for (const turn of ['w', 'b']) {
        const stratum = sample.filter(p => p.group === group && p.turn === turn)
        assert.equal(stratum.length, 100)
        for (const [i, p] of shuffle(stratum).entries())
          pairs.push({ id: p.id, first: Number(i >= 50) })
      }
    }
    const order = shuffle(pairs)
    for (let rep = 1; rep <= rounds; rep++)
      for (const { id, first } of order)
        for (let slot = 1; slot <= 2; slot++)
          rows.push({ id, budget, rep, slot, mode: plan.modes[(first + slot + rep) % 2], go })
  }
  assert.equal(rows.length, 4000)
  return rows
}
