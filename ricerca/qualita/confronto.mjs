import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { positionData } from '../banco/piano.mjs'
import { calendar } from './calendario.mjs'
import { child, digests, file, plan, read, rootState } from './base.mjs'
import { session } from './uci.mjs'

export function frozen() {
  const { hashes } = read('congelamento.json')
  assert.deepEqual(hashes, digests(['piano.json', 'build.json', 'preparazione.json',
    'preparazione.jsonl.gz', 'campione.json', 'esclusioni.json', 'calendario.json']))
  assert.equal(read('build.json').artifacts['build/motore.exe'], plan.sha256)
  const sample = read('campione.json')
  const rows = read('calendario.json')
  assert.deepEqual(rows, calendar(sample))
  assert.equal(new Set(sample.map(p => p.game)).size, 400)
  const index = new Map(sample.map(p => [p.id, { root: p, state: rootState(p), pairs: [], children: new Map() }]))
  assert.equal(index.size, 400)
  return { index, rows }
}

async function warm(search, modes) {
  for (const [i, position] of plan.warmup.entries()) {
    const data = positionData(position)
    assert(!data.terminal)
    for (const mode of modes)
      await search({ warm: i, mode }, { ...data, terminal: null, claim: false, history: new Map() }, mode, plan.warmGo)
  }
}

export function proposals(pairs, free) {
  const different = new Set([free.bestmove])
  for (const pair of pairs) for (const mode of plan.modes) different.add(pair[mode].bestmove)
  assert(different.size + 1 <= plan.judge.limit, 'Troppe richieste per radice')
  return [...different].sort()
}

export async function collect(exe) {
  const { index, rows } = frozen()
  if (exe) assert(!existsSync(file('misure.jsonl.gz')) && !existsSync(file('giudice.jsonl.gz')))
  await session('misure', exe, async search => {
    await warm(search, plan.modes)
    for (let i = 0; i < rows.length; i += 2) {
      const first = rows[i], item = index.get(first.id)
      const pair = { budget: first.budget, rep: first.rep }
      for (const row of [first, rows[i + 1]]) {
        assert(row.id === first.id && row.budget === pair.budget && row.rep === pair.rep && !pair[row.mode])
        pair[row.mode] = await search(row, item.state, row.mode, row.go)
      }
      item.pairs.push(pair)
      if (exe && (i + 2) % 200 === 0) console.log(new Date().toISOString(), first.budget, i + 2, '/', rows.length)
    }
  })
  const { mode, go } = plan.judge
  await session('giudice', exe, async search => {
    await warm(search, [mode])
    let count = 0, calls = 0
    for (const id of [...index.keys()].sort()) {
      const item = index.get(id)
      assert.equal(item.pairs.length, 5)
      item.free = await search({ id, forced: null }, item.state, mode, go)
      for (const forced of proposals(item.pairs, item.free)) {
        const after = child(item.state, forced)
        const result = await search({ id, forced }, after, mode, go)
        item.children.set(forced, result)
      }
      calls += 1 + item.children.size
      if (exe && ++count % 20 === 0) console.log(new Date().toISOString(), 'giudice', count, '/ 400, ricerche', calls)
    }
  })
  return index
}

if (import.meta.main) {
  assert(process.argv.length === 3 && process.argv[2], 'Indicare il motore per la sola acquisizione')
  await collect(process.argv[2])
}
