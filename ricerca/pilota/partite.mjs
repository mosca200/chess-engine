import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { open } from '../banco/sessione.mjs'
import { referee, renderPGN, settings } from '../banco/partite.mjs'
import { parse } from '../banco/risposta.mjs'
import { chiave } from './aperture.mjs'
import { fileID, hash, mancanti, ora, salva } from './archivio.mjs'

export const limiti = Object.freeze({ mode: 'PVS', nodes: 262144, timeoutMs: 120000, threads: 1,
  ttMiB: 120, flussi: 8, options: [...settings('PVS'), 'setoption name ProfileSearch value Off'] })
const go = 'go nodes 262144'
function piano(r) {
  return { round: r.id, white: r.bianco, black: r.nero, opening: r.mosse,
    options: limiti.options, timeoutMs: limiti.timeoutMs, go }
}

export function controllo(raw) {
  assert.equal(raw.go, go, 'Comando UCI diverso dal mandato')
  const c = parse(raw, 'PVS')
  assert(c.nodes === limiti.nodes || (c.nodes > 0 && c.nodes < limiti.nodes && c.decisions === 128),
    'Arresto anticipato senza completare la profondità massima interna')
  return c
}

// Due processi fisici anche in S-S. L'indice 0 è S, l'1 è S o C.
// Le uniche registrazioni durante un turno sono in RAM.
async function motore(exe, args) {
  const sent = []
  const uci = await open(exe, { args, timeoutMs: limiti.timeoutMs, onSend: s => sent.push(s) })
  return { uci, sent }
}

async function gioca(r, flusso, motori, contesto) {
  const plan = piano(r), ref = referee(plan, limiti)
  const { impronta, eseguibili, pesi } = contesto
  const g = { ...r, flusso, impronta, go, eseguibili, pesi, options: plan.options, replies: [] }
  assert.equal(ref.board.fen(), r.fen)
  const [white, black] = r.bianco === 'C' ? [motori[1], motori[0]] : motori
  await Promise.all(motori.map(async m => {
    m.sent.length = 0
    await m.uci.ready(plan.options)
    assert.deepEqual(m.sent.splice(0), [[...plan.options, 'isready'].join('\n')])
  }))
  g.inizio = ora()
  let end
  while (!(end = ref.end())) {
    const m = ref.board.turn() === 'w' ? white : black
    const q = ref.request()
    const raw = await m.uci.search(q).catch(e => {
      e.turno = { id: r.id, flusso, ...q }
      throw e
    })
    // Verifica il testo osservato dal trasporto di sessione, inclusa la
    // storia completa e le due barriere, prima di accettare la risposta.
    assert.deepEqual(m.sent, [q.position + '\nisready', go, 'isready'])
    const reply = { ...q, go: m.sent[1], ...raw }
    m.sent.length = 0
    try {
      controllo(reply)
      reply.move = ref.apply(raw)
    } catch (e) {
      e.turno = { id: r.id, flusso, ...reply }
      throw e
    }
    g.replies.push(reply)
  }
  assert(g.replies.length && end.result !== '*')
  return Object.assign(g, end, { fine: ora(), final: ref.board.fen() })
}

// Le righe di libro e le risposte UCI si rigiocano anche in assenza dei
// binari. Si controllano limiti, ordine, reclami e legalità di ogni livello.
export function rigioca(g, r, contesto, viste, statistiche, pgn = true) {
  for (const [k, v] of Object.entries(r)) assert.deepEqual(g[k], v)
  for (const k of ['impronta', 'eseguibili', 'pesi']) assert.deepEqual(g[k], contesto[k])
  assert.equal(g.go, go)
  assert.deepEqual(g.options, limiti.options)
  assert(g.inizio < g.fine && g.replies.length)
  const plan = piano(r), ref = referee(plan, limiti)
  assert.equal(ref.board.fen(), r.fen)
  for (const reply of g.replies) {
    const { lines, ns, move, ...request } = reply
    assert.deepEqual(request, ref.request())
    assert(!ref.end(), 'Turno oltre il termine')
    const c = controllo(reply)
    assert.equal(ref.apply({ lines, ns }), move)
    viste?.add(chiave(ref.board.fen()))
    statistiche?.(g, reply, c)
  }
  const end = ref.end()
  assert(end && end.result !== '*')
  assert.deepEqual(end, { result: g.result, reason: g.reason })
  assert.equal(ref.board.fen(), g.final)
  return pgn ? renderPGN(ref, plan, end) : null
}

// Una coda FIFO condivisa. La prenotazione di un ID è sincrona tra due
// await, nessuna barriera per gruppi di otto dopo l'apertura dei processi.
export async function distribuisci(coda, flussi, avvia, fermo) {
  let prossimo = 0, errore
  await Promise.all(flussi.map(async (motori, i) => {
    while (!errore && !fermo() && prossimo < coda.length) {
      const r = coda[prossimo++]
      try { await avvia(r, i + 1, motori) } catch (e) { errore ??= e }
    }
  }))
  if (errore) throw errore
}

export async function giocaFase({ dir, indice, righe, contesto, exe, stato, salvaStato, fermo, mostra }) {
  const coda = mancanti(righe, indice)
  if (!coda.length) return
  const numero = Math.min(8, coda.length)
  const versioni = righe[0].fase === 3 ? ['S', 'C'] : ['S', 'S']
  const pesi = join(dir, 'C.pesi')
  for (const v of versioni) assert.equal(hash(exe[v]), contesto.eseguibili[v])
  if (versioni.includes('C')) assert.equal(hash(pesi), contesto.pesi)
  const aperti = await Promise.allSettled(Array.from({ length: 2 * numero }, (_, i) => {
    const v = versioni[i % 2]
    return motore(exe[v], v === 'C' ? ['--weights', pesi] : [])
  }))
  const motori = aperti.filter(x => x.status === 'fulfilled').map(x => x.value)
  let errore
  try {
    for (const m of aperti) if (m.status === 'rejected') throw m.reason
    const flussi = Array.from({ length: numero }, (_, i) => motori.slice(2 * i, 2 * i + 2))
    await distribuisci(coda, flussi, async (r, i, coppia) => {
      const path = fileID(dir, i, r.id)
      assert(!indice.has(r.id) && !existsSync(path))
      stato.attivi[i] = r.id
      salvaStato()
      if (Object.keys(stato.attivi).length === numero) mostra(r.id === coda[numero - 1].id)
      const g = await gioca(r, i, coppia, contesto)
      salva(path, g)
      indice.set(r.id, { path, sha: hash(path) })
      delete stato.attivi[i]
      stato.ultimo = ora()
      salvaStato()
    }, fermo)
  } catch (e) {
    errore = e
  } finally {
    const chiusure = await Promise.allSettled(motori.map(m => m.uci.close()))
    for (const x of chiusure) if (x.status === 'rejected') errore ??= x.reason
  }
  if (errore) throw errore
  for (const v of versioni) assert.equal(hash(exe[v]), contesto.eseguibili[v])
  if (versioni.includes('C')) assert.equal(hash(pesi), contesto.pesi)
}
