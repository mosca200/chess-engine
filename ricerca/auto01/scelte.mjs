import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse } from '../banco/risposta.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { C, p, predittore, rete, permuta, conserva, gameFromStart, sha } from './comune.mjs'

export const chiave = r => r.id + '/' + r.ply
export function campiona(pool) {
  assert(pool.length >= 320)
  const ordine = [...pool].sort((a,b) => b.priorita - a.priorita || a.id-b.id || a.ply-b.ply)
  const classe = (lista, motivo) => lista.map(r => ({ ...r, motivo }))
  const G2 = [...classe(ordine.slice(0, 192), 'divergenza e instabilità'),
    ...classe(permuta(ordine.slice(192), 11021).slice(0,64), 'esplorazione')]
  const R = classe(permuta(pool, 11022).slice(0,256), 'controllo casuale')
  const ids = new Set(G2.map(chiave))
  assert.equal(ids.size, 256)
  assert.equal(new Set(R.map(chiave)).size, 256)
  const comuni = R.map(chiave).filter(k => ids.has(k))
  return { G2, R, comuni }
}

// Rilegge soltanto lo sviluppo dopo che il gioco è terminato. Il motore
// durante le partite non vede le divergenze, le preferenze future o gli esiti.
export function seleziona(games, offline) {
  const pool = [], viste = new Set(), storie = new Map()
  assert.equal(games.length, 128)
  for (const [j, g] of games.entries()) {
    assert.equal(g.id, j+1)
    const ref = gameFromStart(g.mosse)
    for (const [i,q] of g.replies.entries()) {
      if (q.engine === 'G1' && i+1 < g.replies.length) {
        const fen = ref.board.fen(), key = keys(fen).orbit
        const a = parse(q, 'PVS').levels, b = parse(g.replies[i+1], 'PVS').levels
        if (!viste.has(key) && a.length >= 2 && b.length &&
          Math.abs(a.at(-1).lower) < 28001 && ref.board.moves().length >= 2) {
          viste.add(key)
          const stima = a.at(-1).lower, seguito = -b.at(-1).lower
          const divergenza = Math.abs(p(stima) - p(seguito))
          const cambi = a.slice(1).filter((l,k) => l.move !== a[k].move).length / (a.length - 1)
          const priorita = divergenza + .20 * cambi + .05 * (1 - 2 * Math.abs(.5 - p(stima)))
          const row = { id: g.id, ply: q.ply, fen, orbita: key, giocata: q.move,
            preferenze: a.map(l => l.move), stima, seguito, divergenza, cambi, priorita }
          pool.push(row)
          storie.set(chiave(row), [...ref.moves])
        }
      }
      ref.play(q.move)
    }
  }
  const scelte = campiona(pool)
  conserva('ammissibili.json.gz', pool, offline)
  conserva('scelte.json', { n: pool.length, sha256: sha(JSON.stringify(pool)), ...scelte }, offline)
  const unione = new Map()
  const delta = predittore(readFileSync(rete('G1')))
  for (const r of [...scelte.G2, ...scelte.R]) {
    const k = chiave(r)
    if (unione.has(k)) continue
    const storia = storie.get(k)
    const ref = ricostruisci(storia)
    assert.equal(ref.board.fen(), r.fen)
    const segno = ref.board.turn() === 'w' ? 1 : -1
    const alternative = ref.board.moves({verbose:true}).map(m => {
      const v = segno * (C(m.after) + delta(m.after))
      return { mossa: m.lan, ultimaPreferenza: r.preferenze.lastIndexOf(m.lan) + 1, stimaG1: v }
    }).sort((a,b) => b.ultimaPreferenza - a.ultimaPreferenza || b.stimaG1-a.stimaG1 ||
      (a.mossa < b.mossa ? -1 : a.mossa > b.mossa ? 1 : 0))
    assert.equal(alternative[0].mossa, r.giocata)
    unione.set(k, { id:r.id, ply:r.ply, fen:r.fen, storia, segno, giocata:r.giocata,
      rivale:alternative[1].mossa, alternative })
  }
  const radici = [...unione.values()].sort((a,b) => a.id-b.id || a.ply-b.ply)
  assert.equal(radici.length, 512-scelte.comuni.length)
  conserva('radici.json.gz', radici, offline)
  return { scelte, radici }
}

// I prefissi sono già passati per l'arbitro del banco. play ricostruisce
// tutte le ripetizioni, compresi i passaggi nel libro.
export function ricostruisci(storia) {
  const ref = gameFromStart([])
  for (const m of storia) ref.play(m)
  return ref
}