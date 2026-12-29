import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { path } from './base.mjs'
import { engineTrace } from './uci.mjs'

// Alterazioni solo su copie in memoria. Il controllo completo aggiunge
// il confronto con le mosse legali, gli eventi e gli orologi del PGN.
const trace = gunzipSync(readFileSync(path('arbitro.log.gz'))).toString().replaceAll('\r', '')

test('tracce UCI distinte e avvisi riscontrati sulle varianti di Stockfish', () => {
  const { engines, warnings, searches } = engineTrace(trace)
  assert.equal(engines.Andrea.moves, 8988)
  assert.equal(engines.Stockfish.moves, 9028)
  assert.equal(warnings.length, 4315)
  assert(warnings.every(i => searches[i - 1].name === 'Stockfish'))
})

function reject(before, after) {
  const changed = trace.replace(before, after)
  assert(changed !== trace)
  assert.throws(() => engineTrace(changed), assert.AssertionError)
}

test('rifiuta impostazioni UCI sbagliate o assegnate al motore sbagliato', () => {
  reject('setoption name UCI_Elo value 1800', 'setoption name UCI_Elo value 1900')
  reject('Andrea <--- setoption name SearchMode value PVS', 'Andrea <--- setoption name Hash value 120')
  reject('ttbytes 125829120 ', 'ttbytes 125829121 ')
  reject('NNUE evaluation using nn-1a298aa575a0.nnue', 'NNUE evaluation using diversa.nnue')
})

test('rifiuta comandi di ponder e avvisi di altra natura', () => {
  reject('Stockfish <--- isready', 'Stockfish <--- ponderhit')
  reject('Warning; Bestmove does not match beginning of last PV', 'Warning; Illegal move')
})
