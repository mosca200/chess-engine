import assert from 'node:assert/strict'
import { ora } from '../pilota/archivio.mjs'
import { decisione } from './soglia.mjs'

// Il solo ordine rilevante per lo SPRT è quello del calendario. La cronologia
// di assegnazione e arrivo è distinta, per dimostrare dove si è chiusa la coda.
export function coda(calendario) {
  assert.equal(calendario.length, 640)
  const prenotate = new Map(), concluse = [], eventi = []
  let assegnate = 0, esito = decisione([]), chiusura = null
  function prenota(flusso, utc = ora()) {
    assert(Number.isInteger(flusso) && flusso >= 1 && flusso <= 8)
    if (prenotate.has(flusso)) return prenotate.get(flusso)
    if (esito.stop || assegnate === 320) return null
    const coppia = ++assegnate
    eventi.push({ tipo: 'assegna', coppia, flusso, utc })
    prenotate.set(flusso, 2 * coppia - 1)
    return 2 * coppia - 1
  }
  function registra(g, digest, utc = ora()) {
    const { id, flusso, result } = g
    const r = calendario[id - 1]
    assert.equal(id, prenotate.get(flusso), 'Partita già chiusa o non prenotata')
    assert.equal(g.coppia, r.coppia)
    concluse.push({ ...r, result })
    if (id % 2) prenotate.set(flusso, id + 1)
    else {
      prenotate.delete(flusso)
      if (!esito.stop) {
        esito = decisione(concluse)
        if (esito.stop) chiusura = { utc, id, assegnate, prefisso: esito.prefisso }
      }
    }
    eventi.push({ tipo: 'conclusa', id, flusso, utc, result, digest,
      prefisso: esito.prefisso, llr: esito.llr, stop: esito.stop })
  }
  const stato = () => ({ assegnate, attive: Object.fromEntries(prenotate), chiusura,
    concluse: concluse.length, esito, eventi: [...eventi] })
  return { prenota, registra, stato, corrente: i => prenotate.get(i) }
}

export function ripercorri(calendario, salvato, dati) {
  const x = coda(calendario)
  let precedente = ''
  for (const e of salvato.eventi) {
    assert(Number.isFinite(Date.parse(e.utc)) && e.utc >= precedente, 'Cronologia incoerente')
    precedente = e.utc
    if (e.tipo === 'assegna') {
      assert(!x.corrente(e.flusso))
      assert.equal(x.prenota(e.flusso, e.utc), 2 * e.coppia - 1, 'Assegnazione oltre il limite')
    } else {
      const g = dati.get(e.id)
      assert(g && g.fine <= e.utc, 'Log assente o orario incoerente')
      assert.equal(g.flusso, e.flusso)
      x.registra(g, g.digest, e.utc)
    }
  }
  assert.deepEqual(x.stato(), salvato)
  return x
}

// L'eventuale arresto pulito sospende le nuove prenotazioni. Le due partite
// della stessa coppia restano sempre sul flusso che ha preso la prima.
export async function distribuisci(x, gioca, salva, fermo) {
  let guasto
  const guastoInCorso = () => Boolean(guasto)
  async function flusso(i) {
    while (!guasto) {
      let id = x.corrente(i)
      if (!id && !fermo()) {
        id = x.prenota(i)
        if (id) salva()
      }
      if (!id) return
      const { g, digest } = await gioca(i, id, guastoInCorso)
      x.registra(g, digest)
      salva()
    }
  }
  await Promise.all(Array.from({ length: 8 }, (_, j) => flusso(j + 1).catch(e => { guasto ??= e })))
  if (guasto) throw guasto
}
