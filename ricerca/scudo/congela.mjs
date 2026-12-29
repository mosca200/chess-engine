import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { hashes, root } from '../build-tools/provenienza.mjs'
import { environment, json } from '../qualita/base.mjs'
import { families, pgn, schedule, seed } from './aperture.mjs'
import { check, clean, commit, dir, folder, git, now, orders, path, plan, save, scripts, sealed, text } from './base.mjs'

export function verify(freeze = false) {
  if (freeze) {
    clean()
    assert.equal(git('rev-parse', 'HEAD^'), plan.mandate)
    assert.deepEqual(environment(), plan.environment)
  }
  assert.equal(plan.openings.seed, seed)
  assert.deepEqual(plan.bootstrap.order, families)
  const { book, excluded, proof, separation } = schedule()
  assert.equal(proof.maximum, 7)
  assert.equal(separation.historicalOverlap, 0)
  assert.deepEqual(separation.collisions, [{ root: 752, other: 753, ply: 20 }])
  const data = { 'calendario.json': orders(), 'aperture.json': book, 'esclusioni.json': excluded,
    'benoni.json': proof, 'separazione.json': separation, 'aperture.pgn': pgn(book) }
  for (const { instance, blocks } of plan.instances) {
    const name = folder(instance)
    const group = book.filter(row => row.instance === instance)
    assert.equal(group.length, 16)
    assert.deepEqual([...new Set(group.map(row => row.block))], blocks)
    if (freeze) mkdirSync(path(name))
    data[name + '/aperture.pgn'] = pgn(group)
  }
  if (freeze) {
    for (const [file, value] of Object.entries(data)) save(file, value)
    save('congelamento.json', { head: commit(), time: now(), environment: environment(),
      bin: plan.bin, fastchess: plan.fastchess.exe, scripts: hashes(root, scripts()), files: hashes(dir, sealed()) })
  }
  const seal = check(freeze)
  for (const [file, value] of Object.entries(data))
    assert.equal(text(path(file)), typeof value === 'string' ? value : json(value), file)
  console.log('Sorgenti', seal.head, 'ricerche', data['calendario.json'].length, 'radici', book.length,
    'ECO esclusi', excluded.codes.length, 'storico', separation.stats.orbits, 'incroci', separation.collisions)
  return book
}

if (import.meta.main) {
  const mode = process.argv[2]
  assert(process.argv.length === 3 && ['congela', 'verifica'].includes(mode))
  verify(mode === 'congela')
}
