import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blocked, family } from './famiglie.mjs'
import { interleave } from './aperture.mjs'
import { pairedGames } from '../passati/statistiche.mjs'
import { stopping, trajectory, verifyPrinted } from './analisi.mjs'
import { Chess } from '../qualita/base.mjs'
import { checkEnd } from './partite.mjs'
import { limit } from './sprt.mjs'

test('grafie, sottovarianti e famiglie riservate', () => {
  for (const name of ['Réti Opening: Advance Variation', 'Reti_Opening', 'Indian Defense: Budapest Gambit',
    'Sicilian Defense: Najdorf Variation', "King's Gambit Accepted", 'Slav Defense', 'Semi-Slav Defense'])
    assert(blocked.has(family(name)), name)
  assert.equal(family('Latvian Gambit'), family('Latvian Gambit Accepted'))
  assert(!blocked.has(family('Latvian Gambit')))
  assert.notEqual(family('English Defense'), family('English Opening'))
})

test('ordine interno delle famiglie e alternanza', () => {
  const input = ['a', 'a', 'a', 'b', 'c', 'c'].map((family, i) => ({ family, i }))
  const rows = interleave(input)
  for (const f of ['a', 'b', 'c'])
    assert.deepEqual(rows.filter(p => p.family === f), input.filter(p => p.family === f))
  assert(!rows.some((p, i) => rows[i - 1]?.family === p.family))
})

test('coppie complete, ordine cumulativo, partita singola rifiutata', () => {
  const book = Array.from({ length: 6 }, () => ({ family: 'a' }))
  const games = [[0, 0], [0, 0.5], [1, 0], [0.5, 0.5], [0.5, 1], [1, 1]]
    .flatMap((values, i) => values.map((points, j) => ({ opening: i + 1, white: !j, points })))
  const rows = trajectory(pairedGames(games, book))
  assert.deepEqual(rows[1].counts, [1, 1, 0, 0, 0])
  assert.deepEqual(rows.at(-1).counts, [1, 1, 2, 1, 1])
  assert.equal(rows.at(-1).total, 6)
  assert.throws(() => pairedGames(games.slice(0, -1), book))
  games[0].white = false
  assert.throws(() => pairedGames(games, book))
})

test('prematuro, prima soglia anche sul limite, estensione e tetto senza decisione', () => {
  const rows = Array.from({ length: 320 }, (_, i) => ({ n: i + 1, llr: 0 }))
  assert.equal(stopping(rows, 'completed'), 'inconcludente')
  assert.throws(() => stopping(rows.slice(0, 319), 'completed'))
  rows[319].llr = limit
  assert.equal(stopping(rows, 'sprt_h1'), 'positiva')
  assert.throws(() => stopping(rows, 'completed'))
  rows[73].llr = -limit
  assert.throws(() => stopping(rows, 'sprt_h1'))
  assert.equal(stopping(rows.slice(0, 74), 'sprt_h0'), 'negativa')
  assert.throws(() => stopping(rows.slice(0, 74), 'sprt_h1'))
})

test('lo stampato è un controllo, il verdetto usa il valore non arrotondato', () => {
  const rows = trajectory([{ white: 1, black: 0, points: 1 }, { white: 0, black: 1, points: 1 }])
  const text = 'Games: 4, Wins: 2, Losses: 2, Draws: 0, Points: 2.0\nPtnml(0-2): [0, 0, 2, 0, 0]\nLLR: -0.17'
  assert.equal(verifyPrinted(text, rows).length, 1)
  assert.throws(() => verifyPrinted(text.replace(/Ptnml.*\n/, ''), rows))
  assert.throws(() => verifyPrinted(text + '\n' + text, rows))
  assert.throws(() => verifyPrinted(text.replace('-0.17', '-0.12'), rows))
  assert.throws(() => verifyPrinted(text.replace('[0, 0, 2', '[1, 0, 1'), rows))
})

test('patta per 50 mosse e triplice simultanee, rifiuto della causa non verificata', () => {
  const board = new Chess(new Chess().fen().replace(' 0 1', ' 92 47'))
  const cycle = ['Nf3', 'Nf6', 'Ng1', 'Ng8']
  for (const move of [...cycle, ...cycle]) board.move(move)
  assert.deepEqual(checkEnd(board, 'Draw by fifty moves rule'), ['1/2-1/2', '50 mosse'])
  assert.deepEqual(checkEnd(board, 'Draw by 3-fold repetition'), ['1/2-1/2', 'triplice ripetizione'])
  assert.throws(() => checkEnd(board, 'Draw by insufficient mating material'))
  assert.throws(() => checkEnd(board, 'White mates'))
})
