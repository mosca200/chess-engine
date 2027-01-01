import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { referee } from '../banco/partite.mjs'
import { controllo, limiti, rigioca } from '../pilota/partite.mjs'
import { fileID, indice, leggiID, ora, salva, sha } from '../pilota/archivio.mjs'
import { apri, area, validaIdentita, verificaFile } from './processi.mjs'
import { distribuisci, ripercorri } from './coda.mjs'

const go = 'go nodes 262144'
export const riassumi = g => {
  const { replies, ...resto } = g
  return { ...resto, digest: sha(JSON.stringify(g)) }
}

function verificaProcessi(processi) {
  const pid = new Set()
  assert.equal(processi.length, 8)
  for (const coppia of processi) for (const v of ['S', 'C']) {
    validaIdentita(coppia[v], v)
    assert(!pid.has(coppia[v].pid))
    pid.add(coppia[v].pid)
  }
}

export function verificaPartita(g, r, contesto, sessione, misure, pgn) {
  const m = sessione.processi[g.lotto - 1]
  verificaProcessi(m)
  assert.deepEqual(g.processi, m[g.flusso - 1])
  for (const v of ['C', 'S']) assert(Date.parse(g.processi[v].avvioUTC) <= Date.parse(g.inizio))
  return rigioca(g, r, contesto, null, misure, pgn)
}

export function ripresa(calendario, contesto, sessione) {
  const dati = new Map()
  for (const [id, entry] of indice(area, contesto.impronta)) {
    const g = leggiID(entry)
    verificaPartita(g, calendario[id - 1], contesto, sessione, null, false)
    dati.set(id, riassumi(g))
  }
  const x = ripercorri(calendario, sessione.coda, dati)
  // Una chiusura può aver completato il rename del singolo log prima del
  // rename dello stato. Accettare solo l'ID prenotato sul flusso originale.
  const chiuse = new Set(sessione.coda.eventi.filter(e => e.tipo === 'conclusa').map(e => e.id))
  const pendenti = [...dati.values()].filter(g => !chiuse.has(g.id))
  for (const g of pendenti.sort((a, b) => a.fine.localeCompare(b.fine))) x.registra(g, g.digest)
  assert.equal(x.stato().concluse, dati.size)
  return x
}

async function gioca(r, flusso, motori, contesto, lotto, guasto) {
  const path = fileID(area, flusso, r.id)
  assert(!existsSync(path), 'ID già salvato')
  const piano = { round: r.id, white: r.bianco, black: r.nero, opening: r.mosse,
    options: limiti.options, timeoutMs: limiti.timeoutMs, go }
  const ref = referee(piano, limiti)
  const processi = { S: motori.S.identita, C: motori.C.identita }
  const g = { ...r, ...contesto, flusso, lotto, processi, go, options: piano.options, replies: [] }
  assert.equal(ref.board.fen(), r.fen)
  try {
    await Promise.all(Object.values(motori).map(async m => {
      m.sent.length = 0
      await m.ready(piano.options)
      assert.deepEqual(m.sent.splice(0), [[...piano.options, 'isready'].join('\n')])
    }))
    g.inizio = ora()
    let fine
    while (!(fine = ref.end())) {
      assert(!guasto(), 'Arresto per incidente in altro flusso')
      const q = ref.request()
      const m = motori[q.engine]
      const raw = await m.search(q)
      const sent = m.sent.splice(0)
      assert.deepEqual(sent, [q.position + '\nisready', go, 'isready'])
      const reply = { ...q, go: sent[1], ...raw }
      g.replies.push(reply)
      controllo(reply)
      reply.move = ref.apply(raw)
    }
    assert(g.replies.length && fine.result !== '*')
    Object.assign(g, fine, { fine: ora(), final: ref.board.fen() })
    salva(path, g)
    return { g, digest: sha(JSON.stringify(g)) }
  } catch (e) {
    e.partita = g
    e.richiesta = ref.request()
    throw e
  }
}

export async function raccolta({ calendario, contesto, sessione, salvaStato, fermo }) {
  const x = ripresa(calendario, contesto, sessione)
  const persisti = () => {
    sessione.coda = x.stato()
    salvaStato()
  }
  persisti()
  if (sessione.coda.esito.stop && !Object.keys(sessione.coda.attive).length) return
  const tentativi = await Promise.allSettled(Array.from({ length: 16 }, (_, i) => apri(i % 2 ? 'C' : 'S')))
  const aperti = tentativi.filter(t => t.status === 'fulfilled').map(t => t.value)
  let errore
  try {
    for (const t of tentativi) if (t.status === 'rejected') throw t.reason
    const flussi = Array.from({ length: 8 }, (_, j) => ({ S: aperti[2 * j], C: aperti[2 * j + 1] }))
    const elenco = flussi.map(m => ({ S: m.S.identita, C: m.C.identita }))
    verificaProcessi(elenco)
    const lotto = sessione.processi.push(elenco)
    persisti()
    await distribuisci(x, (i, id, guasto) =>
      gioca(calendario[id - 1], i, flussi[i - 1], contesto, lotto, guasto), persisti, fermo)
  } catch (e) {
    errore = e
  } finally {
    const uscite = await Promise.allSettled(aperti.map(m => m.close()))
    for (const e of uscite) if (e.status === 'rejected') errore ??= e.reason
  }
  if (errore) throw errore
  verificaFile()
}
