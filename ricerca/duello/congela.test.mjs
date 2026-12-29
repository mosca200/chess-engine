import assert from 'node:assert/strict'
import test from 'node:test'
import { plan } from './base.mjs'
import { calendar } from './congela.mjs'

test('Libri identici per gruppo, numerazione originale, locale e abbinamenti', () => {
  const { book, data } = calendar()
  const rows = JSON.parse(data['calendario.json'])
  const books = [1, 2, 3, 4, 5, 6, 7, 8].map(i => data['istanza-' + i + '/aperture.pgn'])
  assert.equal(new Set(books).size, 4)
  for (let i = 0; i < 8; i += 2) assert.equal(books[i], books[i + 1])
  for (const b of book) {
    const four = rows.filter(r => r.opening === b.n)
    assert.equal(four.length, 4)
    for (const r of four) {
      assert.equal(r.round, Math.ceil(b.n / 4))
      assert.equal(r.localId, 2 * r.round - Number(r.white))
      assert.equal(r.id, (r.instance - 1) * 48 + r.localId)
      assert.equal(r.family, b.family)
      assert.equal(r.block, b.block)
    }
    assert.deepEqual(four.map(r => r.version + Number(r.white)).sort(), ['scudo0', 'scudo1', 'stabile0', 'stabile1'])
  }
})

test('Rifiuto di cambio libro, versione, seme o opzione UCI', () => {
  for (const change of [i => { i.openings.reverse() }, i => { i.bin.andrea = plan.bin.scudo },
    i => { i.args[i.args.indexOf('-srand') + 1] = '123' }, i => { i.args[13] = 'option.UCI_Elo=1900' }]) {
    const clone = structuredClone(plan)
    change(clone.instances[0])
    assert.throws(() => calendar(clone), assert.AssertionError)
  }
})
