// R01-REV3 · Tutte le alterazioni passano anche per la rilettura completa.
// Ogni test usa una copia privata con i derivati originali e i sigilli validi.
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import { hash, root } from '../../build-tools/provenienza.mjs'
import { verifyMate } from '../orologi.mjs'
import { loadPlan } from '../piano.mjs'
import { render } from '../resoconto.mjs'

const run = id => join(root, 'runs', id)
const source = run('20261229T142904084Z-R01-REV2/confronto')
const rev1 = run('20261229T140529307Z-R01-REV1/confronto')
const r01 = run('20261224T104958708Z-R01')
const readMate = dir => gunzipSync(readFileSync(join(dir, 'grezzi/mate.jsonl.gz')))
  .toString().trimEnd().split('\n').map(line => JSON.parse(line))
const rows = readMate(source)
const index = JSON.parse(readFileSync(join(source, 'grezzi/indice.json')))

async function replay(t, { records, document }) {
  const dir = mkdtempSync(join(tmpdir(), 'banco-rev3-'))
  t.after(() => rmSync(dir, { recursive: true, maxRetries: 3 }))
  cpSync(source, dir, { recursive: true })
  const raw = file => join(dir, 'grezzi', file)
  const copy = structuredClone(index)
  if (records) {
    const file = raw('mate.jsonl.gz')
    const data = gzipSync(records.join('\n') + '\n')
    writeFileSync(file, data)
    copy.files.mate = { rows: records.length, bytes: data.length, sha256: hash(file) }
  }
  writeFileSync(raw('indice.json'), document ?? JSON.stringify(copy))
  writeFileSync(raw('indice.sha256'), hash(raw('indice.json')) + '  indice.json\n')
  return render(dir, false)
}

test('Dati validi, copia ricompressa e otto recuperi storici', async t => {
  const result = await replay(t, { records: rows.map(row => JSON.stringify(row)) })
  assert.deepEqual(result, await render(source, false))
  for (const [dir, stops] of [[join(r01, 'parita'), 2], [join(r01, 'finale'), 1], [rev1, 0], [source, 0]]) {
    const records = readMate(dir)
    assert.equal(records.length, 2)
    for (const [i, { raw }] of records.entries())
      assert.equal(verifyMate(raw, i >= stops).forcedStop, i < stops)
  }
})

test('Un totale diverso e una diversa mossa legale non sono errori strutturali', () => {
  const raw = structuredClone(rows[0].raw)
  raw.recovery.lines = raw.recovery.lines.map(line => line.replace('b1c3', 'g1f3')
    .replace('nodes 81', 'nodes 82').replace('qnodes 59', 'qnodes 60')
    .replace('evaluations 59', 'evaluations 60').replace(/peakbytes \d+/, 'peakbytes 1'))
  assert.equal(verifyMate(raw, true).recoveryMove, 'g1f3')
})

for (const [i, from, to, reason] of [
  [0, 'nodes 21', 'nodes 1', /Ripartenza.*d1/],
  [2, 'qnodes 59', 'qnodes 81', /Ripartenza.*ordinarie/],
  [2, 'evaluations 59', 'evaluations 0', /Ripartenza.*valutazioni/],
  [2, 'tthits 0', 'tthits 22', /Ripartenza.*TT/],
  [2, 'evaluations 59', 'evaluations 58', /Ripartenza.*valutazioni/],
  [2, 'tthits 0', 'tthits 1', /Ripartenza.*TT/]
]) {
  const altered = structuredClone(rows)
  const { raw } = altered[0]
  const { lines } = raw.recovery
  assert(lines[i].includes(from))
  lines[i] = lines[i].replace(from, to)
  test('Recupero diretto · ' + to, () => assert.throws(() => verifyMate(raw, true), reason))
  test('Recupero risigillato · ' + to, async t => {
    await assert.rejects(replay(t, { records: altered.map(row => JSON.stringify(row)) }), reason)
  })
}

// Componiamo il testo prima di JSON.parse per non perdere la prima chiave.
// Il valore errato deve essere intercettato come duplicato anche se è l'ultimo.
function duplicate(data, path, bad, escaped, badFirst) {
  const key = path.at(-1)
  const good = path.reduce((value, k) => value[k], data)
  const name = escaped ? key[0] + '\\u' + key.charCodeAt(1).toString(16).padStart(4, '0') + key.slice(2) : key
  const pair = JSON.stringify(key) + ':' + JSON.stringify(good)
  const other = '"' + name + '":' + JSON.stringify(bad)
  // In una sessione i due ruoli possono avere lo stesso catalogo di altre fasi.
  const text = JSON.stringify(data)
  let offset = 0
  for (const part of path.slice(0, -1)) {
    offset = text.indexOf('"' + part + '":', offset)
    assert(offset >= 0)
  }
  const pos = text.indexOf(pair, offset)
  assert(pos >= 0)
  const result = text.slice(0, pos) + (badFirst ? other + ',' + pair : pair + ',' + other) +
    text.slice(pos + pair.length)
  assert.deepEqual(path.reduce((value, k) => value[k], JSON.parse(result)), badFirst ? good : bad)
  return result
}

const missing = structuredClone(index.greetings)
assert.match(missing.mate.old.splice(5, 1)[0], /^option name ProfileSearch /)
for (const escaped of [false, true]) for (const badFirst of [true, false]) {
  const label = (escaped ? 'escape' : 'letterale') + (badFirst ? ' prima' : ' dopo')
  for (const [path, value] of [
    [['greetings'], missing],
    [['greetings', 'mate'], missing.mate],
    [['greetings', 'mate', 'old'], missing.mate.old]
  ]) test('Indice · ' + path.join('.') + ' ' + label, async t => {
    const document = duplicate(index, path, value, escaped, badFirst)
    await assert.rejects(replay(t, { document }), /Chiavi duplicate/)
  })
  for (const i of [0, 1]) test('JSONL · recovery.lines riga ' + (i + 1) + ' ' + label, async t => {
    const records = rows.map(row => JSON.stringify(row))
    const fake = ['info string terminal stalemate', ...rows[i].raw.recovery.lines]
    records[i] = duplicate(rows[i], ['raw', 'recovery', 'lines'], fake, escaped, badFirst)
    await assert.rejects(replay(t, { records }), /Chiavi duplicate/)
  })
}

test('Oggetti in un array, virgolette e due punti nei valori, stessa chiave ripetuta', async t => {
  const valid = structuredClone(index)
  valid.notes = [{ name: 'dati "x:y" \\ fine' }, { name: 'dati' }]
  const document = JSON.stringify(valid)
  assert.deepEqual(await replay(t, { document }), await render(source, false))
  const repeated = document.replace('"name":"dati"', '"name":"dati","n\\u0061me":"dati"')
  assert.notEqual(repeated, document)
  await assert.rejects(replay(t, { document: repeated }), /Chiavi duplicate/)
})

test('Campione JSONL, una chiave id in escape non può nascondere la precedente', t => {
  const dir = mkdtempSync(join(tmpdir(), 'campione-rev3-'))
  t.after(() => rmSync(dir, { recursive: true, maxRetries: 3 }))
  const { plan, sample } = JSON.parse(readFileSync(join(source, 'manifesto.json')))
  const file = join(dir, 'piano.json')
  const rowsFile = join(dir, 'campione.jsonl')
  writeFileSync(file, JSON.stringify({ ...plan, sample: 'campione.jsonl' }))
  const row = JSON.stringify(sample[0])
  writeFileSync(rowsFile, row + '\n')
  assert.deepEqual(loadPlan(file).sample, sample)
  writeFileSync(rowsFile, row.replace('{', '{"\\u0069d":"altro",') + '\n')
  assert.throws(() => loadPlan(file), /Chiavi duplicate/)
})
