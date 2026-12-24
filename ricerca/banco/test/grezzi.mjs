import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { crea, rileggi } from '../grezzi.mjs'

const hash = data => createHash('sha256').update(data).digest('hex')
const root = mkdtempSync(join(resolve(tmpdir()), 'banco grezzi-'))
const manifest = '{"version":1,"id":"esempio"}\n'
const digest = hash(manifest)
const repeated = { id: 'a', go: 'go nodes 4096', code: 'PVS', repeat: true }
const schedule = {
  edges: [{ ...repeated, repeat: false }, repeated, { ...repeated }],
  trace: [{ id: 'a', code: 'PVS+' }, { id: 'b', code: 'PVS+' }],
  games: [{ config: 'games' }],
  time: ['old', 'new'].map((engine, i) => ({ id: 'a', code: 'PVS', rep: 1, engine, slot: i + 1 }))
}
const entries = Object.entries(schedule).flatMap(([phase, rows]) => rows.map((row, i) => {
  const lines = phase === 'trace' ? ['info string ' + 'città'.repeat(250000), 'bestmove a2a3'] : ['bestmove a2a3']
  const result = { lines, ns: 100 + i }
  const raw = phase === 'games' ? [result] : row.engine ? { [row.engine]: result } : { old: result, new: result }
  return { phase, row, raw }
}))

function fresh(name) {
  const dir = join(root, name)
  mkdirSync(dir)
  writeFileSync(join(dir, 'manifesto.json'), manifest)
  return dir
}

async function test() {
  const dir = fresh('originale')
  await assert.rejects(crea(dir, hash('altro'), schedule), /Manifesto/)
  await assert.rejects(crea(dir, digest, { '../uscita': [{}] }))
  const sink = await crea(dir, digest, schedule)
  for (const { phase, row, raw } of entries) await sink.scrivi(phase, row, raw)
  const extra = { start: '2026-01-01T10:00:00Z', end: '2026-01-01T10:00:01Z', greetings: ['uciok'] }
  const result = await sink.chiudi(extra)
  assert(result.ok && result.digest === digest && result.end === extra.end)
  assert.deepEqual(result.greetings, extra.greetings)
  assert.equal(result.files.edges.rows, 3)
  await assert.rejects(sink.chiudi())
  await assert.rejects(sink.scrivi('edges', repeated, {}))
  await assert.rejects(crea(dir, digest, schedule), { code: 'EEXIST' })

  const observed = []
  const index = await rileggi(dir, digest, schedule, async (phase, row, raw) => {
    await Promise.resolve()
    observed.push({ phase, row, raw })
  })
  assert.deepEqual(observed, entries)
  assert.deepEqual(index, result)
  await assert.rejects(rileggi(dir, digest, schedule, async () => { throw new Error('Analisi fallita') }),
    /Analisi fallita/)

  async function damage(name, mutate, reason) {
    const copy = join(root, name)
    cpSync(dir, copy, { recursive: true })
    const folder = join(copy, 'grezzi')
    mutate(folder, copy)
    await assert.rejects(rileggi(copy, digest, schedule, () => {}), reason)
  }
  await damage('manifesto', (_, copy) => writeFileSync(join(copy, 'manifesto.json'), '{}'), /Manifesto/)
  await damage('indice', d => writeFileSync(join(d, 'indice.json'), '{}'), /Hash indice/)
  await damage('mancante', d => rmSync(join(d, 'time.jsonl.gz')), /File mancanti/)
  await damage('duplicato', d => cpSync(join(d, 'time.jsonl.gz'), join(d, 'extra.jsonl.gz')), /eccesso/)
  await damage('alterato', d => {
    const path = join(d, 'time.jsonl.gz')
    const data = readFileSync(path)
    data[8] ^= 1
    writeFileSync(path, data)
  }, /Hash diverso/)

  // Con hash aggiornati sulla copia, la struttura deve ancora far emergere
  // errori del produttore che il semplice controllo di integrità non rileva.
  function rewrite(change) {
    return d => {
      const file = join(d, 'edges.jsonl.gz')
      const data = change(gunzipSync(readFileSync(file)).toString())
      writeFileSync(file, data)
      const idx = structuredClone(result)
      idx.files.edges = { rows: 3, bytes: data.length, sha256: hash(data) }
      const text = JSON.stringify(idx, null, 2) + '\n'
      writeFileSync(join(d, 'indice.json'), text)
      writeFileSync(join(d, 'indice.sha256'), hash(text) + '  indice.json\n')
    }
  }
  const edit = change => rewrite(text => {
    const rows = text.trimEnd().split('\n').map(line => JSON.parse(line))
    change(rows)
    return gzipSync(rows.map(row => JSON.stringify(row)).join('\n') + '\n')
  })
  await damage('doppia', edit(rows => { rows[2] = rows[1] }), /riga inattesa/)
  await damage('configurazione', edit(rows => { rows[1].row.code = 'PVS+' }), /riga inattesa/)
  await damage('origine', edit(rows => { rows[0].digest = hash('altro') }), /riga inattesa/)
  await damage('fase', edit(rows => { rows[0].phase = 'trace' }), /riga inattesa/)
  await damage('prova', edit(rows => rows.pop()), /Prove mancanti/)
  await damage('risposta', edit(rows => { delete rows[0].raw }), /prova assente/)
  await damage('jsonl', rewrite(text => gzipSync(text.slice(0, -1))), /troncata/)
  await damage('gzip', rewrite(text => gzipSync(text).subarray(0, -1)), { code: 'Z_BUF_ERROR' })

  const partial = fresh('parziale')
  const s = await crea(partial, digest, schedule)
  const first = entries[0]
  await s.scrivi(first.phase, first.row, first.raw)
  await assert.rejects(s.chiudi(), /incompleta/)
  await assert.rejects(s.scrivi(first.phase, first.row, first.raw), /voce inattesa/)
  const failed = await s.annulla(new Error('interruzione simulata'))
  assert(!failed.ok && failed.files.edges.rows === 1 && failed.error === 'interruzione simulata')
  const saved = gunzipSync(readFileSync(join(partial, 'grezzi/edges.jsonl.gz')))
  assert.deepEqual(JSON.parse(saved).raw, first.raw)
  await assert.rejects(rileggi(partial, digest, schedule, () => {}), /incompleta/)
  await assert.rejects(crea(partial, digest, schedule), { code: 'EEXIST' })
  console.log('OK · dati a flusso, membri gzip, ripetizioni, sigilli, copie alterate o troncate e interruzioni')
}

try {
  await test()
} finally {
  assert.equal(dirname(root), resolve(tmpdir()))
  rmSync(root, { force: true, recursive: true, maxRetries: 3 })
}
