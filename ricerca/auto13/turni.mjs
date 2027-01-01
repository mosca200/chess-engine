import assert from 'node:assert/strict'
import { gameFromStart, legalAnswer, position, renderPGN } from '../banco/partite.mjs'
import { ora } from '../pilota/archivio.mjs'
import { digest, limiti } from '../auto01/coda.mjs'
import { chiave, indicizza, go } from '../auto08/turni.mjs'
export { chiave, indicizza, go }

export function nuovo(r,flusso,contesto) {
  const {impronta,eseguibili,pesi,modello,calendario}=contesto
  assert(Number.isSafeInteger(flusso) && flusso>=1 && flusso<=limiti.flussi)
  assert.equal(r.bianco===r.nero,r.fase==='esperienza')
  for(const id of [r.bianco,r.nero]) assert(Object.hasOwn(modello,id))
  return {...r,flusso,impronta,eseguibili,pesi,modello,calendario,contesto:digest(contesto),go,replies:[],tempi:[]}
}

function richiesta({ref,r,modello}) {
  const engine=ref.board.turn()==='w'?r.bianco:r.nero
  const tipo=engine==='C'?'C':'WDL'
  const politica=digest([tipo,modello[engine]])
  return {engine,fen:ref.board.fen(),ply:ref.moves.length+1,position:position(ref.moves),go,
    timeoutMs:limiti.timeoutMs,options:limiti.options,tipo,processo:engine,politica}
}

function applica({ref},q,raw) {
  const v=legalAnswer(ref.board,raw,'PVS',ref.history)
  assert(!raw.lines.some(s=>s.startsWith('info string interval ') || s.startsWith('info string auto03 ')))
  assert.equal(v.open,0)
  assert(v.decisions<=128)
  assert(v.nodes===limiti.nodes || (v.decisions===128 && v.nodes>0 && v.nodes<limiti.nodes))
  const cambi=v.levels.filter((r,i)=>i && r.move!==v.levels[i-1].move).length
  ref.play(v.move)
  return {...q,lines:[...raw.lines],ns:raw.ns,move:v.move,nodi:v.nodes,profondita:v.levels.length,cambi}
}

// L'evento nomina la prova. Il secondo campo del piano PGN viene
// letto da renderPGN per il tag Event e non viene mai inviato al motore.
function pgn(g, ref) {
  const headers = { Event: 'AUTO-13-' + g.fase + ' ' + go, Site: 'Locale', Date: '????.??.??', Round: String(g.id),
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
  const stato = {ref,r,modello:contesto.modello}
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
    const piano = { round: r.id, white: r.bianco, black: r.nero, options: [null, 'AUTO-13-' + g.fase], go }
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
