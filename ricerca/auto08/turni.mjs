import assert from 'node:assert/strict'
import { gameFromStart, legalAnswer, position, renderPGN, settings } from '../banco/partite.mjs'
import { ora } from '../pilota/archivio.mjs'
import { digest, limiti } from '../auto01/coda.mjs'
import { nuovoConto, paga } from '../auto03/partite-turni.mjs'
import { valuta } from '../auto03/ricerca.mjs'

const quota = limiti.nodes
export const go = 'go nodes ' + quota
const modo = tipo => tipo === 'S' ? 'SogliaConferma' : 'PVS'
const processo = tipo => tipo === 'A' ? 'A' : 'C'

export function nuovo(r, flusso, contesto) {
  const { impronta, eseguibili, pesi, modello, calendario } = contesto
  assert(Number.isSafeInteger(flusso) && flusso >= 1 && flusso <= limiti.flussi)
  assert.notEqual(r.bianco, r.nero)
  for (const id of [r.bianco, r.nero]) assert(Object.hasOwn(contesto.strategie, id))
  return { ...r, flusso, impronta, eseguibili, pesi, modello, calendario,
    contesto: digest(contesto), go, replies: [], tempi: [] }
}

function turno({ ref, r, conti, strategie }) {
  const engine = ref.board.turn() === 'w' ? r.bianco : r.nero
  const albero = strategie[engine]
  const credito = conti[engine].credito
  return { engine, argomenti: [albero, ref.board.fen(), credito] }
}

function richiesta({ ref, verifica }, { engine, argomenti }, tipo) {
  assert(['C', 'S', 'A'].includes(tipo))
  assert.equal(tipo, verifica(...argomenti), 'Scelta diversa al controllo indipendente')
  const [albero, fen, creditoPrima] = argomenti
  // Il processo di C e S è condiviso. Esplicitiamo l'intera configurazione anche
  // dopo un riuso, una ripresa o un cambio di colore. Solo A riceve il credito.
  const options = [...settings(modo(tipo)), 'setoption name ProfileSearch value Off']
  if (tipo === 'A') options.push('credito ' + creditoPrima)
  return { engine, fen, ply: ref.moves.length + 1, position: position(ref.moves), go,
    timeoutMs: limiti.timeoutMs, options, tipo, politica: digest(albero), creditoPrima }
}

function applica({ ref, conti, model }, q, raw) {
  const { tipo, creditoPrima } = q, conto = conti[q.engine]
  const a = tipo === 'A' ? valuta(raw, tipo, creditoPrima, model) : null
  const v = legalAnswer(ref.board, a ? { lines: a.canoniche, ns: raw.ns } : raw, modo(tipo), ref.history)
  assert.equal(raw.lines.filter(s => s.startsWith('info string interval ')).length,
    tipo === 'S' ? v.decisions : 0)
  assert(v.decisions <= 128)
  if (a) {
    // Comprende punto di intervento, segnali, uscite intere, decisione e tetto.
    assert.equal(a.nodes, v.nodes)
    paga(conto, tipo, a)
  } else {
    if (tipo === 'C') assert.equal(v.open, 0)
    assert(v.nodes === quota || (v.decisions === 128 && v.nodes > 0 && v.nodes < quota))
    conto.turni++
    conto.spese += v.nodes
    conto.credito += quota - v.nodes
  }
  assert(Number.isSafeInteger(conto.spese) && conto.credito >= 0)
  assert.equal(conto.credito, creditoPrima + quota - v.nodes)
  assert.equal(conto.credito, conto.turni * quota - conto.spese)
  ref.play(v.move)
  return { ...q, lines: [...raw.lines], ns: raw.ns, move: v.move, nodi: v.nodes,
    creditoDopo: conto.credito, traccia: a?.traccia ?? null }
}

// L'evento nomina la prova mista. Il secondo campo del piano PGN viene
// letto da renderPGN per il tag Event e non viene mai inviato al motore.
function pgn(g, ref) {
  const headers = { Event: 'AUTO-08 ' + go, Site: 'Locale', Date: '????.??.??', Round: String(g.id),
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
  const stato = { ref, r, conti, strategie: contesto.strategie, ...regole }
  for (const reply of replies) {
    assert(!ref.end(), 'Turno dopo il termine')
    const { lines, ns } = reply
    const q = richiesta(stato, turno(stato), reply.tipo)
    assert.deepEqual(applica(stato, q, { lines, ns }), reply)
  }
  const end = ref.end()
  if (end) {
    assert(replies.length && Number.isFinite(Date.parse(fine)) && inizio <= fine)
    assert.deepEqual(end, { result, reason })
    assert.equal(ref.board.fen(), final)
    const piano = { round: r.id, white: r.bianco, black: r.nero, options: [null, 'AUTO-08'], go }
    assert.equal(renderPGN(ref, piano, end), testo)
  } else {
    for (const k of ['fine','final','result','reason','pgn']) assert(!Object.hasOwn(g,k))
  }
  return stato
}

// Né il nome dell'avversario né l'ID del giocatore entrano nella ricerca.
// Esigiamo però la stessa politica dell'intero giocatore, anche se due alberi
// diversi sceglierebbero oggi la stessa foglia. g.contesto lega la fase.
export function chiave(g, q) {
  return digest([g.contesto, g.impronta, g.calendario, g.eseguibili, g.pesi, g.modello,
    q.politica, q.tipo, q.creditoPrima, q.position, q.fen, q.options, q.go, q.timeoutMs])
}

export function indicizza(partite) {
  const indice = new Map(), riusi = []
  for (const [id, g] of partite) {
    assert.equal(id, g.id)
    assert.equal(g.replies.length, g.tempi.length)
    for (const [i, q] of g.replies.entries()) {
      const t = g.tempi[i], [sessione, inizio, fine, da] = t
      assert(t.every(Number.isSafeInteger) && sessione > 0 && inizio >= 0)
      const k = chiave(g, q), risposta = { lines: q.lines, ns: q.ns }
      if (t.length === 4) {
        assert(da > 0 && da !== id && fine === inizio)
        riusi.push({ k, da, risposta, sessione, fine })
      } else {
        assert(t.length === 3 && q.ns > 0 && inizio + q.ns <= fine)
        assert(!indice.has(k), 'Ricerca duplicata')
        indice.set(k, { id, risposta, sessione, fine })
      }
    }
  }
  for (const { k, da, risposta, sessione, fine } of riusi) {
    const fonte = indice.get(k)
    assert.equal(fonte?.id, da, 'Riuso privo di ricerca originale')
    assert(fonte.sessione < sessione || (fonte.sessione === sessione && fonte.fine <= fine))
    assert.deepEqual(fonte.risposta, risposta)
  }
  return indice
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
    const m = motori[processo(q.tipo)]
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
      const t = turno(stato)
      const tipo = await stato.decidi(...t.argomenti)
      const q = richiesta(stato, t, tipo)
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
