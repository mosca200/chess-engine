import assert from 'node:assert/strict'
import { cpus, freemem } from 'node:os'
import { statSync } from 'node:fs'
import { ora } from './archivio.mjs'
import { libero } from './piano.mjs'

export const fasi = ['Preparazione', 'Addestramento', 'Validazione', 'Sfida']
export const numero = (x, cifre = 2) => x.toFixed(cifre).replace('.', ',')
export function risorse() {
  let totale = 0, inattivo = 0
  for (const { times: t } of cpus()) {
    totale += t.user + t.nice + t.sys + t.idle
    inattivo += t.idle
  }
  return { utc: ora(), totale, inattivo, ramLibera: freemem(), discoLibero: libero(),
    cpuBanco: process.cpuUsage(), rssBanco: process.memoryUsage().rss }
}

export function creaMisure() {
  const campioni = new Map(), anticipi = []
  function aggiungi(g, q, c) {
    const k = g.fase + '-' + q.engine
    if (!campioni.has(k)) campioni.set(k, { nodi: [], livelli: [], ns: 0, ms: 0, picco: 0 })
    const v = campioni.get(k)
    v.nodi.push(c.nodes)
    v.livelli.push(c.levels.length)
    v.ns += q.ns
    v.ms += c.time
    v.picco = Math.max(v.picco, c.peakbytes)
    if (c.nodes < 262144) anticipi.push({ id: g.id, ply: q.ply, versione: q.engine,
      nodi: c.nodes, profondita: c.decisions, motivo: 'MaxDepth interno' })
  }
  function riepilogo() {
    function stats(a) {
      a.sort((x, y) => x - y)
      const q = p => a[Math.ceil(a.length * p) - 1]
      return { min: a[0], p10: q(0.1), mediana: q(0.5), p90: q(0.9), max: a.at(-1) }
    }
    const versioni = {}
    for (const k of [...campioni.keys()].sort()) {
      const { nodi, livelli, ns, ms, picco } = campioni.get(k)
      versioni[k] = { risposte: nodi.length, visite: nodi.reduce((a, b) => a + b, 0), nodi: stats(nodi),
        profondita: stats(livelli), senzaLivello: livelli.filter(n => n === 0).length,
        nsPipe: ns, msInterni: ms, piccoSingolo: picco }
    }
    return { versioni, anticipi }
  }
  return { aggiungi, riepilogo }
}

export function concorrenza(games) {
  const eventi = games.flatMap(g => [[Date.parse(g.inizio), 1, g], [Date.parse(g.fine), -1, g]])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const attivi = new Map(), durataMs = Array(9).fill(0)
  let t = eventi[0][0], esempio
  for (const [istante, delta, g] of eventi) {
    assert(g.flusso >= 1 && g.flusso <= 8 && Number.isInteger(g.flusso))
    durataMs[attivi.size] += istante - t
    if (attivi.size === 8 && istante > t && !esempio) {
      esempio = { da: new Date(t).toISOString(), a: new Date(istante).toISOString(), id: [...attivi.values()] }
    }
    if (delta > 0) {
      assert(!attivi.has(g.flusso))
      attivi.set(g.flusso, g.id)
    } else {
      assert.equal(attivi.get(g.flusso), g.id)
      attivi.delete(g.flusso)
    }
    t = istante
  }
  assert.equal(attivi.size, 0)
  assert(durataMs[8] > 0, 'Non risulta sovrapposizione di otto partite')
  return { inizio: new Date(eventi[0][0]).toISOString(), fine: new Date(t).toISOString(), durataMs, esempio }
}

export function costo(fase, games, stato) {
  const cronologia = concorrenza(games)
  const segmenti = stato.segmenti.filter(s => s.fase === fase)
  let busy = 0, all = 0, ms = 0
  for (const { inizio, fine } of segmenti) {
    const t = fine.totale - inizio.totale
    all += t
    busy += t - (fine.inattivo - inizio.inattivo)
    ms += Date.parse(fine.utc) - Date.parse(inizio.utc)
  }
  const bytes = games.reduce((s, g) => s + stato.byteID[g.id], 0)
  return { ...cronologia, ms, caricoSistema: 100 * busy / all, bytes,
    fineOltre200: games.filter(g => g.mosse.length + g.replies.length > 200).length,
    esiti: Object.fromEntries([...Map.groupBy(games, g => g.reason)].map(([k, v]) => [k, v.length])) }
}

export function chiudiSegmento(segmento, indice, stato) {
  segmento.fine = risorse()
  for (const [id, entry] of indice) stato.byteID[id] = statSync(entry.path).size
}

export function rapporto({ model, metrics, stats, sfida, costi, stato, sostituzioni, bytes, controlli }) {
  const f = numero
  const lines = [
    '# P03-01 · Primo ciclo automatico di Andrea', '',
    '**Ciclo tecnico completato. Segnale ' + sfida.verdetto + '.** ' +
    (model.distinct ? 'Una generazione, pesi congelati prima della validazione.' : 'Il ciclo non ha prodotto una variante distinta.') +
    ' Nessuna promozione o stima Elo.', '',
    'Su 1.000 ID unici completati, le prime 480 partite hanno fornito ' + model.count +
    ' esempi e le 120 di validazione ' + metrics.count + '. Le altre 400 costituiscono la sfida indipendente.', '',
    '## Apprendimento', '',
    '| Coefficiente | S | C |', '|---|---:|---:|',
    ...['Avanzamento pedone', 'Centralità cavallo', 'Centralità alfiere', 'Torre in settima',
      'Centralità re sopra 1.800', 'Centralità re fino a 1.800', 'Passati (%)'].map((nome, i) =>
      '| ' + nome + ' | ' + model.parent.weights[i] + ' | ' + model.weights[i] + ' |'), '',
    'Scala ' + f(model.scale, 6) + ', parametro di patta ' + f(model.b, 6) + '. Perdita logaritmica media per partita, senza penalità.', '',
    '| Dati | Partite utili | S | C | C − S |', '|---|---:|---:|---:|---:|',
    ...[model, metrics].map((x, i) => '| ' + fasi[i + 1] + ' | ' + x.usable + ' | ' + f(x.lossS, 9) +
      ' | ' + f(x.lossC, 9) + ' | ' + f(x.lossC - x.lossS, 9) + ' |'), '',
    'Obiettivo penalizzato finale ' + f(model.objective, 9) + '. Partite senza esempi ' +
    model.empty.length + ' in [addestramento](modello.json) e ' + metrics.empty.length +
    ' in [validazione](validazione.json). Nei due file sono indicati ID e motivi delle esclusioni.', '',
    sfida.markdown.trim(), '',
    'I [risultati per coppia](sfida.json) includono le 200 aperture a colori scambiati. Intervallo descrittivo basato sulle famiglie di questo campione.', '',
    '## Controlli e costo', '',
    'Un thread per motore, TT da 120 MiB. Per ogni risposta sono stati verificati storia, comando effettivo ' +
    '«go nodes 262144», legalità, nodi e livelli. I percentili P10 / P50 / P90 usano il rango superiore, con zero in assenza di livelli completi.', '',
    '| Fase e versione | Risposte | Nodi totali | Nodi per mossa | Profondità in semimosse | Secondi cumulati delle risposte |',
    '|---|---:|---:|---:|---:|---:|']
  const triple = x => [x.p10, x.mediana, x.p90].join(' / ')
  for (const [k, v] of Object.entries(stats.versioni))
    lines.push('| ' + [fasi[+k[0]] + ' ' + k[2], v.risposte, v.visite, triple(v.nodi), triple(v.profondita), f(v.nsPipe / 1e9)].join(' | ') + ' |')
  lines.push('', 'Arresti prima del budget ' + stats.anticipi.length + '. Sostituzioni di radici ' + sostituzioni.length +
    '. Interruzioni della sessione ' + stato.interruzioni.length + '. [Controlli e cronologia](controlli.json).', '',
    '| Fase | Durata raccolta (s) | Otto simultanee (s) | CPU sistema | Salvataggi MiB | Esempio di sovrapposizione UTC |',
    '|---|---:|---:|---:|---:|---|')
  for (const [k, v] of Object.entries(costi))
    lines.push('| ' + [fasi[+k], f(v.ms / 1000), f(v.durataMs[8] / 1000), f(v.caricoSistema) + '%', f(v.bytes / 2 ** 20),
      v.esempio.da + ' – ' + v.esempio.a].join(' | ') + ' |')
  lines.push('', 'Carico complessivo del sistema durante la raccolta. I tempi delle risposte si sovrappongono e comprendono le pipe. ' +
    'Registri UCI compressi ' + f(bytes / 2 ** 20) + ' MiB. Esecuzione e risorse in [sessione](sessione.json).', '',
    'Le 35 famiglie sono disgiunte. Escluse ' + controlli.libro + ' classi di libro. Rigiocati i PGN, verificate le collisioni ' +
    'con le continuazioni precedenti e confrontati i punteggi degli esempi con il valutatore Release.', '',
    '[Piano](PIANO.md) · [Ambiente](piano.json) · [Aperture](APERTURE.md) · [Metodo](APPRENDIMENTO.md) · [Comandi e ricalcolo](comandi.md)', '')
  return lines.join('\n')
}
