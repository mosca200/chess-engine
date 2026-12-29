import assert from 'node:assert/strict'
import { check, path, plan, read, sample, save, text } from '../../limiti/base.mjs'
import { child, records, rootState } from '../../qualita/base.mjs'
import { validate } from '../../qualita/uci.mjs'
import { hash } from '../../build-tools/provenienza.mjs'

// Riscontro supplementare dopo la misura. Si rilegge soltanto un livello
// già presente nei log AlphaBeta, distinto dalla stima più profonda.
// Tutti i figli effettivi hanno un valore ordinario al livello richiesto.
const mode = process.argv[2]
assert(process.argv.length === 3 && ['salva', 'verifica'].includes(mode))
check()
const meta = read('giudice.json')
assert.equal(hash(path('giudice.jsonl.gz')), meta.hash)
const answers = records(path('giudice.jsonl.gz'))
const changed = read('cambi.json')
assert.equal(answers.length, changed.length * 2)
const output = ['id,livello,mossa,ruolo,limite_inferiore,valore_AlphaBeta,limite_superiore,risposte']
let count = 0
for (const row of changed) {
  const state = rootState(sample.find(p => p.id === row.id))
  const values = []
  for (const role of ['a', 'b']) {
    const move = row[role], c = child(state, move)
    const entries = answers.filter(x => x.key.id === row.id && x.key.move === move)
    assert.equal(entries.length, 1)
    const [{ key, req, raw }] = entries
    assert.equal(key.role, 'stabile')
    assert.equal(req.position, c.position)
    assert.equal(req.go, plan.judge.go)
    const reply = validate(c, 'AlphaBeta', req.go, raw)
    assert(!reply.terminal && !reply.claim)
    const level = reply.levels[row.depth - 1]
    assert.equal(level.depth + 1, row.proof.depth)
    assert.equal(level.lower, level.upper)
    assert(Math.abs(level.lower) <= 28000)
    const value = -level.lower
    const limit = row.proof[role]
    assert.equal(limit.move, move)
    assert(limit.lower <= value && value <= limit.upper)
    for (const p of limit.proofs) {
      if (p.value <= p.alpha) assert(value <= p.value)
      else if (p.value >= p.beta) assert(value >= p.value)
      else assert(value === p.value)
      count++
    }
    output.push([row.id, row.proof.depth, move, role, limit.lower, value, limit.upper, limit.proofs.length].join(','))
    values.push(value)
  }
  assert(values[1] > values[0])
}
const csv = output.join('\n') + '\n'
if (mode === 'salva') save('riscontro.csv', csv)
assert.equal(text('riscontro.csv'), csv)
console.log('Livello d+1, cambi confermati', changed.length, 'figli', answers.length,
  'risposte compatibili', count, 'nuove ricerche 0')
