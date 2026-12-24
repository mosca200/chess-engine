// Controllo trasversale facoltativo di due consegne che devono visitare
// lo stesso albero. Non avvia processi, non usa né riscrive i derivati.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { root } from '../../build-tools/provenienza.mjs'
import { apri } from '../manifesto.mjs'
import { rileggi } from '../grezzi.mjs'
import { canonical, compare, isProfile } from '../risposta.mjs'
import { positionData } from '../piano.mjs'

const [first, second] = process.argv.slice(2)
assert(first && second && first !== second, 'Specificare due prove distinte')
const phases = ['identity', 'trace', 'edges']
const folder = id => join(root, 'runs', id)
const original = apri(folder(first)), candidate = apri(folder(second))
assert.deepEqual(original.plan, candidate.plan)
assert.deepEqual(original.sample, candidate.sample)
assert.equal(original.manifest.executables.old.sha256, candidate.manifest.executables.old.sha256)
assert.notEqual(original.manifest.executables.new.sha256, candidate.manifest.executables.new.sha256)
for (const phase of phases) assert.deepEqual(original.schedule[phase], candidate.schedule[phase])
const fens = new Map(candidate.sample.map(r => [r.id, r.fen]))

async function inspect(id, trial) {
  const sums = Object.fromEntries(phases.map(p => [p, createHash('sha256')]))
  let paths = 0, plies = 0, compared = 0
  const rotation = new Map()
  await rileggi(folder(id), trial.digest, trial.schedule, (phase, row, raw) => {
    if (phases.includes(phase)) {
      for (const engine of ['old', 'new'])
        sums[phase].update(JSON.stringify([row, engine, raw[engine].lines.map(canonical)]) + '\n')
    } else if (phase === 'profile') {
      for (const line of raw.new.lines.filter(isProfile)) {
        const { example } = JSON.parse(line.slice('info string profile '.length))
        if (example) {
          positionData('position fen ' + fens.get(row.id) + ' moves ' + example.path.join(' '))
          paths++
        }
      }
    } else if (phase === 'games') {
      for (let i = 0; i < raw.length; i += 2) {
        const [one, two] = raw.slice(i, i + 2)
        assert.equal(one.plan.white, two.plan.black)
        assert.equal(one.plan.black, two.plan.white)
        assert.deepEqual(one.plan.opening, two.plan.opening)
        assert.equal(one.replies.length, two.replies.length)
        for (const [j, reply] of one.replies.entries()) {
          const other = two.replies[j]
          assert.notEqual(reply.engine, other.engine)
          assert.equal(reply.position, other.position)
          compare(reply.lines, other.lines, { position: reply.position, go: reply.go })
          plies += 2
          compared++
        }
      }
    } else if (phase === 'time') {
      const byId = rotation.get(row.id) ?? []
      const block = byId[row.rep - 1] ??= []
      assert.equal(block.length + 1, row.slot)
      block.push(row.code + '/' + row.engine)
      rotation.set(row.id, byId)
    }
  })
  const expected = trial.plan.time.codes.flatMap(c => [c + '/old', c + '/new']).sort()
  let transitions = 0
  for (const blocks of rotation.values()) {
    assert.equal(blocks.length, expected.length)
    const pairs = new Set()
    for (const block of blocks) {
      assert.deepEqual(block.toSorted(), expected)
      for (let i = 1; i < block.length; ++i) pairs.add(block[i - 1] + ' -> ' + block[i])
    }
    for (let k = 0; k < expected.length; ++k)
      assert.deepEqual(blocks.map(b => b[k]).sort(), expected)
    assert.equal(pairs.size, expected.length * (expected.length - 1))
    transitions += pairs.size
  }
  if (trial.schedule.time) {
    assert.equal(rotation.size, trial.sample.length)
    console.log(id, 'posizioni con tutti i posti bilanciati', rotation.size, 'precedenze interne', transitions)
  }
  if (trial.schedule.games) console.log('Semimosse giocate', plies, 'risposte identiche a colori invertiti', compared)
  if (trial.schedule.profile) console.log('Esempi diagnostici rigiocati con chess.js', paths)
  return Object.fromEntries(phases.map(p => [p, sums[p].digest('hex')]))
}

const left = await inspect(first, original)
const right = await inspect(second, candidate)
assert.deepEqual(left, right)
console.log('Stesse richieste e risposte deterministiche prima e dopo le correzioni', right)
