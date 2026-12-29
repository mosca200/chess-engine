import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { digests, file, json, plan, read } from './base.mjs'
import { collect } from './confronto.mjs'
import { solutions } from './campione.mjs'
import { analyse, paired } from './analisi.mjs'
import { csv, examples, tables } from './tabelle.mjs'

const action = process.argv[2]
assert(process.argv.length === 3 && ['crea', 'verifica'].includes(action),
  'Indicare crea o verifica. Questo comando usa esclusivamente i grezzi.')
assert(!existsSync(file('errore.json')))
const prep = read('preparazione.json'), seal = read('congelamento.json')
const timed = read('misure.json'), grader = read('giudice.json')
assert.deepEqual(seal.hashes, digests(Object.keys(seal.hashes)))
assert.equal(read('build.json').artifacts['build/motore.exe'], plan.sha256)
assert.equal(prep.engine, plan.sha256)
assert.equal(timed.commit, grader.commit)
assert.deepEqual(prep.environment, timed.environment)
assert.deepEqual(timed.environment, grader.environment)
assert.deepEqual(timed.greeting, grader.greeting)
assert(prep.start <= prep.end && prep.end <= seal.frozen && seal.frozen <= timed.start)
assert(timed.start <= timed.end && timed.end <= grader.start && grader.start <= grader.end)
assert.equal(timed.count, 4000 + plan.warmup.length * plan.modes.length)

const index = await collect()
const answers = await solutions(read('campione.json'))
const rows = paired(index, answers)
const result = analyse(rows, index)
assert.equal(grader.count, result.judge.free + result.judge.forced + plan.warmup.length)

const outputs = {
  'coppie.csv': csv(rows), 'risultati.json': json(result),
  'risultati.md': tables(result), 'esempi.md': examples(rows, index)
}
const hashes = digests([...Object.keys(seal.hashes), 'congelamento.json', 'misure.json', 'misure.jsonl.gz',
  'giudice.json', 'giudice.jsonl.gz'])
for (const [name, text] of Object.entries(outputs))
  hashes[name] = createHash('sha256').update(text).digest('hex')
outputs.SHA256SUMS = Object.keys(hashes).sort().map(name => hashes[name] + '  ' + name + '\n').join('')

if (action === 'crea') {
  for (const name of Object.keys(outputs)) assert(!existsSync(file(name)), name)
  for (const [name, text] of Object.entries(outputs)) writeFileSync(file(name), text, { flag: 'wx' })
}
for (const [name, text] of Object.entries(outputs))
  assert(readFileSync(file(name)).equals(Buffer.from(text)), 'File discordante ' + name)

console.log(action, 'senza motore, file verificati', Object.keys(hashes).length)
console.log('Coppie', rows.length, 'giudizio', result.judge)
for (const { budget } of plan.blocks) {
  const { n, favorable, unfavorable, uncertain, delta, ci, worst, best, common } = result.groups.totale[budget]
  console.log(budget, { n, favorable, unfavorable, uncertain, delta, ci, worst, best, common: common.n })
}
console.log('Esito', result.verdict)
