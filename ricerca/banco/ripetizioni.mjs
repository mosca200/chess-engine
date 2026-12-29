// La FEN normale di chess.js 1.4.0 indica la casa en passant solo se
// almeno una presa è legale. Contano anche turno e diritti d'arrocco,
// mentre i due contatori finali non distinguono le posizioni.
export function recordPosition(history, board) {
  const key = board.fen().split(' ', 4).join(' ')
  const count = (history.get(key) ?? 0) + 1
  history.set(key, count)
  return count
}
