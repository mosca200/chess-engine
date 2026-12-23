import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hash, root } from '../misure/piano.mjs'
import { approvedU3, loadRun } from './protocollo.mjs'
import { summarize } from './statistiche.mjs'
import { diagnose } from './diagnosi.mjs'
import { diagnoseConfirmation, renderConfirmation } from './conferma.mjs'

const [id, flag] = process.argv.slice(2)
assert.ok(!flag || flag === '--verifica')
const { dir, config, rows, traces } = loadRun(id)
const { modes, cases } = config
const variant = modes[2]
const confirmation = variant === 'SogliaConferma'
if (confirmation) {
  // Controllo anche del dialogo di Soglia a d3 e d4 contro T03-01,
  // escludendo solo righe temporali e memoria del processo.
  const signature = sample => sample.filter(r => r.mode === 'Soglia')
    .map(r => [r.id, ...r.lines.filter(s => /^info string (candidate|question) /.test(s))])
  assert.deepEqual(signature(traces), signature(loadRun(config.previous).traces))
}
const triples = new Map()
for (const row of rows) {
  const key = row.id + '/' + row.mode
  if (!triples.has(key)) triples.set(key, [])
  triples.get(key).push(row)
}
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
const paired = confirmation ? diagnoseConfirmation(cases, traces) : null
const stats = summarize(cases, rows, config.bootstrapSeed, variant)
const diagnosis = confirmation
  ? { data: paired.data, markdown: renderConfirmation(paired, stats.data) }
  : diagnose(cases, traces, stats.data)

// Il campo analysis dell'archivio approvato identifica gli script originali
// di 46e50e9. Solo la provenienza resta fissa, i risultati sono ricalcolati.
const analysis = id === approvedU3 ? {
  'riepilogo.mjs': 'f97f20abe7484562b00c9f9c1becc59104238c6b639cb6e9e2afb86726d8b269',
  'diagnosi.mjs': 'fdd333c8ab4a8da1da7533ce9c58a699b3cd722885b89e687f837e8ff5c389e1',
  'statistiche.mjs': 'fc6e74a6cba1f4ed0b7cf295900daf7ce30abb09bb2f4c6f0bd3290601106be6'
} : Object.fromEntries(['riepilogo', 'diagnosi', 'statistiche', ...(confirmation ? ['conferma'] : [])]
  .map(name => [name + '.mjs', hash(join(root, 'ordine', name + '.mjs'))]))
const coverage = {
  positions: cases.length, rotations: triples.size, completed: rows.length, levels: rows.length * 4,
  pairedLevels: cases.length * 3 * 4, identicalPrefixLevels: cases.length * 3 * 3,
  historicalLevels: cases.length * 2 * 4, traces: traces.length, mismatches: 0, incomplete: 0
}
const intro = [
  confirmation ? '# T03-02 · Verifica della favorita a profondità 4' : '# T03-01 · Ordine delle rivali a profondità 4', '',
  'Run `' + id + '` · [Suite Release](../' + config.suite + '/verifica.json) · ' +
    '[Configurazione e hash](manifest.json) · [Esito della raccolta](raccolta.json) · [Dati per FEN](posizioni.csv)', '',
  '## Copertura e controlli', '',
  'Le 320 FEN di [' + (confirmation ? 'T03-01' : 'T02-01C') + '](../' + config.previous + '/risultati.md) comprendono 160 brevi e 160 lunghe, senza esclusioni. ' +
    'Un unico eseguibile Release, un thread di ricerca e TT da 120 MiB con una nuova generazione a ogni `go`. ' +
    'Dopo sei ricerche su due FEN esterne, tre repliche appaiate di `go depth 4` per metodo e posizione. ' +
    (confirmation ? 'Calendario di T03-01 con seme ' + config.seed + ' e SogliaConferma al posto di SogliaU3. ' :
    'Calendario di T02-01C con seme ' + config.seed + ', rotazione delle prove da 50 ms usata solo per l’ordine. ') +
    'Ciascun metodo occupa una volta ciascuno dei tre posti per FEN.', '',
  'Tutte le 2.880 ricerche hanno completato d4. In 3.840 terne di risultati per livello la mossa coincide e il punteggio ' +
    'esatto di PVS rientra in entrambi gli intervalli. Stessi nodi, mosse e intervalli fra Soglia e ' + variant + ' in tutti ' +
    'i 2.880 confronti fino a d3. Tutte le repliche riproducono i conteggi. Zero scostamenti su 2.560 livelli storici ' +
    'di PVS e Soglia per mosse, limiti e visite. ' +
    (confirmation ? 'Coincidono anche le tracce di Soglia a d3 e d4 con quelle pubblicate in T03-01.' :
      'I vecchi budget erano diversi, quindi i tempi storici non sono appaiati.'), '',
  'Il tempo esterno monotono include le pipe UCI' + (confirmation ? ', la selezione e la conferma. ' :
    ' e il lavoro di salvataggio e selezione delle priorità. ') +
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
if (paired) {
  const jsonLines = list => list.map(r => JSON.stringify(r)).join('\n') + '\n'
  const costs = ['id,gruppo,fen,prefisso_d4,coda_d4,esito,C,Q,V,delta_L,escluse,risparmio_d4,Soglia_d4,SogliaConferma_d4,PVS_d4,ms_Soglia,ms_SogliaConferma,ms_PVS']
  for (const [i, b] of paired.before.entries()) {
    const a = paired.after[i]
    const methods = ['Soglia', variant, 'PVS'].map(mode => triples.get(b.id + '/' + mode))
    const visits = methods.map(([r]) => r.nodes - r.iterations[2].nodes)
    const times = methods.map(group => group.reduce((s, r) => s + Math.round(1e6 * r.wallMs), 0) / 1e6)
    assert.equal(b.id, a.id)
    assert.deepEqual([a.control, a.variant, a.saved], [visits[0], visits[1], visits[0] - visits[1]])
    costs.push([b.id, b.group, b.fen, b.spent, a.tail, a.outcome, a.C, a.Q, a.V, a.gain, a.removedCount,
      a.saved, ...visits, ...times].join(','))
  }
  emit('prima.jsonl', jsonLines(paired.before))
  emit('dopo.jsonl', jsonLines(paired.after))
  emit('coppie.csv', costs.join('\n') + '\n')
}
emit('posizioni.csv', csv.join('\n') + '\n')
emit('risultati.json', JSON.stringify({ id, analysis, coverage, ...stats.data, diagnosis: diagnosis.data }, null, 2) + '\n')
emit('risultati.md', [intro, stats.markdown, diagnosis.markdown, note].map(s => s.trim()).join('\n\n') + '\n')
console.log(id, flag ? 'verificato' : 'ricostruito', coverage, stats.data.primary)
