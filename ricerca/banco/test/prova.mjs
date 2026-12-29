// Prova minima di integrazione su due eseguibili reali. Piano e dati
// temporanei con nomi diversi da quelli delle raccolte pubblicate.
import assert from 'node:assert/strict'
import { appendFileSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { root } from '../../build-tools/provenienza.mjs'
import { congela } from '../manifesto.mjs'
import { collect } from '../raccolta.mjs'
import { render } from '../resoconto.mjs'

const [suiteId, ref, old = 'legacy'] = process.argv.slice(2)
assert(suiteId && ref, 'Specificare suite e riferimento')
const tools = realpathSync(join(root, '.tools'))
const scratch = mkdtempSync(join(tools, 'banco di prova '))
try {
  const dir = join(scratch, 'output')
  const planFile = join(scratch, 'piano.json')
  const plan = {
    version: 3, catalogs: { old, new: 'modern' },
    title: 'Collaudo', sample: 'input.jsonl', count: 1, threads: 1, ttBytes: 120 * 2 ** 20,
    phases: { mini: ['identity', 'edges'] }, timeoutMs: 2000, trace: [],
    identity: { go: 'go depth 2', ignore: ['time', 'peakbytes', 'ns'] },
    configurations: { prova: { mode: 'PVS', reuse: false } },
    edges: { positions: [{ id: 'inizio', position: 'position startpos' }],
      commands: ['go nodes 0', 'go nodes 1', 'go nodes 1'], targeted: [] }
  }
  writeFileSync(planFile, JSON.stringify(plan))
  writeFileSync(join(scratch, plan.sample), JSON.stringify({ id: 'pedoni', fen: '7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1' }))
  congela(dir, { planFile, stage: 'mini', suiteId, oldExe: resolve(ref) })
  const index = await collect(dir)
  assert(index.ok)
  await assert.rejects(collect(dir), /EEXIST/)
  const result = await render(dir, true)
  assert.deepEqual(result.rows, { identity: 1, edges: 3 })
  assert.equal(result.edges.consecutive, 1)
  assert.deepEqual(await render(dir, false), result)
  appendFileSync(join(dir, 'derivati/risultati.md'), 'alterazione')
  await assert.rejects(render(dir, false), /File derivato discordante/)
  console.log('OK · sessioni, acquisizione unica, rigioco e rifiuto del rapporto alterato')
} finally {
  assert(dirname(realpathSync(scratch)) === tools && basename(scratch).startsWith('banco di prova '))
  rmSync(scratch, { recursive: true, maxRetries: 3 })
}
