import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync, gunzipSync } from 'node:zlib'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const run = join(root, 'runs/P03-01')
export const area = join(tmpdir(), 'Andrea-P03-01-v1')
export const sha = b => createHash('sha256').update(b).digest('hex')
export const hash = path => sha(readFileSync(path))
export const json = x => JSON.stringify(x, null, 2) + '\n'
export const leggi = path => JSON.parse(readFileSync(path))
export const ora = () => new Date().toISOString()

// Una named pipe locale esclusiva non sopravvive al processo che la detiene.
// Nessun file PID da cancellare o da riutilizzare dopo uno spegnimento.
export async function blocca(dir) {
  const name = 'andrea-' + sha(dir.toLowerCase()).slice(0, 24)
  const server = createServer(socket => socket.destroy())
  await new Promise((ok, ko) => {
    server.once('error', e => ko(new Error('Sessione occupata o blocco non disponibile ' + e.code)))
    server.listen(process.platform === 'win32' ? '\\\\.\\pipe\\' + name : '\0' + name, ok)
  })
  return () => new Promise(ok => server.close(ok))
}

export function atomico(path, bytes) {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = path + '.tmp'
  writeFileSync(tmp, bytes, { flush: true })
  renameSync(tmp, path)
}

export function invariato(path, bytes, offline = false) {
  if (!offline && !existsSync(path)) atomico(path, bytes)
  assert.equal(hash(path), sha(bytes), 'Contenuto diverso ' + path)
}

// Il checksum è interno al singolo salvataggio, indipendente dal riepilogo
// della fase che può essere rimasto indietro di un ID.
export function salva(path, record) {
  const bytes = JSON.stringify(record)
  atomico(path, gzipSync(sha(bytes) + '\n' + bytes, { level: 4 }))
}

export function recupera(path) {
  const raw = gunzipSync(readFileSync(path)).toString()
  assert.equal(raw[64], '\n')
  assert.equal(sha(raw.slice(65)), raw.slice(0, 64), 'Salvataggio alterato')
  return JSON.parse(raw.slice(65))
}

export const fileID = (dir, flusso, id) => join(dir, 'flusso-' + flusso, id + '.json.gz')

export function indice(dir, impronta) {
  const result = new Map()
  for (let i = 1; i <= 8; i++) {
    const cartella = join(dir, 'flusso-' + i)
    if (!existsSync(cartella)) continue
    for (const nome of readdirSync(cartella)) {
      if (nome.endsWith('.tmp')) continue
      assert.match(nome, /^[1-9]\d{0,3}\.json\.gz$/)
      const id = parseInt(nome, 10)
      const path = fileID(dir, i, id)
      const g = recupera(path)
      assert(id <= 1000 && !result.has(id) && g.id === id && g.flusso === i)
      assert.equal(g.impronta, impronta)
      assert.equal(g.go, 'go nodes 262144')
      result.set(id, { path, sha: hash(path) })
    }
  }
  return result
}

export function mancanti(righe, indice) {
  return righe.filter(r => !indice.has(r.id))
}

export function leggiID(entry) {
  assert.equal(hash(entry.path), entry.sha)
  return recupera(entry.path)
}
