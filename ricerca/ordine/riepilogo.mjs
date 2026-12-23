import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { hash, root } from '../misure/piano.mjs'
import { jsonLines, modes, prepare, read, runs } from './protocollo.mjs'
import { summarize } from './statistiche.mjs'
import { diagnose } from './diagnosi.mjs'

const [id, flag] = process.argv.slice(2)
assert.match(id ?? '', /^\d{8}T\d{9}Z-T03-01-d4$/, 'Indicare l’ID di una raccolta T03-01-d4')
assert.ok(!flag || flag === '--verifica')
const dir = join(runs, id)
const manifest = read(join(dir, 'manifest.json'))
const status = read(join(dir, 'raccolta.json'))
assert.equal(manifest.id, id)
assert.ok(status.ok, 'Raccolta incompleta, controllare anomalie.json e raccolta.json')
assert.deepEqual(read(join(dir, 'anomalie.json')), [])
const { plan, positions, config, validate } = prepare(manifest.config.suite)
assert.deepEqual(manifest.config, config)
assert.deepEqual(status.completed, config.expected)
assert.deepEqual(status.greetings.misure, status.greetings.tracce)
assert.equal(status.greetings.misure.at(-1), 'uciok')
assert.ok(status.greetings.misure.includes('option name TraceQuestions type check default false'))

function load(key) {
  const file = join(dir, key + '.jsonl.gz')
  assert.equal(hash(file), status.sha256[key], key)
  const raw = jsonLines(gunzipSync(readFileSync(file)))
  assert.equal(raw.length, plan[key].length, key)
  return raw.map((trial, i) => {
    const { lines, wallMs, ...entry } = trial
    assert.deepEqual(entry, plan[key][i], key + ' riga ' + (i + 1))
    try {
      return validate(trial, key === 'tracce')
    } catch (error) {
      throw new Error(key + ' riga ' + (i + 1) + ' FEN ' + positions.get(entry.id).fen + '\n' +
        error.message, { cause: error })
    }
  })
}
load('riscaldamento')
const rows = load('misure')
const traces = load('tracce')
const triples = new Map()
for (const row of rows) {
  const key = row.id + '/' + row.mode
  if (!triples.has(key)) triples.set(key, [])
  triples.get(key).push(row)
}
const { cases } = config
const columns = ['id', 'gruppo', 'fen', 'metodo', 'mossa', 'nodi_d3', 'nodi_d4', 'solo_d4', 'ms_1', 'ms_2', 'ms_3']
const csv = [columns.join(',')]
for (const p of cases) {
  for (const mode of modes) {
    const group = triples.get(p.id + '/' + mode)
    assert.deepEqual(group.map(r => r.rep), [1, 2, 3])
    assert.deepEqual(group.map(r => r.slot).sort(), [1, 2, 3])
    const { move, iterations, nodes } = group[0]
    const before = iterations[2].nodes
    csv.push([p.id, p.group, p.fen, mode, move, before, nodes, nodes - before, ...group.map(r => r.wallMs)].join(','))
  }
}
const stats = summarize(cases, rows, config.bootstrapSeed)
const diagnosis = diagnose(cases, traces, stats.data)
const analysis = Object.fromEntries(['riepilogo', 'diagnosi', 'statistiche'].map(name =>
  [name + '.mjs', hash(join(root, 'ordine', name + '.mjs'))]))
const coverage = {
  positions: cases.length, rotations: triples.size, completed: rows.length, levels: rows.length * 4,
  pairedLevels: cases.length * 3 * 4, identicalPrefixLevels: cases.length * 3 * 3,
  historicalLevels: cases.length * 2 * 4, traces: traces.length, mismatches: 0, incomplete: 0
}
const intro = [
  '# T03-01 · Ordine delle rivali a profondità 4', '',
  'Run `' + id + '` · [Suite Release](../' + config.suite + '/verifica.json) · ' +
    '[Configurazione e hash](manifest.json) · [Esito della raccolta](raccolta.json) · [Dati per FEN](posizioni.csv)', '',
  '## Copertura e controlli', '',
  'Le 320 FEN di [T02-01C](../' + config.previous + '/risultati.md) comprendono 160 brevi e 160 lunghe, senza esclusioni. ' +
    'Un unico eseguibile Release, un thread di ricerca e TT da 120 MiB con una nuova generazione a ogni `go`. ' +
    'Dopo sei ricerche su due FEN esterne, tre repliche appaiate di `go depth 4` per metodo e posizione. ' +
    'Calendario di T02-01C con seme ' + config.seed + ', rotazione delle prove da 50 ms usata solo per l’ordine. ' +
    'Ciascun metodo occupa una volta ciascuno dei tre posti per FEN.', '',
  'Tutte le 2.880 ricerche hanno completato d4. In 3.840 terne di risultati per livello la mossa coincide e il punteggio ' +
    'esatto di PVS rientra in entrambi gli intervalli. Stessi nodi, mosse e intervalli fra Soglia e SogliaU3 in tutti ' +
    'i 2.880 confronti fino a d3. Tutte le repliche riproducono i conteggi. Zero scostamenti su 2.560 livelli storici ' +
    'di PVS e Soglia per mosse, limiti e visite. I vecchi budget erano diversi, quindi i tempi storici non sono appaiati.', '',
  'Il tempo esterno monotono include le pipe UCI e il lavoro di salvataggio e selezione delle priorità. ' +
    'Preparazione della posizione, verifiche e scritture su disco sono fuori intervallo. ' +
    'Le 640 ricerche diagnostiche in un processo successivo riproducono mosse, limiti e conteggi. ' +
    'I loro tempi sono esclusi dalle statistiche.', ''
].join('\n')
const note = '## Limiti\n\nIl confronto riguarda la profondità 4 e queste posizioni di sviluppo. ' +
  'L’intervallo ricampiona le FEN, senza modellare eventuali dipendenze fra posizioni. ' +
  'I tempi dipendono da macchina e carico. Nessuna stima Elo o generalizzazione ad altre profondità.'
function emit(file, value) {
  const path = join(dir, file)
  if (flag) assert.ok(readFileSync(path, 'utf8') === value, 'Differenze in ' + file)
  else writeFileSync(path, value)
}
emit('posizioni.csv', csv.join('\n') + '\n')
emit('risultati.json', JSON.stringify({ id, analysis, coverage, ...stats.data, diagnosis: diagnosis.data }, null, 2) + '\n')
emit('risultati.md', [intro, stats.markdown, diagnosis.markdown, note].map(s => s.trim()).join('\n\n') + '\n')
console.log(id, flag ? 'verificato' : 'ricostruito', coverage, stats.data.primary)
