// Autoprova del banco con due copie in memoria di ciascuna risposta UCI reale.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { factory } from '../confronto.mjs'
import { positionData } from '../piano.mjs'
import { parse } from '../risposta.mjs'
import { open } from '../sessione.mjs'

const [exe] = process.argv.slice(2)
assert(exe, 'Uso: node ricerca/banco/test/terminali.mjs percorso/motore.exe')
const plan = { configurations: { PVS: { mode: 'PVS', reuse: false } }, ttBytes: 120 * 2 ** 20 }
const cycle = ' b1c3 b8c6 c3b1 c6b8'
const ep = fifth => 'position startpos moves e2e4 e7e5 d2d4 e5d4 e4e5 ' + fifth + ' g1f3 f7f5' + cycle.repeat(4)
const positions = {
  matto: 'position fen 7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',
  stallo: 'position fen 7k/5Q2/6K1/8/8/8/8/8 b - - 0 1',
  settantacinque: 'position fen 7k/8/5KQ1/8/8/8/8/8 w - - 150 76',
  inizio: 'position startpos',
  cinquanta: 'position fen 7k/8/5KQ1/8/8/8/8/8 w - - 100 76',
  triplice: 'position startpos moves' + cycle.repeat(2),
  quintupla: 'position startpos moves' + cycle.repeat(4),
  inchiodata: ep('d8e7'),
  libera: ep('a7a6'),
  morta: 'position fen 7k/8/8/8/8/8/8/K7 w - - 0 1',
  forzata: 'position fen 8/8/8/8/8/8/r1k5/K7 w - - 0 2',
  precedenza: 'position fen 7k/6Q1/6K1/8/8/8/8/8 b - - 150 76'
}
const inputs = new Map(Object.entries(positions).map(([id, pos]) => [id, positionData(pos)]))
const pair = factory(plan, inputs)
const row = (id, go) => ({ id, code: 'PVS', go })
let checked = 0, rejected = 0, failed = 0

// Raccogliamo tutti gli scostamenti prima di fallire, per vedere anche le
// tre radici a 4096 e lo stallo inventato nella stessa esecuzione.
function check(id, go, raw, mutation) {
  const copy = structuredClone(raw)
  if (mutation) mutation(copy.lines)
  let error
  try {
    pair.verify('edges', row(id, go), { old: copy, new: structuredClone(copy) })
  } catch (e) {
    if (!(e instanceof assert.AssertionError)) throw e
    error = e
  }
  if (Boolean(error) !== Boolean(mutation)) {
    failed++
    console.error('ERRORE', id, go, mutation?.name ?? '', error?.message.split('\n')[0] ?? 'accettato')
  } else if (mutation) rejected++
  else checked++
}

console.log('SHA-256', createHash('sha256').update(readFileSync(exe)).digest('hex'))
const engine = await open(resolve(exe))
const search = (id, go) => engine.search(pair.request('edges', row(id, go)))
try {
  const reasons = { matto: 'checkmate', stallo: 'stalemate', settantacinque: '75 moves' }
  for (const [id, reason] of Object.entries(reasons)) {
    for (const go of ['go nodes 0', 'go nodes 1', 'go nodes 4096', 'go depth 2']) {
      const raw = await search(id, go)
      const result = parse(raw, 'PVS')
      assert.equal(raw.lines[0], 'info string terminal ' + reason)
      assert.equal(result.decisions, 0)
      assert.equal(result.nodes, go === 'go nodes 0' ? 0 : 1)
      if (id === 'settantacinque') assert(inputs.get(id).legal.includes(result.move))
      else assert.equal(result.move, '0000')
      console.log(id, go, reason, result.move, 'visite', result.nodes, 'livelli', result.decisions)
      check(id, go, raw)
    }
  }

  const one = await search('inizio', 'go nodes 1')
  check('inizio', 'go nodes 1', one)
  check('inizio', 'go nodes 4096', one, function visiteInsufficienti() {})
  check('inizio', 'go depth 2', one, function profonditaIncompleta() {})
  check('inizio', 'go depth 2', one, function falsoStallo(lines) {
    lines.unshift('info string terminal stalemate')
  })

  const go = 'go depth 2'
  for (const id of ['cinquanta', 'triplice', 'libera']) {
    const raw = await search(id, go)
    assert(raw.lines.includes('info string draw claim available now'))
    assert.equal(parse(raw, 'PVS').decisions, 2)
    check(id, go, raw)
    check(id, go, raw, function falsoTermine(lines) {
      lines[lines.indexOf('info string draw claim available now')] =
        'info string terminal ' + (id === 'cinquanta' ? '75 moves' : 'fivefold repetition')
    })
  }
  for (const [id, reason] of Object.entries({
    quintupla: 'fivefold repetition', inchiodata: 'fivefold repetition',
    morta: 'dead position', forzata: 'dead position', precedenza: 'checkmate'
  })) {
    const raw = await search(id, go)
    assert.equal(raw.lines[0], 'info string terminal ' + reason)
    check(id, go, raw)
  }

  const draw = await search('settantacinque', go)
  check('settantacinque', go, draw, function causaErrata(lines) { lines[0] = 'info string terminal stalemate' })
  check('settantacinque', go, draw, function causaAssente(lines) { lines.shift() })
  check('settantacinque', go, draw, function causaRipetuta(lines) { lines.unshift(lines[0]) })
  check('settantacinque', go, draw, function visitaErrata(lines) { lines[1] = lines[1].replace('nodes 1', 'nodes 2') })
  check('settantacinque', go, draw, function riservaAssente(lines) { lines[2] = 'bestmove 0000' })
  check('settantacinque', go, draw, function livelloFittizio(lines) {
    lines[1] = lines[1].replace('decisions 0', 'decisions 1')
    lines.unshift('info depth 1 score cp 0 nodes 1 time 0 pv ' + lines[2].split(' ')[1])
  })
} finally {
  await engine.close()
}
console.log('Risposte valide accettate', checked, 'coppie alterate respinte', rejected, 'scostamenti', failed)
if (failed) process.exitCode = 1
