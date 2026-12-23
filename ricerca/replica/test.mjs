import assert from 'node:assert/strict'
import { parseLine } from './campione.mjs'
import { calendar, expected, flatten, modes } from './protocollo.mjs'
import { indexPositions, keys } from './simmetrie.mjs'

const p = (id, game, fen) => ({ id, game, fen, ...keys(fen) })
const root = p('abc01', 'Ab3d4567', '4k3/8/8/2pP4/8/8/8/4K3 w - c6 0 12')
const seen = indexPositions([root])
const collision = fen => seen.collision(p('abc02', 'Ab3d4568', fen))
assert.equal(seen.collision(root), 'id')
assert.equal(seen.collision({ ...root, id: 'abc02' }), 'partita')
assert.equal(collision(root.fen), 'fen')
assert.equal(collision('4k3/8/8/2pP4/8/8/8/4K3 w - c6 0 28'), 'trasposizione')
assert.equal(collision('4k3/8/8/2pP4/8/8/8/4K3 w - - 0 12'), undefined)
assert.equal(collision('4k3/8/8/8/2Pp4/8/8/4K3 b - c3 0 12'), 'simmetria')
assert.equal(collision('3k4/8/8/4Pp2/8/8/8/3K4 w - f6 0 12'), 'simmetria')
assert.equal(collision('3k4/8/8/8/4pP2/8/8/3K4 b - f3 0 12'), 'simmetria')
assert.equal(collision('4k3/8/8/8/2pP4/8/8/4K3 b - c3 0 12'), undefined)
const orbit = fen => keys(fen).orbit
const castling = orbit('r3k3/8/8/8/8/8/4P3/4K2R w Kq -')
assert.equal(castling, orbit('4k2r/4p3/8/8/8/8/8/R3K3 b Qk -'))
assert.notEqual(castling, orbit('r3k3/8/8/8/8/8/4P3/4K2R w K -'))
assert.notEqual(castling, orbit('3k3r/8/8/8/8/8/3P4/R2K4 w Qk -'))
assert.equal(orbit('k7/8/8/1R6/8/8/8/6K1 b - -'), orbit('k7/3R4/8/8/8/8/7K/8 b - -'))
assert.equal(orbit('k7/8/8/1R6/8/8/8/6K1 b - -'), orbit('K7/8/8/1r6/8/8/8/6k1 w - -'))

const candidate = (tags, moves = 'a b c d', url = 'game/Ab3d4567/black') =>
  parseLine(['abc01', 'fen', moves, 0, 0, 0, 0, tags, 'https://lichess.org/' + url + '#12', 'A B', ''].join(','), 0)
assert.equal(candidate('middlegame crushing').game, 'Ab3d4567')
assert.equal(candidate('middlegame advantage', 'a b c d', 'Ab3d4567').game, 'Ab3d4567')
assert.equal(candidate('middlegame advantage').family, 'A')
assert.equal(candidate('middlegame advantage').group, 'breve')
assert.equal(candidate('middlegame advantage', 'a b c d e').group, null)
assert.equal(candidate('middlegame crushing', 'a b c d e f').group, 'lunga')
for (const tags of ['middlegame advantage', 'middlegame crushing']) assert(candidate(tags).tactical)
for (const tags of ['middlegame advantage mate', 'middlegame', 'advantage', 'middlegame disadvantage'])
  assert(!candidate(tags).tactical)
assert.throws(() => candidate('middlegame advantage', 'a b c d', 'abcdefg'))

const cases = Array.from({ length: 960 }, (_, id) => ({ id }))
const plan = calendar(cases, [{ id: 'a' }, { id: 'b' }])
assert.equal(flatten(plan).length, Object.values(expected).reduce((a, b) => a + b))
assert.deepEqual(calendar(cases, [{ id: 'a' }, { id: 'b' }]), plan)
for (let i = 0; i < plan.misure.length; i += 3) {
  const block = plan.misure.slice(i, i + 3)
  assert.deepEqual(block.map(t => t.slot), [1, 2, 3])
  assert.deepEqual(block.map(t => t.mode).sort(), modes)
  assert(block.every(t => t.id === block[0].id && t.rep === 1 + Math.floor(i / 2880) && t.budget === 'd4'))
}
assert.throws(() => calendar(cases.slice(1), [{ id: 'a' }, { id: 'b' }]))
console.log('OK · campi Lichess, filtri, partite, trasposizioni, simmetrie, arrocco, en passant e calendario')
