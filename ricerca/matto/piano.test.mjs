import assert from 'node:assert/strict'
import test from 'node:test'
import { rootState } from '../qualita/base.mjs'
import { withinBudget } from '../passati/diagnosi.mjs'
import { calendar, sample } from './costo.mjs'
import { cases, caseCalendar } from './casi.mjs'
import { plan, schedule } from './base.mjs'

test('storie complete e budget del confronto esterno', () => {
  const roots = cases()
  assert.deepEqual(roots.map(r => [r.game, r.moves.length, r.original.nodes, r.original.extraNodes]),
    [[4, 29, 64233, 56360], [122, 55, 61220, 50137], [129, 44, 70471, 66024]])
  for (const r of roots) assert(rootState(r).legal.includes(r.original.bestmove))
  const rows = caseCalendar()
  for (const [i, k] of rows.entries()) {
    assert.equal(k.role, plan.roles[((i >> 1) + i) % 2])
    if (i % 2) assert.equal(k.go, rows[i - 1].go)
  }
  for (const r of roots) assert.equal(rows.filter(k => k.id === r.id && k.go === r.original.go).length, 6)
})

test('ordine appaiato e invertito su tutte le radici di sviluppo', () => {
  const list = schedule()
  assert.equal(list.length, 3234)
  assert.deepEqual(list.slice(4, 34), caseCalendar())
  assert.deepEqual(list.slice(34), calendar())
  for (const go of plan.blocks) {
    const rows = list.slice(34).filter(k => k.go === go)
    for (const r of sample) {
      const pair = rows.filter(k => k.id === r.id)
      assert.deepEqual(pair.map(k => [k.rep, k.slot]), [[1, 1], [1, 2], [2, 1], [2, 2]])
      assert.deepEqual(pair.slice(0, 2).map(k => k.role).sort(), plan.roles.toSorted())
      assert.deepEqual(pair.slice(0, 2).map(k => k.role), pair.slice(2).reverse().map(k => k.role))
    }
  }
})

test('il costo del 10% esatto passa, un nanosecondo in più no', () => {
  assert(withinBudget(40000000000, 44000000000))
  assert(!withinBudget(40000000000, 44000000001))
})
