import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex')
export const modes = ['AlphaBeta', 'PVS', 'Soglia']
export const seed = 20261223
export const bootstrapSeed = 123456789
export const command = budget => 'go ' + (budget[0] === 'n' ? 'nodes ' : 'movetime ') + budget.slice(1)
export const warmup = [
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'
]

// Dei registri del pilota si usano esclusivamente i quattro campi autorizzati.
export function sample() {
  const sources = {}
  const cases = ['breve', 'lunga'].flatMap(group => {
    const file = 'sfida-' + group + '-4096.jsonl.gz'
    const path = join(root, '..', 'laboratorio', 'risultati', file)
    sources[file] = hash(path)
    const lines = gunzipSync(readFileSync(path)).toString().trim().split('\n')
    assert.equal(lines.length, 160)
    return lines.map(line => {
      const { id, fen, length, reference } = JSON.parse(line)
      return { id, fen, length, reference, group }
    })
  })
  assert.equal(new Set(cases.map(p => p.id)).size, cases.length)
  return { cases, sources }
}

// Fisher-Yates con xorshift32. La permutazione di base di ciascuna FEN
// viene ruotata di un posto a ogni replica, separatamente per budget.
export function schedule(cases, state = seed) {
  function shuffle(list) {
    const a = [...list]
    for (let i = a.length - 1; i > 0; i--) {
      state ^= state << 13
      state ^= state >>> 17
      state ^= state << 5
      const j = Math.floor((state >>> 0) * (i + 1) / 2 ** 32)
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  const plan = []
  const base = new Map(cases.map(p => [p.id, shuffle(modes)]))
  for (let pass = 0; pass <= 3; pass++) {
    for (const [i, { id }] of shuffle(cases).entries()) {
      const budgets = pass ? ['t50', 't200'] : ['n1024', 'n4096']
      if ((i + pass) % 2) budgets.reverse()
      for (const budget of budgets) {
        const offset = Math.max(0, pass - 1) + Number(budget === 'n4096' || budget === 't200')
        for (let j = 0; j < 3; j++) {
          const mode = base.get(id)[(j + offset) % 3]
          plan.push({ id, budget, rep: pass || 1, slot: j + 1, mode })
        }
      }
    }
  }
  return plan
}
