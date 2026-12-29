import assert from 'node:assert/strict'
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { hash, root } from '../../build-tools/provenienza.mjs'
import { render } from '../resoconto.mjs'

// Prova fuori linea sulla raccolta minima REV2. Si risigilla solo la copia.
const [id] = process.argv.slice(2)
assert(id, 'Specificare il confronto REV2')
const source = join(root, 'runs', id)
await render(source, false)
const dir = mkdtempSync(join(tmpdir(), 'rev2-indice-'))
try {
  cpSync(source, dir, { recursive: true })
  const file = join(dir, 'grezzi/indice.json')
  const seal = join(dir, 'grezzi/indice.sha256')
  const index = JSON.parse(readFileSync(file))
  const groups = ['identity', 'edges', 'mate']
  assert.deepEqual(Object.keys(index.greetings), groups)
  for (const targets of [...groups.map(g => [g]), groups]) {
    for (const roles of [['old'], ['new'], ['old', 'new']]) {
      const copy = structuredClone(index)
      for (const g of targets) for (const role of roles) {
        const lines = copy.greetings[g][role]
        assert.match(lines.splice(5, 1)[0], /^option name ProfileSearch /)
      }
      writeFileSync(file, JSON.stringify(copy))
      writeFileSync(seal, hash(file) + '  indice.json\n')
      const expected = 'Annuncio UCI ' + targets[0] + '/' + roles[0] + ' atteso modern'
      await assert.rejects(render(dir, false), error => error.message.split('\n')[0] === expected)
      console.log(targets.join('+'), roles.join('+'), 'senza ProfileSearch, sigillo valido ·', expected)
    }
  }
} finally { rmSync(dir, { recursive: true }) }
