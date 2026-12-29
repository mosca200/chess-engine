import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { hashes, root } from '../build-tools/provenienza.mjs'
import { Chess, environment, json } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { binaries, check, clean, commit, dir, folder, git, now, path, plan, prior, priorDir,
  save, scripts, sealed, text } from './base.mjs'
import { bootstrapPlan } from './statistiche.mjs'

// Il PGN originale è suddiviso senza riscrivere SAN, intestazioni o ID.
// La numerazione locale di fastchess è quella dell'ordine nel singolo libro.
export function calendar(p = plan) {
  assert.deepEqual(p.bootstrap, bootstrapPlan)
  assert.deepEqual(p.families, bootstrapPlan.order)
  assert.equal(p.rounds, 24)
  assert.equal(p.blocks, 6)
  assert.deepEqual(p.instances.map(x => x.instance), [1, 2, 3, 4, 5, 6, 7, 8])
  for (const k of ['stockfish', 'names', 'threads', 'ttBytes', 'options', 'environment', 'families'])
    assert.deepEqual(p[k], prior[k])
  assert.deepEqual(hashes(priorDir, Object.keys(p.source.files)), p.source.files)
  const data = Object.fromEntries(['aperture.json', 'aperture.pgn'].map(f => [f, text(join(priorDir, f))]))
  const book = JSON.parse(data['aperture.json'])
  const games = data['aperture.pgn'].trimEnd().split('\n\n')
  assert.equal(games.length, 192)
  assert.equal(book.length, 96)
  const pg = book.map((row, i) => {
    assert.equal(row.n, i + 1)
    assert.equal(row.block, 1 + Math.floor(i / 16))
    const record = games[2 * i] + '\n\n' + games[2 * i + 1]
    const b = new Chess()
    b.loadPgn(record, { strict: true })
    const tags = b.getHeaders()
    assert.equal(+tags.Round, row.n)
    assert.equal(tags.Family, row.family)
    assert.equal(tags.ECO, row.eco)
    assert.equal(b.fen(), row.fen)
    assert.deepEqual(b.history({ verbose: true }).map(m => m.lan), row.moves)
    assert.equal(keys(row.fen).orbit, row.orbit)
    return record
  })
  assert.equal(pg.join('\n\n') + '\n', data['aperture.pgn'])
  assert.equal(new Set(book.map(row => row.orbit)).size, 96)
  const rows = [], seen = new Set()
  const byGroup = [[1, 2], [4, 3], [5, 6], [8, 7]]
  for (const [group, pair] of byGroup.entries()) {
    const local = book.filter(row => (row.n - 1) % 4 === group)
    const pgn = local.map(row => pg[row.n - 1]).join('\n\n') + '\n'
    for (const [v, instance] of pair.entries()) {
      const current = p.instances[instance - 1]
      const version = ['stabile', 'scudo'][v], id = 'P04-06-' + instance
      assert.equal(current.id, id)
      assert.equal(current.group, group)
      assert.equal(current.version, version)
      assert.deepEqual(current.bin, { andrea: p.bin[version], stockfish: p.bin.stockfish })
      const args = prior.fastchess.args.slice()
      args[args.indexOf('-event') + 1] = id
      args[args.indexOf('-rounds') + 1] = '24'
      assert.deepEqual(current.args, args)
      assert.deepEqual(current.openings, local.map(row => row.n))
      assert.deepEqual(current.blocks, [1, 2, 3, 4, 5, 6])
      for (const block of current.blocks)
        assert.equal(local.filter(row => row.block === block).length, 4)
      data[folder(instance) + '/aperture.pgn'] = pgn
      for (const [i, row] of local.entries()) for (const white of [true, false]) {
        const { block, family, n: opening } = row, localId = 2 * i + (white ? 1 : 2)
        const key = [version, opening, white].join('/')
        assert(!seen.has(key))
        seen.add(key)
        rows.push({ id: 48 * (instance - 1) + localId, instance, version, group, block, family,
          round: i + 1, localId, opening, white })
      }
    }
  }
  assert.equal(seen.size, 384)
  data['calendario.json'] = json(rows.sort((a, b) => a.id - b.id))
  return { book, data }
}

export function verify(freeze = false) {
  const { book, data } = calendar()
  if (freeze) {
    clean()
    assert.equal(git('rev-parse', 'HEAD^'), plan.merge)
    const live = binaries()
    for (const { instance } of plan.instances) mkdirSync(path(folder(instance)))
    for (const [name, content] of Object.entries(data)) save(name, content)
    save('congelamento.json', { head: commit(), time: now(), environment: environment(),
      ...live, scripts: hashes(root, scripts()), files: hashes(dir, sealed) })
  }
  const seal = check(freeze)
  for (const [name, content] of Object.entries(data)) assert.equal(text(path(name)), content, name)
  console.log('Sorgenti', seal.head, 'aperture originali', book.length,
    'istanze', plan.instances.length, 'terne', JSON.parse(data['calendario.json']).length)
  return book
}

if (import.meta.main) {
  const mode = process.argv[2]
  assert(process.argv.length === 3 && ['congela', 'verifica'].includes(mode))
  verify(mode === 'congela')
}
