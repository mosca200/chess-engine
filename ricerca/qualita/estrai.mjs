import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { extract } from './campione.mjs'
import { calendar } from './calendario.mjs'
import { digests, file, now, read, save } from './base.mjs'
import { session } from './uci.mjs'

const exe = process.argv[2]
const data = await session('preparazione', exe, async search => {
  search.live = Boolean(exe)
  return extract(search)
})
const files = { 'campione.json': data.sample, 'esclusioni.json': data.rejected,
  'calendario.json': calendar(data.sample) }
for (const [name, value] of Object.entries(files)) {
  if (exe) save(name, value)
  else assert.deepEqual(read(name), value, name)
}
const hashes = digests(['piano.json', 'build.json', 'preparazione.json', 'preparazione.jsonl.gz', ...Object.keys(files)])
if (exe) {
  assert(!existsSync(file('congelamento.json')))
  save('congelamento.json', { frozen: now(), hashes })
} else assert.deepEqual(hashes, read('congelamento.json').hashes)
console.log('Campione', data.sample.length, 'esclusioni', data.rejected.length, 'calendario', files['calendario.json'].length)
console.log(hashes)
