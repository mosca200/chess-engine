import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catalog } from '../conferma/aperture.mjs'
import { exclusions, prefixes } from './eco.mjs'

test('ogni prefisso ECO dalla prima mossa, anche oltre una lacuna del catalogo', () => {
  const index = catalog()
  const san = 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'.split(' ')
  assert.deepEqual(prefixes(index, san).map(r => r.eco),
    ['B00', 'B20', 'B27', 'B50', 'B50', 'B50', 'B54', 'B90'])
  assert.deepEqual(prefixes(index, ['a3', ...san]), prefixes(index, ['a3']))
})

test('ECO storici, comprese le riserve, le linee mai giocate e le continuazioni reali', () => {
  const { codes, sources, first } = exclusions()
  assert.equal(sources.length, 14)
  assert.equal(sources.reduce((n, s) => n + s.sequences, 0), 7957)
  assert(sources.every(s => s.recognized === s.sequences))
  assert.equal(codes.length, 174)
  assert.deepEqual(codes, [...new Set(sources.flatMap(s => s.codes))].sort())
  assert.deepEqual(Object.keys(first), codes)
  const rows = new Map([...catalog().values()].map(r => [r.file + '/' + r.line, r]))
  for (const code of codes) {
    const hit = first[code]
    const row = rows.get(hit.catalog + '/' + hit.line)
    assert.equal(row.eco, code)
    assert.equal(row.pgn, hit.prefix)
  }
  function only(suffix) {
    const other = new Set(sources.filter(s => !s.file.endsWith(suffix)).flatMap(s => s.codes))
    return codes.filter(c => !other.has(c))
  }
  assert.deepEqual(only('P02-02/piano.json'), ['B40', 'C29', 'C35', 'E46'])
  assert.deepEqual(only('P04-02/aperture.pgn'), ['A42', 'A49', 'A55', 'D02', 'D04'])
  assert.deepEqual(only('P02-06/partite.pgn'), ['C06'])
  assert.equal(first.C06.sequence, 43)
})
