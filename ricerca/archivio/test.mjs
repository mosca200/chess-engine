// Iniezione di difetti soltanto in una copia temporanea dei dati.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { copyArchive, repo, temporary, tree } from './origine.mjs'

await temporary(async temp => {
  const source = join(temp, 'copia')
  const tests = [
    ['ricerca/runs/20261223T233846980Z-T03-04-d4/risultati.md', 'LF/CRLF', b =>
      Buffer.from(b.toString().replaceAll('\n', '\r\n'))],
    ['ricerca/runs/20261223T230937570Z-T03-03-d4/misure.jsonl.gz', 'dati troncati', b => b.subarray(0, -1)],
    ['ricerca/runs/20261223T223835200Z-T03-02/verifica.json', 'suite alterata', b => {
      b[0] ^= 1
      return b
    }]
  ]
  for (const [path, name, change] of tests) {
    const [entry] = tree([path])
    await copyArchive(repo, source, entry)
    const file = join(source, path)
    writeFileSync(file, change(readFileSync(file)))
    await assert.rejects(copyArchive(source, join(temp, 'verifica'), entry), /Byte diversi/)
    console.log('OK · rilevato errore', name, 'in', path)
  }
  const [missing] = tree(['ricerca/runs/20261223T214130553Z-T02-01C/risultati.md'])
  await assert.rejects(copyArchive(source, join(temp, 'verifica'), missing), { code: 'ENOENT' })
  console.log('OK · rilevato file mancante', missing.path)
})
