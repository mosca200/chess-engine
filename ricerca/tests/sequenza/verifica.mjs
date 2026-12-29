import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { cases, checkSet, seed } from './casi.mjs'
import { compare, mutations } from './confronto.mjs'
import { readCases, sha256 } from './lettura.mjs'

// Gli attesi di d1fe94f si leggono soltanto. Anche una ricompilazione
// dopo aver cambiato il file deve lasciare la verifica in errore.
function frozen() {
  const packed = readFileSync(new URL('./attesi.jsonl.gz', import.meta.url))
  const digest = sha256(packed)
  assert.equal(digest, '37cfa359dfdcb98a4dfd3a89efb6ef896b426e8f732c5ae2c22eb431126298b0',
    'Impronta degli attesi errata')
  const bytes = gunzipSync(packed)
  assert.equal(sha256(bytes), 'd4f052e506f28701ce6111e4c147b9330362dc0c40a62ebf51d88d6b2f8dc9ee')
  console.log('Sequenze d1fe94f, SHA-256', digest)
  return bytes.toString('utf8').trimEnd().split('\n')
}

function special(records) {
  const parent = id => records.get(id).first
  const moves = id => parent(id).moves
  const state = id => parent(id).state
  const made = (id, move) => records.get(id).branches[moves(id).indexOf(move)].made.state
  assert(moves('inchiodatura').includes('e2e8*') && !moves('inchiodatura').includes('e2d2'))
  assert(state('evasione').check)
  assert.deepEqual(moves('evasione'), ['h8g8'])
  assert(state('doppio').check && moves('doppio').length && moves('doppio').every(m => m.startsWith('e1')))
  assert(moves('transito').includes('e1c1') && !moves('transito').includes('e1g1'))
  for (const id of ['ep-legale', 'ep-inchiodato', 'ep-spinta']) {
    const ep = state(id), none = state(id + '-senza')
    assert.equal(ep.fen.replace(/ [a-h][36] /, ' - '), none.fen)
    assert.equal(ep.key !== none.key, id === 'ep-legale')
    assert.equal(moves(id).includes('e5d6*'), id === 'ep-legale')
  }
  for (const piece of 'qrbn') {
    assert(moves('promozioni').includes('a7a8' + piece))
    assert(moves('promozioni').includes('a7b8' + piece + '*'))
  }
  assert.equal(state('stallo').result, 'Stalemate')
  assert.deepEqual(moves('forzata'), ['a1a2*'])
  assert.equal(state('forzata').result, 'Dead')
  assert.equal(made('forzata', 'a1a2*').result, 'Dead')
  assert.equal(state('muro').result, 'Ongoing') // Limite noto del criterio locale.

  const third = state('triplice'), loaded = state('senza-storia')
  assert.equal(third.fen, loaded.fen)
  assert.equal(third.key, loaded.key)
  assert.notEqual(third.history, loaded.history)
  assert.deepEqual(moves('triplice'), moves('senza-storia'))
  assert(loaded.repetitions === 1 && !loaded.claim)
  assert(!state('pre-triplice').claim)
  assert.deepEqual(made('pre-triplice', 'f6g8'), third)
  assert(third.repetitions === 3 && third.claim && third.result === 'Ongoing')
  const fifth = state('quintupla')
  assert(fifth.repetitions === 5 && fifth.result === 'Fivefold' && !fifth.claim)
  const fifty = made('prima-50', 'a1b1'), limit = made('prima-75', 'a1b1'), mate = state('matto-75')
  assert(!state('prima-50').claim && fifty.claim && fifty.result === 'Ongoing')
  assert(state('prima-75').claim && !limit.claim && limit.result === 'SeventyFive')
  assert(mate.check && !mate.claim && mate.result === 'Mate')
  assert.deepEqual([fifty, limit, mate].map(s => s.fen.split(' ')[4]), ['100', '150', '150'])
}

export function verifySequence(program) {
  const expected = frozen()
  const tests = cases()
  assert.equal(expected.length, tests.length)
  const records = new Map()
  const histories = new Set()
  let i = 0, sample = 0, moves = 0, replies = 0
  for (const { test, actual } of readCases(program, tests)) {
    const ref = JSON.parse(expected[i++])
    assert.deepEqual(test, ref.test, 'Input diverso ' + test.id)
    compare(test, ref, actual)
    checkSet(test, actual.first)
    mutations(program, test, ref, actual)
    if (!test.id.includes('/')) records.set(test.id, actual)
    if (test.id.startsWith('storia/')) histories.add(actual.first.state.key)
    if (test.id.startsWith('fen/')) sample += actual.first.moves.length
    moves += actual.first.moves.length
    for (const { made } of actual.branches) replies += made.moves.length
  }
  assert.equal(i, 1622)
  assert.equal(records.size, 22)
  assert.equal(histories.size, 576, 'Posizioni con storia non distinte')
  assert.equal(sample, 33932)
  special(records)
  console.log('OK sequenze seed=' + seed + ' FEN=1024 mosse=' + sample +
    ' storie=576 (288+288) mirate=' + records.size + ' casi=' + i +
    ' make/undo=' + moves + ' risposte=' + replies + ' differenze=0')
}

if (import.meta.main) verifySequence(process.argv[2])
