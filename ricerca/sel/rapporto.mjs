import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { indice, invariato, json, leggiID, sha } from '../pilota/archivio.mjs'
import { creaMisure, concorrenza } from '../pilota/misure.mjs'
import { area, run } from './processi.mjs'
import { riassumi, verificaPartita } from './partite.mjs'
import { ripercorri } from './coda.mjs'
import { rendiconto, verificaPGN } from './soglia.mjs'

const f = (x, n = 2) => x.toFixed(n).replace('.', ',')
const tripla = v => [v.p10, v.mediana, v.p90].join(' / ')
const tempo = (a, b) => (Date.parse(b) - Date.parse(a)) / 1000
const file = nome => join(run, nome)

function descrivi(costo, sessione, sprt, dati) {
  const { coda, interruzioni } = sessione
  const esito = costo.passa ? 'Selezione ' + sprt.decisione.esito : 'Costo eccessivo'
  const righe = [
    '# P03-01-SEL · Verifica indipendente dei pesi di Andrea', '',
    '**' + esito + '.** ' + (costo.passa
      ? 'C totalizza ' + f(sprt.valide.totale.punti, 1) + ' punti su ' + sprt.valide.totale.partite +
        ' (' + f(sprt.valide.totale.percentuale, 3) + '%) nelle coppie che determinano la decisione.'
      : 'Il limite ammesso è +10%. La prova si chiude prima della selezione sequenziale.'), '',
    'Una sola selezione a partire da zero. S e C usano le Release congelate, C con [questi pesi](../P03-01/C.pesi). ' +
    'Il confronto riguarda l’insieme dei coefficienti. Nessun nuovo addestramento, nessuna promozione o stima Elo.', '',
    costo.markdown, '',
    'Durata della fase di costo inclusi avvio e riscaldamento ' + f(dati.secondiCosto) + ' s. ' +
    '[Riepilogo](costo.json) · [Risposte UCI](costo.json.gz)', ''
  ]
  if (sprt) {
    const { gioco, statistiche, oltre200, partite, turni } = dati
    const a = gioco.esempio
    righe.push(sprt.markdown.trim(), '',
      'Al ricevimento dell’ID ' + coda.chiusura.id + ' il prefisso ha raggiunto ' + coda.chiusura.prefisso +
      ' coppie. A quel punto erano già assegnate ' + coda.chiusura.assegnate + ' coppie. ' +
      'Nessuna nuova assegnazione dopo la chiusura. [Andamento completo e risultati](sprt.json) · [Cronologia](sessione.json)', '',
      '## Esecuzione e controlli', '',
      'Completati ' + partite + ' ID unici in ' + f(tempo(gioco.inizio, gioco.fine)) +
      ' s dal primo avvio di partita all’ultimo esito, di cui ' + f(gioco.durataMs[8] / 1000) +
      ' s con otto partite in gioco. Per esempio, da ' + a.da + ' a ' + a.a + ' erano attivi gli ID ' +
      a.id.join(', ') + '. Interruzioni della sessione ' + interruzioni.length + '.', '',
      'Tutte le ' + turni + ' richieste fuori libro hanno usato «go nodes 262144» con PVS, TT da 120 MiB e un thread. ' +
      'Le statistiche comprendono anche le coppie già assegnate oltre il prefisso. ' +
      'I percentili usano il rango superiore. Una risposta senza livello completo conta come profondità zero.', '',
      '| Versione | Risposte | Visite totali | Nodi P10 / P50 / P90 | Semimosse P10 / P50 / P90 | Arresti sotto budget |',
      '|---|---:|---:|---:|---:|---:|')
    for (const v of ['S', 'C']) {
      const t = statistiche.versioni['3-' + v]
      righe.push('| ' + [v, t.risposte, t.visite, tripla(t.nodi), tripla(t.profondita),
        statistiche.anticipi.filter(x => x.versione === v).length].join(' | ') + ' |')
    }
    righe.push('', 'Arresti anticipati al massimo interno di 128 livelli ' + statistiche.anticipi.length +
      '. Nessun avviso di sicurezza. Partite oltre 200 semimosse ' + oltre200 +
      '. Controllati anche i risultati oltre soglia. Il ricalcolo dai PGN coincide con il primo attraversamento o con l’esaurimento del calendario.', '',
      '[Partite PGN](partite.pgn) · [Log per ID](uci) · [Controlli e arresti](controlli.json)', '')
  }
  righe.push('Le 320 aperture pianificate appartengono a 20 famiglie separate dalle 35 del pilota. ' +
    'Le estensioni legali non garantiscono posizioni equilibrate. Il risultato riguarda queste linee e questo limite di nodi.', '',
    '[Piano](PIANO.md) · [Aperture e separazione](APERTURE.md) · [Manifesto](piano.json) · [Comandi e verifica offline](comandi.md)', '')
  return righe.join('\n')
}

function controllaTempi(coda, giochi, fineCosto) {
  const liberi = new Map(), avvii = new Map()
  for (const e of coda.eventi) {
    assert(e.utc >= fineCosto)
    if (e.tipo === 'assegna') {
      assert(!coda.chiusura || e.utc <= coda.chiusura.utc)
      avvii.set(e.coppia, e.utc)
    } else {
      const g = giochi.get(e.id)
      assert(g.inizio >= avvii.get(g.coppia) && g.inizio >= (liberi.get(g.flusso) ?? fineCosto))
      liberi.set(g.flusso, e.utc)
    }
  }
}

export function conclusione({ calendario, contesto, sessione, costo, tempiCosto, offline }) {
  const output = (nome, bytes) => invariato(file(nome), bytes, offline)
  const { coda } = sessione
  const dati = { secondiCosto: tempo(tempiCosto.inizio, tempiCosto.fine), partite: coda.concluse }
  let sprt
  assert.equal(sessione.impronta, contesto.impronta)
  assert.equal(sessione.incidente, undefined)
  assert.deepEqual(coda.attive, {})
  assert.equal(coda.assegnate * 2, coda.concluse)
  assert(coda.concluse <= 640)
  assert.equal(coda.esito.stop, costo.passa)
  if (costo.passa) {
    assert.equal(coda.chiusura.assegnate, coda.assegnate)
    const sorgente = offline ? null : indice(area, contesto.impronta)
    if (!offline) assert.equal(sorgente.size, dati.partite)
    const giochi = new Map(), testi = [], misure = creaMisure(), nomi = []
    let turni = 0, oltre200 = 0
    for (let inizio = 1; inizio <= dati.partite; inizio += 40) {
      const nome = String(inizio).padStart(4, '0') + '.jsonl.gz'
      nomi.push(nome)
      const n = Math.min(40, dati.partite - inizio + 1)
      const lotto = offline ? gunzipSync(readFileSync(file('uci/' + nome))).toString().trimEnd().split('\n').map(s => JSON.parse(s))
        : Array.from({ length: n }, (_, j) => leggiID(sorgente.get(inizio + j)))
      assert.equal(lotto.length, n)
      for (const [j, g] of lotto.entries()) {
        assert.equal(g.id, inizio + j)
        testi.push(verificaPartita(g, calendario[g.id - 1], contesto, sessione, misure.aggiungi, true))
        turni += g.replies.length
        if (g.mosse.length + g.replies.length > 200) oltre200++
        giochi.set(g.id, riassumi(g))
      }
      if (!offline) output('uci/' + nome, gzipSync(lotto.map(g => JSON.stringify(g) + '\n').join('')))
      console.log('ID verificati', giochi.size, '/', dati.partite)
    }
    assert.deepEqual(readdirSync(file('uci')).sort(), nomi)
    ripercorri(calendario, coda, giochi)
    controllaTempi(coda, giochi, tempiCosto.fine)
    const elenco = [...giochi.values()]
    const pgn = testi.join('\n\n') + '\n'
    output('partite.pgn', pgn)
    sprt = rendiconto(elenco)
    assert.deepEqual(sprt.decisione, coda.esito)
    assert.deepEqual(verificaPGN(readFileSync(file('partite.pgn'), 'utf8'), calendario), sprt)
    output('sprt.json', json(sprt))
    Object.assign(dati, { gioco: concorrenza(elenco), statistiche: misure.riepilogo(), oltre200, turni,
      pgnSHA256: sha(pgn), confermaPGN: sprt.decisione,
      esiti: Object.fromEntries([...Map.groupBy(elenco, g => g.reason)].map(([k, v]) => [k, v.length])) })
  } else {
    assert.equal(dati.partite, 0)
    assert.equal(sessione.processi.length, 0)
  }
  output('controlli.json', json(dati))
  output('sessione.json', json(sessione))
  const rapporto = descrivi(costo, sessione, sprt, dati)
  output('RAPPORTO.md', rapporto)
  console.log(offline ? 'Riproduzione offline conforme.' : 'Consegna generata.')
  console.log('Costo relativo', costo.costo, 'partite', dati.partite, 'esito', sprt?.decisione ?? 'costo eccessivo')
}
