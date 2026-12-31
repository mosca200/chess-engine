import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { p, hash, peso } from '../auto01/comune.mjs'
import { valuta } from '../auto04/diagnosi.mjs'
import { punteggio } from '../auto04/esito.mjs'

const media = (righe, f) => righe.reduce((s, r) => s + f(r), 0) / righe.length
const firma = (nome, reti) => hash(nome === 'C' ? peso : reti[nome])

// Prima i turni della partita, poi le partite della famiglia, infine le famiglie.
// La medesima gerarchia di indici è condivisa da tutte le reti e dal genitore.
function indice({pool, partite}, genitore, reti, n, perFamiglia) {
  assert.equal(partite.length, n * perFamiglia)
  assert.equal(new Set(partite.map(g => g.id)).size, partite.length)
  const famiglie = Map.groupBy(partite, g => g.famiglia)
  assert.equal(famiglie.size, n)
  const turni = Map.groupBy(pool, r => r.partita), vuote = [], escluse = [], gruppi = []
  const v = valuta(reti[genitore])
  for (const [famiglia, giochi] of famiglie) {
    assert.equal(giochi.length, perFamiglia)
    const misurabili = []
    for (const g of giochi) {
      assert(g.bianco === genitore && g.nero === genitore)
      const righe = turni.get(g.id)
      if (!righe) { vuote.push(g.id); continue }
      for (const r of righe) assert.equal(r.previsione, p(v(r.fen)))
      misurabili.push({id:g.id, righe})
      turni.delete(g.id)
    }
    if (misurabili.length) gruppi.push({famiglia, misurabili})
    else escluse.push(famiglia)
  }
  assert(gruppi.length && turni.size === 0)
  return {gruppi, vuote, escluse, n:pool.length}
}

function errori({gruppi, vuote, escluse, n}, v) {
  let cambi = 0
  function aggrega(a) {
    const seguito = media(a, x => x.seguito), esito = media(a, x => x.esito)
    return {seguito, esito, media:(seguito + esito) / 2}
  }
  const famiglie = gruppi.map(({famiglia, misurabili}) => {
    const partite = misurabili.map(({id, righe}) => {
      const perdite = righe.map(r => {
        const q = v ? p(v(r.fen)) : r.previsione
        if (q !== r.previsione) cambi++
        return {seguito:(q - r.seguito)**2, esito:(q - r.esito)**2}
      })
      return {id, n:righe.length, ...aggrega(perdite)}
    })
    return {famiglia, partite, ...aggrega(partite)}
  })
  return {n, cambi, vuote, escluse, famiglie, ...aggrega(famiglie)}
}

export function seleziona(genitore, proposte, reti, studio, controllo) {
  assert.equal(proposte.length, 4)
  assert.equal(new Set(proposte.map(h => h.nome)).size, 4)
  const s = indice(studio, genitore, reti, 8, 5), c = indice(controllo, genitore, reti, 4, 3)
  const riferimento = {studio:errori(s), controllo:errori(c)}
  function variazione(campione, prima, v) {
    const misure = errori(campione, v)
    const dopo = misure.media, delta = prima - dopo
    assert(Number.isFinite(delta))
    return {prima, dopo, delta, relativo:delta / Math.max(.001, prima), misure}
  }
  const prove = proposte.map(({nome}) => {
    assert(reti[nome])
    const v = valuta(reti[nome])
    return {nome, studio:variazione(s, riferimento.studio.media, v),
      controllo:variazione(c, riferimento.controllo.media, v)}
  })
  const scelta = prove.toSorted((a, b) => a.controllo.dopo - b.controllo.dopo ||
    (a.nome < b.nome ? -1 : 1))[0].nome
  return {genitore, riferimento, prove, scelta}
}

// Verifica anche le coppie a colori invertiti e l'identità delle aperture
// fra confronti. L'arbitro ha già verificato la causa di ogni esito.
function serie(partite, a, b, n, perFamiglia) {
  assert.notEqual(a, b)
  const sfide = partite.filter(g => (g.bianco === a && g.nero === b) || (g.bianco === b && g.nero === a))
  assert.equal(sfide.length, 2 * n * perFamiglia)
  const famiglie = Map.groupBy(sfide, g => g.famiglia), radici = new Map(), gruppi = {}
  assert.equal(famiglie.size, n)
  for (const [famiglia, giochi] of famiglie) {
    const aperture = Map.groupBy(giochi, g => g.apertura)
    assert.equal(aperture.size, perFamiglia)
    for (const [apertura, coppia] of aperture) {
      assert.equal(coppia.length, 2)
      const [x, y] = coppia
      assert(x.bianco === y.nero && x.fen === y.fen && !radici.has(x.fen))
      assert.deepEqual(x.mosse, y.mosse)
      radici.set(x.fen, {famiglia, apertura, mosse:x.mosse})
    }
    gruppi[famiglia] = punteggio(giochi, a)
  }
  return {radici, gruppi, totale:punteggio(sfide, a)}
}

export function decidi({genitore, scelta, prove}, partite, linea, reti) {
  assert.equal(genitore, linea.at(-1))
  assert.equal(partite.length, 32)
  const {gruppi, totale} = serie(partite, scelta, genitore, 4, 4)
  const x = prove.find(r => r.nome === scelta).controllo
  const sha256 = firma(scelta, reti)
  const giaPresente = linea.find(k => firma(k, reti) === sha256) ?? null
  const condizioni = {copertura:x.misure.escluse.length === 0, errore:x.dopo < x.prima,
    punti:totale.punti > 16, nuova:giaPresente === null}
  const accettata = Object.values(condizioni).every(Boolean)
  return {genitore, scelta, sha256, giaPresente, ...totale, gruppi, condizioni, accettata,
    prossimo:accettata ? scelta : genitore}
}

export function confronti(D, R, reti) {
  for (const linea of [D, R]) {
    assert(linea[0] === 'C' && linea.length <= 7)
    assert.equal(new Set(linea.map(k => firma(k, reti))).size, linea.length)
  }
  const modelli = {C:'C', D:D.at(-1), R:R.at(-1), P:D.at(-2) ?? null}
  const nomi = [], firme = {}, ruoli = {}
  for (const [ruolo, k] of Object.entries(modelli)) {
    if (!k) { ruoli[ruolo] = null; continue }
    const sha = firma(k, reti)
    ruoli[ruolo] = nomi.find(a => firme[a] === sha) ?? k
    if (!nomi.includes(ruoli[ruolo])) {
      nomi.push(k)
      firme[k] = sha
    }
  }
  const coppie = [], richieste = {}, prima = new Map()
  for (const titolo of ['D-C', 'D-P', 'D-R', 'R-C']) {
    const [a, b] = titolo.split('-').map(x => ruoli[x])
    if (!b || a === b) {
      richieste[titolo] = {esclusione:b ? 'Modelli identici' : 'D invariato'}
      continue
    }
    const chiave = [a, b].sort().join('/')
    if (!prima.has(chiave)) {
      coppie.push([a, b])
      prima.set(chiave, titolo)
    }
    const fonte = prima.get(chiave)
    richieste[titolo] = {a, b, fonte, invertita:a !== ruoli[fonte[0]]}
  }
  return {modelli, ruoli, nomi, firme, coppie, richieste, aggiornamenti:{D:D.length-1, R:R.length-1}}
}

const seme = 15081, repliche = 10000
function ricampiona(piano, partite) {
  const prove = {}, gruppi = {}
  if (!partite.length) return {prove, gruppi, repliche:0}
  let comuni
  const famiglie = [...new Set(partite.map(g => g.famiglia))].sort()
  assert.equal(famiglie.length, 10)
  for (const f of famiglie) gruppi[f] = {}
  for (const [k, r] of Object.entries(piano.richieste)) {
    if (r.esclusione) continue
    const dati = serie(partite, r.a, r.b, 10, 5)
    comuni ??= dati.radici
    assert.deepEqual(dati.radici, comuni)
    prove[k] = {fonte:r.fonte, invertita:r.invertita, ...dati.totale}
    for (const f of famiglie) gruppi[f][k] = dati.gruppi[f]
  }
  const nomi = Object.keys(prove), campioni = nomi.map(() => []), estrai = random(seme)
  for (let i=0; i<repliche; i++) {
    const punti = nomi.map(() => 0)
    for (let j=0; j<10; j++) {
      const gruppo = gruppi[famiglie[Math.floor(estrai()*10)]]
      for (const [h, k] of nomi.entries()) punti[h] += gruppo[k].punti
    }
    // Ciascun totale è su 100 partite e quindi anche una percentuale.
    punti.forEach((v, h) => campioni[h].push(v))
  }
  for (const [h, k] of nomi.entries()) {
    const t = campioni[h].sort((a,b) => a - b), ic = [t[249], t[9749]]
    Object.assign(prove[k], {ic, nonDegenere:ic[0] !== ic[1]})
  }
  return {prove, gruppi, seme, repliche}
}

export function riepilogo(piano, partite, costo, sim) {
  assert.equal(partite.length, 100 * piano.coppie.length)
  assert.equal(sim.length, 18 + Number(partite.length > 0))
  const controlli = sim.every((x, i) => {
    const n = [40,12,32][i%3]
    return x.anomalie === 0 && x.massimoPartite === 12 && x.massimoRicerche === 12 &&
      x.nsDodici > 0 && (i < 18 ? [n,2*n].includes(x.partite) : x.partite === partite.length)
  })
  assert(controlli)
  const fisiche = sim.reduce((s,x) => s + x.partite, 0), logiche = 1008 + partite.length
  assert(fisiche <= logiche && logiche <= 1408)
  const campioni = ricampiona(piano, partite), {prove} = campioni
  const c = costo.misure.C.ns, d = costo.misure[piano.ruoli.D].ns
  assert(c > 0 && d > 0)
  const condizioni = {aggiornamenti:piano.aggiornamenti.D >= 2, primaria:prove['D-C']?.punti > 50,
    ultimoPasso:prove['D-P']?.punti > 50, costo:10*d <= 11*c, controlli}
  const candidato = Object.values(condizioni).every(Boolean)
  const confronto = prove['D-R']
  const autonomia = Boolean(piano.aggiornamenti.D && confronto?.nonDegenere && confronto.ic[0] > 50)
  return {...campioni, fisiche, logiche, riusi:logiche-fisiche, rapporto:d/c, condizioni,
    candidato, autonomia, verdetto:candidato ? 'D candidato da confermare' : 'Esito negativo, conservare C',
    sulCaso:autonomia ? 'Vantaggio di D su R nel confronto finale' : 'Vantaggio di D su R non dimostrato'}
}
