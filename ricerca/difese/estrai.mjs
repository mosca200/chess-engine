// Stampa le righe UCI citate nel rapporto senza estrarre tutto l'archivio su disco.
import assert from 'node:assert/strict'
import { createReadStream } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { hash, read, runs } from './piano.mjs'

const [id, ...refs] = process.argv.slice(2)
assert.match(id ?? '', /^\d{8}T\d{9}Z-T03-04-d4$/)
assert(refs.length, 'Indicare una o più coppie riga:indice, a partire da 1')
const requests = new Map()
for (const ref of refs) {
  assert.match(ref, /^[1-9]\d*:[1-9]\d*$/)
  const [line, index] = ref.split(':').map(Number)
  if (!requests.has(line)) requests.set(line, [])
  requests.get(line).push(index)
}
const dir = join(runs, id)
const file = join(dir, 'tracce.jsonl.gz')
const status = read(join(dir, 'raccolta.json'))
assert(status.ok && status.sha256.tracce === hash(file))
const input = createReadStream(file).pipe(createGunzip())
let n = 0
for await (const line of createInterface({ input, crlfDelay: Infinity })) {
  if (!requests.has(++n)) continue
  const row = JSON.parse(line)
  for (const index of requests.get(n)) {
    assert(index <= row.lines.length, 'Indice oltre la fine della traccia ' + n)
    console.log(n + ':' + index, row.id, row.code, row.lines[index - 1])
  }
  requests.delete(n)
}
assert.equal(n, status.completed.tracce)
assert.equal(requests.size, 0, 'Riga oltre la fine delle tracce')
