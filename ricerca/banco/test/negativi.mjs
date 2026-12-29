// Controlli semantici sui grezzi pubblicati, con alterazioni solo in memoria.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { factory } from '../confronto.mjs'
import { verifyMate } from '../orologi.mjs'
import { positions } from '../piano.mjs'

const rev1 = '20261229T140529307Z-R01-REV1/confronto'
const r01 = '20261224T104958708Z-R01/'
const read = file => readFileSync(new URL('../../runs/' + file, import.meta.url))
const rows = (run, phase) => gunzipSync(read(run + '/grezzi/' + phase + '.jsonl.gz'))
  .toString().trimEnd().split('\n').map(line => JSON.parse(line))

// Mostra tutti i falsi positivi anche sulla versione precedente.
let rejected = 0, errors = 0
function reject(label, check, reason) {
  try { check() } catch (error) {
    if (!(error instanceof assert.AssertionError)) throw error
    if (reason) assert.match(error.message, reason)
    rejected++
    return
  }
  console.log('ERRORE, accettato', label)
  errors++
}

const parity = rows(r01 + 'parita', 'mate')
const [stopped, refused] = rows(r01 + 'finale', 'mate')
const modern = rows(rev1, 'mate')
assert.equal(parity.length, 2)
assert.equal(modern.length, 2)
for (const { raw } of [...parity, stopped]) assert.equal(verifyMate(raw, false).forcedStop, true)
for (const { raw } of [refused, ...modern]) assert.equal(verifyMate(raw, true).rejected, true)
console.log('go mate 1 con recupero d2 verificato per 3 stop storici e 3 rifiuti')

for (const diagnostic of ['materiale insufficiente', 'parametro go non supportato matelimit',
  'parametro non valido per mate']) {
  const copy = structuredClone(modern[0].raw)
  copy.response.lines[0] = 'info string errore ' + diagnostic
  reject(diagnostic, () => verifyMate(copy, true), /Diagnostica go mate/)
}
for (const [label, change] of [
  ['falso stallo', r => r.lines.unshift('info string terminal stalemate')],
  ['falso reclamo', r => r.lines.unshift('info string draw claim available now')],
  ['stop', r => r.stopNs = 1],
  ['matto fittizio', r => r.lines[1] = r.lines[1].replace('score cp 0', 'score mate 1')],
  ['punteggio fuori scala', r => r.lines[1] = r.lines[1].replace('score cp 0', 'score cp 90000')],
  ['tempi invertiti', r => r.lines[0] = r.lines[0].replace('time 0', 'time 99')],
  ['valutazioni in eccesso', r => r.lines[2] = r.lines[2].replace('evaluations 59', 'evaluations 900')],
  ['visite in eccesso', r => r.lines[2] = r.lines[2].replace('total nodes 81', 'total nodes 82')],
  ['domanda interrotta', r => r.lines[2] = r.lines[2].replace('interrupted 0', 'interrupted 1')]
]) {
  const copy = structuredClone(modern[0].raw)
  change(copy.recovery)
  assert.notDeepEqual(copy.recovery, modern[0].raw.recovery)
  reject('ripartenza con ' + label, () => verifyMate(copy, true), /Ripartenza/)
}
console.log('go mate 1, alterazioni respinte', rejected, 'scostamenti', errors)

const { plan, sample } = JSON.parse(read(rev1 + '/manifesto.json'))
const { verify } = factory(plan, positions(plan, sample))
const terminals = rows(rev1, 'edges').filter(({ row }) => row.id !== 'inizio')
assert.equal(terminals.length, 12)
assert(terminals.some(({ row }) => row.id === 'matto' && row.go === 'go nodes 4096'))
const work = ['qnodes', 'tthits', 'probes', 'researches', 'evaluations', 'decisions', 'open', 'questions', 'interrupted']
for (const { row, raw } of terminals) {
  const check = pair => verify('edges', row, pair)
  const nodes = row.go === 'go nodes 0' ? 0 : 1
  assert.equal(check(raw).nodes, nodes)
  const variable = structuredClone(raw)
  variable.old.lines[1] = variable.old.lines[1].replace(/time \d+/, 'time 42').replace(/peakbytes \d+/, 'peakbytes 200000000')
  assert.equal(check(variable).nodes, nodes)
  function mutate(label, from, to, reason) {
    const pair = structuredClone(raw)
    for (const { lines } of Object.values(pair)) {
      assert(lines[1].includes(from))
      lines[1] = lines[1].replace(from, to)
    }
    reject([row.id, row.go, label].join(' · '), () => check(pair), reason)
  }
  for (const key of work) {
    const value = key === 'questions' ? 900 : 1
    mutate(key + ' ' + value, key + ' 0', key + ' ' + value, key === 'questions' ? /terminale.*questions/ : undefined)
  }
  mutate('visite', 'total nodes ' + nodes, 'total nodes ' + (1 - nodes), /Visite alla radice terminale/)
  mutate('TT', 'ttbytes 125829120', 'ttbytes 0')
  if (row.id === 'settantacinque') {
    const pair = structuredClone(raw)
    for (const { lines } of Object.values(pair)) lines[2] = 'bestmove 0000'
    reject('riserva assente ' + row.go, () => check(pair), /Risposta illegale/)
  }
}
console.log('Terminali REV1, 12 originali e 12 varianti di tempo e memoria accettate')
console.log('Totale alterazioni respinte', rejected, 'scostamenti', errors)
if (errors) process.exitCode = 1
