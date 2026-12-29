import assert from 'node:assert/strict'
import { plan } from './base.mjs'

// Ogni punteggio è visto da chi ha effettuato la mossa forzata. I simboli
// distinguono i due esiti di matto senza trasformarne la distanza in cp.
export function score(child, depth, rootClaim) {
  if (child.terminal) return child.terminal === 'checkmate' ? 'M+' : 0
  // La radice può reclamare dichiarando questa mossa e il figlio può
  // reclamare subito dopo. Con reclami ottimali il valore è esattamente zero.
  if (child.claim) return 0
  const level = child.levels[depth - 1]
  assert(level && level.depth === depth && level.lower === level.upper, 'Livello AlphaBeta non esatto')
  const value = -level.lower
  if (rootClaim && value <= 0) return 0
  if (Math.abs(value) >= 30000 - 256) return value > 0 ? 'M+' : 'M-'
  assert(Math.abs(value) <= 28000)
  return value || 0
}

export function evaluate(moves, children, required, rootClaim) {
  const selected = moves.map(move => {
    assert(children.has(move), 'Figlio mancante ' + move)
    return children.get(move)
  })
  const estimates = selected.filter(c => !c.terminal && !c.claim)
  const d = estimates.length ? Math.min(...estimates.map(c => c.levels.length)) : null
  const depth = d === null ? null : d + 1
  const status = d === null ? 'certo' : d === 0 || depth <= required ? 'incerto' : 'stima'
  const values = selected.map(c => d === 0 && !c.terminal && !c.claim ? null : score(c, d, rootClaim))
  return { status, depth, values }
}

// +1 a favore di SogliaConferma. Anche due matti dello stesso segno a
// distanze diverse sono un pareggio nel criterio del piano.
export function advantage(pvs, soglia) {
  if (pvs === soglia) return 0
  if (pvs === 'M-' || soglia === 'M+') return 1
  if (pvs === 'M+' || soglia === 'M-') return -1
  const gap = soglia - pvs
  return Math.abs(gap) >= plan.analysis.difference ? Math.sign(gap) : 0
}

export function commonError([pvs, soglia, ref]) {
  if (ref === 'M+') return pvs !== 'M+' && soglia !== 'M+' ? 'matto' : 'no'
  if (ref === 'M-') return 'no'
  const loss = value => typeof value === 'number' && ref - value >= plan.analysis.common
  if (loss(pvs) && loss(soglia)) return 'cp'
  // Un matto subito rispetto a una linea ordinaria non ha una distanza in
  // centipedoni. Lo segnaliamo a parte se anche l'altro metodo perde.
  if ([pvs, soglia].every(v => v === 'M-' || loss(v))) return 'matto-contrario'
  return 'no'
}

export function judge(item, pair) {
  const { PVS: p, SogliaConferma: s } = pair
  const moves = [p.bestmove, s.bestmove]
  const ref = item.free.bestmove
  const assess = list => evaluate(list, item.children, Math.max(p.depth, s.depth), item.state.claim)
  const duel = moves[0] === moves[1] ? { status: 'uguali', depth: null, values: [] } : assess(moves)
  const sign = ['certo', 'stima'].includes(duel.status) ? advantage(...duel.values) : 0
  // La mossa suggerita dalla ricerca libera viene sempre rivalutata sul
  // figlio. Può cambiare la profondità comune solo nel confronto a tre.
  const triple = moves.includes(ref) ? { status: 'coincide', depth: null, values: [] } : assess([...moves, ref])
  const common = triple.status === 'coincide' ? 'no' :
    triple.status === 'incerto' ? 'incerto' : commonError(triple.values)
  return { duel, sign, triple, common }
}
