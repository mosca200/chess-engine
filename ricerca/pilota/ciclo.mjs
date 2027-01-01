import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { chiave, posizioniLibro, preparaFase } from './aperture.mjs'
import { area, run, invariato, json, leggi, leggiID, ora, hash, sha } from './archivio.mjs'
import { rigioca, giocaFase } from './partite.mjs'
import { exe } from './piano.mjs'
import { train, validate, weightText, BASE } from './training.mjs'
import { analisiSfida } from './sfida.mjs'
import { costo, creaMisure, risorse, chiudiSegmento, fasi, rapporto } from './misure.mjs'

const file = nome => join(run, nome)
const pacchetto = id => 'uci/' + String(id).padStart(4, '0') + '.jsonl.gz'

// Gruppi di 40 per limitare la memoria durante il ricalcolo e mantenere
// log completi di richieste e risposte ben sotto la soglia per file Git.
function lotto(righe, indice, offline) {
  const path = file(pacchetto(righe[0].id))
  if (offline) {
    const records = gunzipSync(readFileSync(path)).toString().trimEnd().split('\n').map(s => JSON.parse(s))
    assert.equal(records.length, righe.length)
    return records
  }
  const records = righe.map(r => leggiID(indice.get(r.id)))
  const data = records.map(g => JSON.stringify(g) + '\n').join('')
  invariato(path, gzipSync(data))
  return records
}

function elaborazione(fase, games, escluse, model, sessione) {
  const { stato, offline, salvaStato } = sessione
  const chiave = fase === 1 ? 'modello' : 'validazione'
  const campione = 'campione-' + fase + '.json.gz'
  const descrizione = chiave + '.json'
  const path = offline ? file : nome => join(area, nome)
  let risultato
  const congelato = stato[chiave]
  if (!offline && congelato) {
    // Alla ripresa non si ricalibra C. I due file sono legati ai log e allo
    // stato di fase attraverso le impronte già salvate prima di procedere.
    risultato = leggi(path(descrizione))
    assert.equal(hash(path(descrizione)), congelato.sha)
    assert.equal(sha(gunzipSync(readFileSync(path(campione)))), risultato.sampleSha256)
  } else {
    const t = ora()
    const motore = offline ? undefined : exe.C
    const dati = fase === 1 ? train(games, escluse, motore) : validate(games, escluse, model, motore)
    risultato = dati.model ?? dati.metrics
    const bytes = JSON.stringify(dati.sample)
    assert.equal(sha(bytes), risultato.sampleSha256)
    if (offline) assert.equal(gunzipSync(readFileSync(path(campione))).toString(), bytes)
    else invariato(path(campione), gzipSync(bytes))
    invariato(path(descrizione), json(risultato), offline)
    if (fase === 1) invariato(path('C.pesi'), dati.weights, offline)
    if (!offline) {
      stato[chiave] = { inizio: t, fine: ora(), sha: hash(path(descrizione)), pesi: risultato.weightsSha256 }
      salvaStato()
    }
  }
  assert.equal(stato[chiave].sha, hash(path(descrizione)))
  assert.equal(stato[chiave].pesi, risultato.weightsSha256)
  assert.equal(hash(path('C.pesi')), risultato.weightsSha256)
  for (const nome of [descrizione, campione, 'C.pesi'])
    if (!offline) invariato(file(nome), readFileSync(path(nome)))
  return risultato
}

async function raccogli(sessione, fase, partite, contesto) {
  const { stato, indice, salvaStato, fermo, mostra } = sessione
  for (const r of partite) {
    if (indice.has(r.id)) rigioca(leggiID(indice.get(r.id)), r, contesto, null, null, false)
  }
  if (partite.every(r => indice.has(r.id))) return
  assert(!stato.chiuse[fase] && ![...indice.keys()].some(id => id > partite.at(-1).id), 'Fase successiva già iniziata')
  if (fermo()) return
  const segmento = { fase, inizio: risorse() }
  stato.segmenti.push(segmento)
  salvaStato()
  try {
    await giocaFase({ dir: area, indice, righe: partite, contesto, exe, stato, salvaStato, fermo, mostra })
  } finally {
    chiudiSegmento(segmento, indice, stato)
    salvaStato()
  }
}

export async function ciclo(sessione) {
  const { offline, stato, indice, piano, salvaStato } = sessione
  const { p, impronta } = piano
  const output = (nome, bytes) => invariato(file(nome), bytes, offline)
  const calendario = leggi(file('calendario.json')), riserve = leggi(file('riserve.json'))
  const libro = posizioniLibro(calendario, riserve), viste = new Set(), famiglie = new Set(), radici = new Set()
  const controlli = { libro: libro.size, continuazioni: [], separazione: [], id: 0 }
  const sostituzioni = [], costi = {}, misure = creaMisure()
  let model, metrics, sfida, bytes = 0
  for (const fase of [1, 2, 3]) {
    const { partite, sostituzioni: cambi } = preparaFase(calendario, riserve, fase, viste)
    const nuove = new Set(partite.map(r => r.famiglia))
    assert(![...nuove].some(x => famiglie.has(x)))
    for (const x of nuove) famiglie.add(x)
    for (const r of partite) {
      assert.equal(r.chiave, chiave(r.fen))
      assert(!viste.has(r.chiave))
      if (r.nero !== 'C') {
        assert(!radici.has(r.chiave))
        radici.add(r.chiave)
      }
    }
    const escluse = fase === 1 ? libro : fase === 2 ? libro.union(viste) : null
    const contesto = { impronta, eseguibili: fase === 3 ? p.exe : { S: p.exe.S },
      pesi: fase === 3 ? model.weightsSha256 : sha(weightText(BASE)) }
    const programma = json({ fase, contesto, viste: viste.size, cambi, partite })
    if (!offline) {
      stato.fase = fase
      invariato(join(area, 'fase-' + fase + '.json'), programma)
      salvaStato()
      sessione.mostra(true)
      await raccogli(sessione, fase, partite, contesto)
      if (!partite.every(r => indice.has(r.id))) return false
    }
    if (!offline) stato.programmi[fase] ??= sha(programma)
    assert.equal(stato.programmi[fase], sha(programma))
    output('fase-' + fase + '.json', programma)
    sostituzioni.push(...cambi)
    console.log(fasi[fase] + ' · verifica completa UCI e PGN')
    const games = [], pgn = []
    for (let n = 0; n < partite.length; n += 40) {
      const righe = partite.slice(n, n + 40)
      const records = lotto(righe, indice, offline)
      bytes += statSync(file(pacchetto(righe[0].id))).size
      for (const [j, g] of records.entries()) {
        assert.equal(++controlli.id, g.id)
        pgn.push(rigioca(g, righe[j], contesto, viste, misure.aggiungi))
        games.push({ ...g, replies: g.replies.map(({ move }) => ({ move })) })
      }
    }
    output('partite-' + fase + '.pgn', pgn.join('\n\n') + '\n')
    controlli.continuazioni.push(viste.size)
    controlli.separazione.push({ fase, esclusioni: escluse?.size ?? null, famiglie: [...nuove].sort() })
    costi[fase] = costo(fase, games, stato)
    if (fase > 1) {
      const precedente = fase === 2 ? stato.modello : stato.validazione
      assert(precedente.fine <= costi[fase].inizio && costi[fase - 1].fine <= precedente.inizio)
    }
    if (!offline && !stato.chiuse[fase]) {
      stato.chiuse[fase] = ora()
      salvaStato()
    }
    if (fase === 1) model = elaborazione(1, games, escluse, null, sessione)
    if (fase === 2) metrics = elaborazione(2, games, escluse, model, sessione)
    if (fase === 3) sfida = analisiSfida(games, metrics, model)
    console.log('Fase ' + fase + ' verificata · ' + controlli.id + '/1000')
  }
  assert.equal(controlli.id, 1000)
  assert.equal(famiglie.size, 35)
  assert.equal(radici.size, 800)
  assert.equal(Object.keys(stato.byteID).length, 1000)
  assert.equal(stato.impronta, impronta)
  assert.equal(stato.incidenti.length, 0, 'Incidente tecnico da esaminare')
  const stats = misure.riepilogo()
  const dettagli = { ...controlli, stats, costi, sostituzioni, bytes }
  output('controlli.json', json(dettagli))
  output('sfida.json', json(sfida))
  if (!offline) {
    stato.fine ??= ora()
    salvaStato()
  }
  output('sessione.json', json(stato))
  const testo = rapporto({ model, metrics, stats, sfida, costi, stato, sostituzioni, bytes, controlli })
  output('RAPPORTO.md', testo)
  console.log(offline ? 'Ricalcolo da UCI, campioni, pesi, sfida, rapporto e PGN conformi.' : testo)
  return true
}
