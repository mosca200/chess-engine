import assert from 'node:assert/strict'

const swap = c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()
const files = 'abcdefgh'

// L'ingresso è la FEN normalizzata da chess.js dopo la prima mossa.
// Si conservano i diritti e solo un eventuale en passant legale.
export function keys(fen) {
  const [board, turn, rights, ep] = fen.split(' ')
  const cells = board.replaceAll('/', '').replace(/\d/g, n => '.'.repeat(+n))
  assert.equal(cells.length, 64)
  const free = rights === '-' && ep === '-' && !/[pP]/.test(cells)
  const key = [board, turn, rights, ep].join(' ')
  let orbit = key

  // Con arrocco il re deve restare sulla colonna e. Con pedoni, il verso
  // di avanzamento determina sia l'asse sia lo scambio dei colori.
  for (const transpose of free ? [false, true] : [false]) {
    for (const flipX of rights === '-' ? [false, true] : [false]) {
      for (const flipY of [false, true]) {
        for (const invert of free ? [false, true] : [flipY]) {
          const result = Array(64)
          function transform(x, y) {
            if (transpose) [x, y] = [y, x]
            return (flipX ? 7 - x : x) + 8 * (flipY ? 7 - y : y)
          }
          for (let i = 0; i < 64; i++) result[transform(i % 8, i >> 3)] = invert ? swap(cells[i]) : cells[i]
          const placement = result.join('').match(/.{8}/g).join('/').replace(/\.+/g, s => String(s.length))
          const castling = invert && rights !== '-'
            ? [...'KQkq'].filter(c => rights.includes(swap(c))).join('') : rights
          let target = ep
          if (ep !== '-') {
            const index = transform(files.indexOf(ep[0]), 8 - Number(ep[1]))
            target = files[index % 8] + (8 - (index >> 3))
          }
          const side = invert ? (turn === 'w' ? 'b' : 'w') : turn
          const candidate = [placement, side, castling, target].join(' ')
          if (candidate < orbit) orbit = candidate
        }
      }
    }
  }
  return { key, orbit }
}

export function indexPositions(items = []) {
  const ids = new Set(), games = new Set(), fen = new Set(), positions = new Set(), orbits = new Set()
  function add(p) {
    ids.add(p.id)
    games.add(p.game)
    fen.add(p.fen)
    positions.add(p.key)
    orbits.add(p.orbit)
  }
  for (const p of items) add(p)
  function collision(p) {
    if (ids.has(p.id)) return 'id'
    if (games.has(p.game)) return 'partita'
    if (fen.has(p.fen)) return 'fen'
    if (positions.has(p.key)) return 'trasposizione'
    if (orbits.has(p.orbit)) return 'simmetria'
  }
  return { ids, games, fen, positions, orbits, add, collision }
}
