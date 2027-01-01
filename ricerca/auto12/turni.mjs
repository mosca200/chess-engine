import assert from 'node:assert/strict'
import { gameFromStart, legalAnswer, position, renderPGN, settings } from '../banco/partite.mjs'
import { ora } from '../pilota/archivio.mjs'
import { digest, limiti } from '../auto01/coda.mjs'
import { nuovoConto, paga } from '../auto03/partite-turni.mjs'
import { valuta, punto } from '../auto03/ricerca.mjs'

import { nuovo, chiave, indicizza, go } from '../auto08/turni.mjs'
import { estrai } from './strategie.mjs'

export { nuovo, chiave, indicizza, go }
const quota = limiti.nodes

// L'indice dipende solo dalle coordinate, mai dalla posizione, dall'avversario
// o dal credito. Il saldo determina la colonna della riga già sorteggiata.
function richiesta({ref,r,conti,strategie,input,modello}) {
  const colore = ref.board.turn() === 'w' ? 'bianco' : 'nero'
  const engine = r[colore], {credito: creditoPrima,turni} = conti[engine]
  const estrazione = engine==='B1' || engine==='B2'
    ? estrai(input,engine,r.apertura,colore,turni+1,creditoPrima) : null
  const processo = estrazione ? 'K'+estrazione.richiesta : engine
  const tipo = engine==='C' ? 'C' : 'A'
  const fen = ref.board.fen()
  assert(Object.hasOwn(modello,processo))
  const politica = digest([engine,strategie[engine],processo,modello[processo],
    estrazione && [r.apertura,colore,turni+1,estrazione]])
  const options = [...settings('PVS'), 'setoption name ProfileSearch value Off']
  if (tipo === 'A') options.push('credito ' + creditoPrima)
  return { engine, fen, ply: ref.moves.length + 1, position: position(ref.moves), go,
    timeoutMs: limiti.timeoutMs, options, tipo, processo, politica, estrazione, creditoPrima }
}

function applica(stato, q, raw) {
  const {ref,conti,modelli} = stato
  const { tipo, creditoPrima } = q, conto = conti[q.engine]
  const a = tipo === 'A' ? valuta(raw, tipo, creditoPrima, modelli[q.processo]) : null
  const v = legalAnswer(ref.board, a ? { lines: a.canoniche, ns: raw.ns } : raw, 'PVS', ref.history)
  assert(!raw.lines.some(s => s.startsWith('info string interval ')))
  assert.equal(v.open,0)
  assert(v.decisions <= 128)
  if (a) {
    // Comprende punto di intervento, segnali, uscite intere, decisione e tetto.
    assert.equal(a.nodes, v.nodes)
    paga(conto, tipo, a)
  } else {
    assert(v.nodes === quota || (v.decisions === 128 && v.nodes > 0 && v.nodes < quota))
    conto.turni++
    conto.spese += v.nodes
    conto.credito += quota - v.nodes
  }
  assert(Number.isSafeInteger(conto.spese) && conto.credito >= 0)
  assert.equal(conto.credito, creditoPrima + quota - v.nodes)
  assert.equal(conto.credito, conto.turni * quota - conto.spese)
  const p = punto(v.levels)
  const utile = p ? {d:p.depth,n:p.nodes,mossa:p.move} : null
  const effettiva = a?.traccia.a ?? 1
  if (q.estrazione) assert.equal(effettiva, utile ? q.estrazione.richiesta : 1)
  if (!utile) assert.equal(effettiva,1)
  ref.play(v.move)
  return { ...q, lines: [...raw.lines], ns: raw.ns, move: v.move, nodi: v.nodes,
    creditoDopo: conto.credito, utile, effettiva, traccia: a?.traccia ?? null }
}

// L'evento nomina la prova. Il secondo campo del piano PGN viene
// letto da renderPGN per il tag Event e non viene mai inviato al motore.
function pgn(g, ref) {
  const headers = { Event: 'AUTO-12 ' + go, Site: 'Locale', Date: '????.??.??', Round: String(g.id),
    White: g.bianco, Black: g.nero, Result: g.result, Termination: g.reason }
  for (const [k,v] of Object.entries(headers)) ref.board.setHeader(k, v)
  return ref.board.pgn({ maxWidth: 80 })
}

export function ricostruisci(g, r, contesto, regole) {
  const { replies, tempi, inizio, fine, final, result, reason, pgn: testo, ...dati } = g
  assert.deepEqual({ ...dati, replies: [], tempi: [] }, nuovo(r, g.flusso, contesto))
  assert.equal(tempi.length, replies.length)
  if (replies.length) assert(Number.isFinite(Date.parse(inizio)))
  const ref = gameFromStart(r.mosse)
  assert.equal(ref.board.fen(), r.fen)
  const conti = { [r.bianco]: nuovoConto(), [r.nero]: nuovoConto() }
  const stato = { ref, r, conti, modello:contesto.modello, strategie: contesto.strategie, ...regole }
  for (const reply of replies) {
    assert(!ref.end(), 'Turno dopo il termine')
    const { lines, ns } = reply
    const q = richiesta(stato)
    assert.deepEqual(applica(stato, q, { lines, ns }), reply)
  }
  const end = ref.end()
  if (end) {
    assert(replies.length && Number.isFinite(Date.parse(fine)) && inizio <= fine)
    assert.deepEqual(end, { result, reason })
    assert.equal(ref.board.fen(), final)
    const piano = { round: r.id, white: r.bianco, black: r.nero, options: [null, 'AUTO-12'], go }
    assert.equal(renderPGN(ref, piano, end), testo)
  } else {
    for (const k of ['fine','final','result','reason','pgn']) assert(!Object.hasOwn(g,k))
  }
  return stato
}

export async function esegui(g, stato, motori, sessione, timer, persisti, fermo, ricerche = new Map()) {
  let richiestaUci
  async function registra(q, raw, inizio, fine, da) {
    richiestaUci = { ...q, ...raw }
    const reply = applica(stato, q, raw)
    g.replies.push(reply)
    g.tempi.push(da ? [sessione, fine, fine, da] : [sessione, inizio, fine])
    const end = stato.ref.end()
    if (end) {
      assert(end.result !== '*')
      Object.assign(g, end, { fine: ora(), final: stato.ref.board.fen() })
      g.pgn = pgn(g, stato.ref)
    }
    await persisti(g)
  }
  async function cerca(q) {
    const m = motori[q.processo]
    const raw = await m.search(q)
    const fine = timer()
    richiestaUci = { ...q, ...raw }
    assert.deepEqual(m.sent.splice(0), [[...q.options, q.position, 'isready'].join('\n'), go, 'isready'])
    await registra(q, raw, m.invio(), fine)
    return raw
  }
  try {
    assert(!g.result && g.id === stato.r.id)
    g.inizio ??= ora()
    while (!fermo()) {
      const q = richiesta(stato)
      richiestaUci = q
      if (fermo()) return null
      const k = chiave(g, q), nota = ricerche.get(k)
      if (nota) {
        assert.notEqual(nota.id, g.id)
        const raw = await nota.risposta
        const fine = timer()
        await registra(q, raw, fine, fine, nota.id)
      } else {
        // La promessa condivisa include il salvataggio della fonte. Un guasto
        // non lascia mai un riuso pubblicato senza l'originale recuperabile.
        const risposta = cerca(q)
        ricerche.set(k, { id: g.id, risposta })
        await risposta
      }
      if (g.result) return g
    }
    return null
  } catch (e) {
    if (!e.partita) {
      e.partita = g
      e.richiesta = richiestaUci
    }
    throw e
  }
}
