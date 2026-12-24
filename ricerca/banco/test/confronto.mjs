// Autocontrollo del comparatore su risposte reali, separato dalla prova fra versioni.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, realpathSync } from 'node:fs'
import { calendar, loadPlan, positions } from '../piano.mjs'
import { factory } from '../confronto.mjs'
import { open } from '../sessione.mjs'

const [file, left, right] = process.argv.slice(2)
const { plan, sample } = loadPlan(file)
const variants = calendar(plan, sample, plan.phases.finale)
const hash = data => createHash('sha256').update(data).digest('hex')
const digest = file => hash(readFileSync(file))
assert.notEqual(realpathSync(left), realpathSync(right))
assert.equal(digest(left), plan.reference.sha256)
assert.equal(digest(right), plan.reference.sha256)
const inputs = positions(plan, sample)
assert.equal(digest(plan.origin.file), plan.origin.sha256)
const origin = JSON.parse(readFileSync(plan.origin.file)).config.cases
assert.deepEqual(sample, origin.map(p => Object.fromEntries(plan.origin.fields.map(k => [k, p[k]]))))
for (const { id, legal } of origin) assert.deepEqual(inputs.get(id).legal, legal, id)
const pair = factory(plan, inputs)
const sessions = {}
try {
  sessions.old = await open(left)
  sessions.new = await open(right)
  assert.deepEqual(sessions.old.greeting, sessions.new.greeting)
  console.log('Autoprova su due copie distinte del medesimo riferimento', digest(left))
  console.log('Piano', digest(file), 'programma e FEN', hash(JSON.stringify({ plan, sample, variants })))
  console.log('FEN e liste legali verificate', sample.length)
  for (const [phase, rows] of Object.entries(variants)) console.log(phase, rows.length, hash(JSON.stringify(rows)))
  let checked = 0, rejected = 0
  for (const row of plan.edges.targeted) {
    const raw = await pair.collect(sessions, 'edges', row)
    const result = pair.verify('edges', row, raw)
    console.log(row.id, row.code, row.go, row.expect, result.move, result.decisions, result.nodes)
    checked++
  }
  for (const code of Object.keys(plan.configurations)) {
    const row = { id: 'pedoni', code, go: plan.identity.go }
    const raw = await pair.collect(sessions, 'trace', row)
    pair.verify('trace', row, raw)
    checked++
    const copy = structuredClone(raw)
    const at = copy.new.lines.findIndex(s => s.startsWith('info depth 2 '))
    assert(at >= 0)
    copy.new.lines[at] = copy.new.lines[at].replace(/ nodes (\d+)/, (_, n) => ' nodes ' + (+n + 1))
    assert.throws(() => pair.verify('trace', row, copy), error => {
      assert.equal(error.difference.line, at + 1)
      if (!rejected) console.log('Copia alterata rilevata', JSON.stringify(error.difference))
      rejected++
      return true
    })
    for (const change of [l => l.pop(), l => l.splice(-1, 0, l.at(-2)),
      l => l[l.length - 2] = l.at(-2).replace(/ tthits (\d+)/, (_, n) => ' tthits ' + (+n + 1))]) {
      const bad = structuredClone(raw)
      change(bad.new.lines)
      assert.throws(() => pair.verify('trace', row, bad), /Divergenza UCI/)
      rejected++
    }
  }
  console.log('Autoprova OK, coppie', checked, 'manomissioni rifiutate', rejected)
} finally {
  for (const engine of Object.values(sessions)) await engine.close()
}
