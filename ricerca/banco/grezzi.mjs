import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { closeSync, createReadStream, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createGunzip, gzipSync } from 'node:zlib'
import { parseUnique } from './json.mjs'

const hash = data => createHash('sha256').update(data).digest('hex')
const filename = phase => phase + '.jsonl.gz'
const seal = text => hash(text) + '  indice.json\n'

function checkManifest(dir, digest) {
  assert(isAbsolute(dir))
  assert.equal(hash(readFileSync(join(dir, 'manifesto.json'))), digest, 'Manifesto diverso')
}

function phasesOf(schedule) {
  const phases = Object.keys(schedule)
  assert(phases.length, 'Calendario vuoto')
  for (const phase of phases) {
    assert.match(phase, /^[a-z][a-z0-9_-]*$/)
    assert(Array.isArray(schedule[phase]) && schedule[phase].length, 'Fase vuota ' + phase)
  }
  return phases
}

// Il chiamante attende bestmove prima di scrivi e scrivi prima del prossimo go.
// I membri gzip concatenati limitano il buffer a un blocco o una grande traccia.
// Tutta la compressione e la scrittura terminano prima di restituire il controllo.
function writer(path) {
  const fd = openSync(path, 'wx')
  const digest = createHash('sha256')
  let rows = 0, bytes = 0, buffer = ''
  function flush() {
    if (!buffer) return
    const block = gzipSync(buffer)
    writeFileSync(fd, block)
    digest.update(block)
    bytes += block.length
    buffer = ''
  }
  return {
    add(record) {
      buffer += JSON.stringify(record) + '\n'
      rows++
      if (buffer.length >= 512 * 1024) flush()
    },
    finish() {
      try {
        flush()
        return { rows, bytes, sha256: digest.digest('hex') }
      } finally {
        closeSync(fd)
      }
    }
  }
}

export async function crea(dir, digest, schedule) {
  checkManifest(dir, digest)
  const root = join(dir, 'grezzi')
  const plan = structuredClone(schedule)
  const phases = phasesOf(plan)
  mkdirSync(root) // Prenotazione esclusiva, anche per una prova interrotta.
  const files = {}
  let step = 0, n = 0, active, result, failed = false

  function finish() {
    if (!active) return
    const current = active
    active = undefined
    files[phases[step]] = current.finish()
    step++
    n = 0
  }
  function save(extra, ok) {
    const index = { ...extra, version: 1, digest, ok, files }
    const text = JSON.stringify(index, null, 2) + '\n'
    writeFileSync(join(root, 'indice.json'), text, { flag: 'wx' })
    writeFileSync(join(root, 'indice.sha256'), seal(text), { flag: 'wx' })
    result = JSON.parse(text)
    return result
  }

  return {
    async scrivi(phase, row, raw) {
      assert(!result && !failed, 'Raccolta chiusa o interrotta')
      try {
        assert.equal(phase, phases[step], 'Fase fuori ordine ' + phase)
        assert.deepEqual(row, plan[phase][n], phase + ' · voce inattesa ' + (n + 1))
        assert(raw && typeof raw === 'object', 'Risposta mancante')
        active ??= writer(join(root, filename(phase)))
        active.add({ digest, phase, index: n + 1, row, raw })
        if (++n === plan[phase].length) finish()
      } catch (error) {
        failed = true
        throw error
      }
    },
    async chiudi(extra = {}) {
      assert(!result && !failed && step === phases.length, 'Raccolta incompleta o già chiusa')
      checkManifest(dir, digest)
      return save(extra, true)
    },
    async annulla(error) {
      if (result) return result
      failed = true
      finish()
      return save({ error: error?.message ?? String(error) }, false)
    }
  }
}

// Il decodificatore mantiene l'eventuale carattere UTF-8 a cavallo dei blocchi.
// Non si accettano una riga vuota o un ultimo record privo del terminatore LF.
async function* records(chunks, phase) {
  let row = 0
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let tail = ''
  // In caso di divergenza lascia chiudere lo stream a pipeline, preservando
  // l'errore del confronto anche quando rimangono blocchi da leggere.
  for await (const chunk of chunks.iterator({ destroyOnReturn: false })) {
    const lines = decoder.decode(chunk, { stream: true }).split('\n')
    for (let i = 0; i + 1 < lines.length; i++) {
      const line = tail + lines[i]
      tail = ''
      assert(line.length && !line.includes('\r'), 'Riga JSONL vuota o terminatore errato')
      yield parseUnique(line, phase + ' · riga ' + ++row)
    }
    tail += lines.at(-1)
  }
  assert(!tail && !decoder.decode(), 'Ultima riga JSONL troncata')
}

export async function rileggi(dir, digest, schedule, inspect) {
  checkManifest(dir, digest)
  const root = join(dir, 'grezzi')
  const phases = phasesOf(schedule)
  const indexBytes = readFileSync(join(root, 'indice.json'))
  assert.equal(readFileSync(join(root, 'indice.sha256'), 'utf8'), seal(indexBytes), 'Hash indice diverso')
  const index = parseUnique(new TextDecoder('utf-8', { fatal: true }).decode(indexBytes), 'indice.json')
  assert(index.version === 1 && index.ok === true, 'Raccolta incompleta o versione incompatibile')
  assert.equal(index.digest, digest, 'Indice di un altro manifesto')
  assert.deepEqual(Object.keys(index.files), phases, 'Fasi mancanti o fuori ordine')
  assert.deepEqual(readdirSync(root).sort(), ['indice.json', 'indice.sha256', ...phases.map(filename)].sort(),
    'File mancanti o in eccesso')

  // Prima delle callback verifica tutto l'archivio compresso, senza decomprimerlo in memoria.
  for (const phase of phases) {
    const file = join(root, filename(phase))
    const { rows, bytes, sha256 } = index.files[phase]
    assert.equal(rows, schedule[phase].length, 'Numero di prove diverso in ' + phase)
    const stat = lstatSync(file)
    assert(stat.isFile() && stat.size === bytes, 'Dimensione diversa in ' + phase)
    const sum = createHash('sha256')
    for await (const chunk of createReadStream(file)) sum.update(chunk)
    assert.equal(sum.digest('hex'), sha256, 'Hash diverso in ' + phase)
  }

  for (const phase of phases) {
    const path = join(root, filename(phase))
    let n = 0
    await pipeline(createReadStream(path), createGunzip(), async stream => {
      for await (const { raw, ...key } of records(stream, phase)) {
        const row = schedule[phase][n++]
        assert(row && raw && typeof raw === 'object', phase + ' · prova assente o in eccesso')
        assert.deepEqual(key, { digest, phase, index: n, row }, phase + ' · riga inattesa ' + n)
        await inspect(phase, row, raw)
      }
    })
    assert.equal(n, schedule[phase].length, 'Prove mancanti in ' + phase)
  }
  return index
}
