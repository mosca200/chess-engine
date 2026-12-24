// I sorgenti storici vengono da Git, le raccolte dalla copia di lavoro.
// Nessun checkout, filtro di testo, salvataggio in PowerShell o accesso alla rete.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, lstatSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'

export const reference = 'd5894d75ffe76d24f8d91b0f28375b1e92ff30f3'
export const repo = resolve(import.meta.dirname, '../..')
export const tools = join(repo, 'ricerca/.tools')

export async function temporary(run) {
  mkdirSync(tools, { recursive: true })
  const temp = mkdtempSync(join(tools, 'archivio-'))
  try {
    return await run(temp)
  } finally {
    assert.equal(dirname(temp), tools)
    rmSync(temp, { recursive: true, force: true, maxRetries: 3 })
  }
}

function git(args, input) {
  return execFileSync('git', ['--no-replace-objects', '-c', 'safe.directory=' + repo.replaceAll('\\', '/'), ...args],
    { input, cwd: repo, windowsHide: true, maxBuffer: 8 * 2 ** 20, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } })
}

export function tree(paths) {
  const entries = git(['ls-tree', '-rz', reference, '--', ...paths]).toString().split('\0')
  assert.equal(entries.pop(), '')
  assert(entries.length, 'Nessun file in ' + paths.join(', '))
  return entries.map(item => {
    const [, oid, path] = item.match(/^100(?:644|755) blob ([a-f0-9]{40})\t(.+)$/)
    return { oid, path }
  })
}

function target(dir, path) {
  const output = join(dir, path)
  mkdirSync(dirname(output), { recursive: true })
  return output
}

// Solo i piccoli file degli strumenti e dei sorgenti. I dati passano a flusso.
export function extract(dir, files) {
  const input = files.map(f => f.oid + '\n').join('')
  const bytes = git(['cat-file', '--batch'], input)
  let start = 0
  for (const { oid, path } of files) {
    const end = bytes.indexOf(10, start)
    assert(end > start)
    const [id, kind, size] = bytes.toString('ascii', start, end).split(' ')
    assert(id === oid && kind === 'blob' && Number.isSafeInteger(+size), path)
    start = end + 1 + Number(size)
    assert.equal(bytes[start], 10)
    writeFileSync(target(dir, path), bytes.subarray(end + 1, start), { flag: 'wx' })
    start++
  }
  assert.equal(start, bytes.length)
}

// L'ID del blob Git è l'hash di intestazione, dimensione e byte senza conversioni.
// Si verifica lo stesso flusso che verrà riletto dai riepiloghi isolati.
export async function copyArchive(from, dir, { oid, path }) {
  const file = join(from, path)
  const stat = lstatSync(file)
  assert(stat.isFile(), path)
  const digest = createHash('sha1').update('blob ' + stat.size + '\0')
  await pipeline(createReadStream(file), async function* (chunks) {
    for await (const chunk of chunks) {
      digest.update(chunk)
      yield chunk
    }
  }, createWriteStream(target(dir, path), { flags: 'wx' }))
  assert.equal(digest.digest('hex'), oid, 'Byte diversi da d5894d7, controllare anche LF/CRLF in ' + path)
  return stat.size
}
