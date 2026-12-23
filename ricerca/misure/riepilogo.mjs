import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { command, modes } from './piano.mjs'
import { summarize } from './statistiche.mjs'
import { verify } from './verifica.mjs'

const [, , id, option, requested] = process.argv
const { dir, manifest, status, rows, coverage } = verify(id)
const { cases, bootstrapSeed } = manifest
const index = new Map(cases.map(p => [p.id, p]))

// La numerazione di riga parte da 1 nel JSONL decompresso. È possibile
// ispezionare qualunque ricerca senza lanciare il motore.
if (option === '--dialogo') {
  const r = rows[Number(requested) - 1]
  assert.ok(r, 'Numero di riga fuori intervallo')
  console.log(r.id, r.budget, r.rep, r.mode, r.wallMs, 'ms')
  console.log('> setoption name SearchMode value ' + r.mode)
  console.log('> position fen ' + index.get(r.id).fen)
  console.log('> isready\n< readyok\n> ' + command(r.budget))
  for (const line of r.lines) console.log('< ' + line)
  console.log('> isready\n< readyok')
  process.exit(0)
}

assert.ok(!option || option === '--verifica')
function emit(name, text) {
  const path = join(dir, name)
  if (option) assert.ok(readFileSync(path, 'utf8') === text, 'Riepilogo diverso in ' + name)
  else writeFileSync(path, text)
}

function byPosition() {
  const byId = new Map(cases.map(p => [p.id, {}]))
  for (const r of rows) {
    if (r.budget === 't50') byId.get(r.id)[r.mode + r.rep] = r.depth
  }
  const headers = [1, 2, 3].flatMap(rep => modes.map(mode => mode + rep))
  const lines = [['id', 'gruppo', ...headers, 'sommaSogliaMenoPVS', 'mediaSogliaMenoPVS'].join(',')]
  for (const p of cases) {
    const d = byId.get(p.id)
    const sum = [1, 2, 3].reduce((s, i) => s + d['Soglia' + i] - d['PVS' + i], 0)
    lines.push([p.id, p.group, ...headers.map(k => d[k]), sum, sum / 3].join(','))
  }
  return lines.join('\n') + '\n'
}

const { data, markdown } = summarize(cases, rows, bootstrapSeed)
assert.equal(data.resamples, manifest.resamples)
const events = []
for (const r of rows) {
  const nominal = r.budget.startsWith('t') ? Number(r.budget.slice(1)) : null
  const over = nominal !== null && r.wallMs > nominal
  const over110 = nominal !== null && r.wallMs > nominal * 11 / 10
  const fallback = r.depth === 0
  if (fallback || over || (nominal !== null && r.timeMs > nominal)) {
    const { line, id, mode, budget, rep, depth, move, wallMs, timeMs } = r
    events.push({ line, id, fen: index.get(id).fen, mode, budget, rep, depth, move,
      wallMs, timeMs, over, over110, fallback })
  }
}
const json = obj => JSON.stringify(obj, null, 2) + '\n'
emit('risultati.md', markdown)
emit('riepilogo.json', json({ id, sha256: status.sha256, coverage, ...data }))
emit('posizioni-50ms.csv', byPosition())
emit('scostamenti.json', json(events))
console.log(id, option ? 'verificato' : 'ricostruito', data.searches, 'ricerche')
console.log(coverage)
console.log(data.primary)
