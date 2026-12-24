// Un solo ingresso per confronto, cronometro, profilo e collaudo.
import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { root } from '../build-tools/provenienza.mjs'
import { congela } from './manifesto.mjs'
import { collect } from './raccolta.mjs'
import { render } from './resoconto.mjs'

const [command, id, ...args] = process.argv.slice(2)
assert(id && id.split('/').every(s => /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,95}$/.test(s) && !s.endsWith('.')),
  'Specificare un ID esplicito, anche con sottocartella')
const dir = join(root, 'runs', id)
if (command === 'congela') {
  assert(args.length === 4 || args.length === 5, 'congela ID PIANO FASE SUITE RIFERIMENTO [NUOVO]')
  const [file, stage, suiteId, old, target] = args
  const { manifest, digest } = congela(dir, { planFile: resolve(file), stage, suiteId,
    oldExe: resolve(old), newExe: target && resolve(target) })
  console.log(id, digest, manifest.git.commit, manifest.git.changes)
  console.log(manifest.executables, manifest.calendar)
} else {
  assert(!args.length && ['esegui', 'rapporto', 'verifica'].includes(command),
    'Usare congela, esegui, rapporto o verifica con un ID')
  if (command === 'esegui') {
    const index = await collect(dir)
    console.log(id, 'raccolta completata', index.end, index.files)
  } else {
    const result = await render(dir, command === 'rapporto')
    console.log(id, 'ricostruzione verificata', result.rows)
    if (result.costs) for (const m of result.costs.methods) console.log(m.code, m.percent, m.ci95, m.verdict)
  }
}
