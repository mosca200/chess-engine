import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { area, blocca, indice, leggi, ora, recupera, run, salva } from './archivio.mjs'

const rapporto = join(run, 'RAPPORTO.md'), fileStato = join(area, 'stato.gz')
const stop = join(area, 'ARRESTA')
export function ripristina(precedente, impronta, registro, commit) {
  const stato = precedente ?? { impronta, commit, inizio: ora(), fase: 0, attivi: {},
    registri: {}, byteID: {}, segmenti: [], programmi: {}, chiuse: {}, interruzioni: [], incidenti: [] }
  assert.equal(stato.impronta, impronta)
  assert.equal(stato.commit, commit)
  assert(!stato.incidenti.length, 'Incidente tecnico da riesaminare')
  for (const [id, h] of Object.entries(stato.registri)) assert.equal(registro.get(+id)?.sha, h, 'Log mancante o modificato')
  if (precedente) {
    for (const [id, entry] of registro) {
      assert(stato.registri[id] || Object.values(stato.attivi).includes(id), 'ID inatteso')
      stato.byteID[id] = statSync(entry.path).size
    }
    const segmento = stato.segmenti.at(-1)
    if (segmento && !segmento.fine) {
      segmento.fine = segmento.ultimo ?? segmento.inizio
      segmento.parziale = true
    }
    if (!stato.arresto && !stato.fine)
      stato.interruzioni.push({ tipo: 'brusca', rilevata: ora(), fase: stato.fase, attivi: stato.attivi })
    delete stato.arresto
    stato.attivi = {}
  } else assert.equal(registro.size, 0)
  return stato
}

async function esegui() {
  const { verificaPiano, commitPiano } = await import('./piano.mjs')
  const { ciclo } = await import('./ciclo.mjs')
  const { risorse, fasi } = await import('./misure.mjs')
  mkdirSync(area, { recursive: true })
  const piano = verificaPiano()
  const registro = indice(area, piano.impronta)
  const stato = ripristina(existsSync(fileStato) ? recupera(fileStato) : null, piano.impronta, registro, commitPiano())
  let chiusura = false
  const fermo = () => chiusura || existsSync(stop)
  const segnala = () => {
    chiusura = true
    console.log('Arresto richiesto. Concludo le partite già avviate.')
  }
  process.on('SIGINT', segnala)
  process.on('SIGTERM', segnala)
  const salvaStato = () => {
    stato.registri = Object.fromEntries([...registro].map(([id, entry]) => [id, entry.sha]))
    const s = stato.segmenti.at(-1)
    if (s && !s.fine) s.ultimo = risorse()
    salva(fileStato, stato)
  }
  const inizio = performance.now(), gia = registro.size
  let ultimo = -Infinity
  function mostra(subito = false) {
    const t = performance.now()
    if (!subito && t - ultimo < 10000) return
    ultimo = t
    const velocita = 60000 * (registro.size - gia) / Math.max(1, t - inizio)
    console.log(ora(), fasi[stato.fase], registro.size + '/1000', 'flussi', Object.keys(stato.attivi).length,
      'partite/min', velocita.toFixed(2), 'salvataggio', stato.ultimo ?? 'in attesa')
  }
  const timer = setInterval(() => mostra(), 15000)
  try {
    salvaStato()
    const completo = await ciclo({ stato, indice: registro, piano, salvaStato, fermo, mostra, offline: false })
    if (!completo) {
      stato.arresto = ora()
      stato.interruzioni.push({ tipo: 'pulita', utc: stato.arresto, fase: stato.fase })
      salvaStato()
      console.log('Sessione sospesa. Per riprendere usare lo stesso comando dopo aver tolto ARRESTA, se presente.')
    } else {
      assert.equal(registro.size, 1000)
      mostra(true)
    }
  } catch (e) {
    // Conservare localmente i dettagli, che potrebbero includere percorsi.
    const utc = ora()
    stato.incidenti.push({ utc, fase: stato.fase, attivi: stato.attivi })
    salvaStato()
    salva(join(area, 'incidente.gz'), { utc, errore: e.stack, scambio: e.exchange, turno: e.turno })
    throw e
  } finally {
    clearInterval(timer)
    process.off('SIGINT', segnala)
    process.off('SIGTERM', segnala)
  }
}

if (import.meta.main) {
  assert(process.argv.length === 2 || (process.argv.length === 3 && process.argv[2] === 'verifica'))
  if (process.argv[2] === 'verifica') {
    const { verificaPiano } = await import('./piano.mjs')
    const { ciclo } = await import('./ciclo.mjs')
    await ciclo({ offline: true, piano: verificaPiano(true), stato: leggi(join(run, 'sessione.json')) })
  } else if (existsSync(rapporto)) console.log(readFileSync(rapporto, 'utf8'))
  else {
    const sblocca = await blocca(area)
    try { await esegui() } finally { await sblocca() }
  }
}
