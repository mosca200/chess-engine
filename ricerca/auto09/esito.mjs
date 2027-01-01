import assert from 'node:assert/strict'
import { punteggio } from '../auto04/esito.mjs'
import { random } from '../banco/piano.mjs'
import { compare } from '../banco/risposta.mjs'
import { limiti } from '../auto01/coda.mjs'

const coppie = ['R34-A','R34-C','R34-M','A-C','A-M','M-C']
const colori = ['bianco','nero']
const seme = 19081, repliche = 10000
const tabella = (chiavi, calcola) => Object.fromEntries(chiavi.map(k => [k, calcola(k)]))
const coppia = g => g.chi + '-' + g.avversario
const colore = g => g.bianco === g.chi ? 'bianco' : 'nero'

function verifica(partite, sim) {
  assert.equal(partite.length, 1728)
  assert.equal(sim.partite, partite.length)
  assert(Number.isSafeInteger(sim.anomalie) && sim.anomalie >= 0)
  assert.equal(sim.massimoPartite, 12)
  assert.equal(sim.massimoRicerche, 12)
  assert(sim.nsDodici > 0)
  const radici = new Map(), id = new Set()
  for (const g of partite) {
    assert(Number.isInteger(g.id) && g.id >= 1 && g.id <= 1728 && !id.has(g.id))
    id.add(g.id)
    assert.equal(g.fase, 'torneo')
    assert(Number.isInteger(g.apertura) && g.apertura >= 1 && g.apertura <= 144)
    assert(g.replies.length && g.replies.length === g.tempi.length)
    assert(coppie.includes(coppia(g)))
    assert.deepEqual([g.bianco, g.nero].sort(), [g.chi, g.avversario].sort())
    if (!radici.has(g.apertura)) radici.set(g.apertura, { prima: g, viste: new Set() })
    const { prima, viste } = radici.get(g.apertura)
    assert.equal(prima.famiglia, g.famiglia)
    assert.equal(prima.fen, g.fen)
    assert.deepEqual(prima.mosse, g.mosse)
    const chiave = coppia(g) + '/' + colore(g)
    assert(!viste.has(chiave), 'Confronto duplicato a radice e colore uguali')
    viste.add(chiave)
  }
  assert.equal(radici.size, 144)
  assert.equal(new Set([...radici.values()].map(x => x.prima.fen)).size, 144)
  for (const { viste } of radici.values()) assert.equal(viste.size, 12)
}

function punteggi(partite) {
  return tabella(coppie, k => {
    const serie = partite.filter(g => coppia(g) === k)
    const chi = serie[0].chi
    return { ...punteggio(serie, chi),
      ...tabella(colori, c => punteggio(serie.filter(g => g[c] === chi), chi)) }
  })
}

function intervallo(v) {
  v.sort((a,b) => a - b)
  const ic = [v[249], v[9749]]
  return { ic, includePareggio: ic[0] <= 50 && ic[1] >= 50 }
}

function risultati(partite) {
  const gruppi = Map.groupBy(partite, g => g.famiglia)
  const nomi = [...gruppi.keys()].sort()
  assert.equal(nomi.length, 24)
  const totale = punteggi(partite)
  const perFamiglia = tabella(nomi, f => {
    const gruppo = gruppi.get(f)
    assert.equal(gruppo.length, 72)
    return punteggi(gruppo)
  })
  // Una stessa estrazione di 24 famiglie produce sei punteggi e un minimo.
  const estrai = random(seme), distribuzioni = tabella(coppie, () => []), minimi = []
  const minimoR34 = punti => Math.min(punti['R34-A'], punti['R34-C'], punti['R34-M'])
  for (let i = 0; i < repliche; i++) {
    const punti = tabella(coppie, () => 0)
    for (let j = 0; j < 24; j++) {
      const famiglia = perFamiglia[nomi[Math.floor(24 * estrai())]]
      for (const k of coppie) punti[k] += famiglia[k].punti
    }
    for (const k of coppie) distribuzioni[k].push(100 * punti[k] / 288)
    minimi.push(100 * minimoR34(punti) / 288)
  }
  const prove = tabella(coppie, k => {
    const { n, vinte, patte, perse, punti, percentuale } = totale[k]
    return { n, vinte, patte, perse, punti, percentuale, ...intervallo(distribuzioni[k]) }
  })
  const punti = minimoR34(tabella(coppie, k => prove[k].punti))
  const minimo = { n: 288, punti, percentuale: 100 * punti / 288, ...intervallo(minimi) }
  return { prove, minimo, famiglie: { totale, perFamiglia } }
}

const fasce = ['1','2-20','21-40','41-60','61+']
const fascia = i => i === 1 ? '1' : i <= 20 ? '2-20' : i <= 40 ? '21-40' : i <= 60 ? '41-60' : '61+'
const rapporto = (a,b) => b ? a / b : null

function contatore() {
  return { partite: 0, turni: 0, A: 0, C: 0, transizioni: 0, cambi: 0, arresti: 0, estensioni: 0,
    sottoQuota: 0, oltreQuota: 0, limiteProfonditaPrimaDelTetto: 0, nodi: 0, creditoIniziale: 0, creditoResiduo: 0 }
}

function profilo(giochi, chi) {
  const totale = contatore(), bande = tabella(fasce, contatore)
  const quota = limiti.nodes
  for (const g of giochi) {
    let i = 0, precedente, banda, credito = 0
    totale.partite++
    for (const q of g.replies) {
      if (q.engine !== chi) continue
      const { tipo, nodi, traccia } = q
      assert.equal(q.creditoPrima, credito)
      assert(tipo === 'A' ? [0,1,2].includes(traccia.a) : tipo === 'C' && traccia === null)
      const azione = traccia?.a ?? 1
      const tetto = azione === 0 ? traccia.n : azione * quota
      assert(Number.isSafeInteger(nodi) && nodi > 0 && nodi <= tetto)
      assert(azione !== 2 || credito >= quota)
      const nuova = bande[fascia(++i)]
      if (nuova !== banda) {
        if (banda) banda.creditoResiduo += credito
        banda = nuova
        banda.partite++
        banda.creditoIniziale += credito
      }
      for (const x of [totale, banda]) {
        x.turni++
        x[tipo]++
        if (precedente) {
          x.transizioni++
          if (precedente !== tipo) x.cambi++
        }
        if (azione === 0) x.arresti++
        if (azione === 2) x.estensioni++
        if (nodi < quota) x.sottoQuota++
        if (nodi > quota) x.oltreQuota++
        if (nodi < tetto) x.limiteProfonditaPrimaDelTetto++
        x.nodi += nodi
      }
      precedente = tipo
      credito += quota - nodi
      assert.equal(q.creditoDopo, credito)
    }
    if (banda) banda.creditoResiduo += credito
    totale.creditoResiduo += credito
  }
  for (const x of [totale, ...Object.values(bande)]) {
    assert.equal(x.creditoResiduo, x.creditoIniziale + quota * x.turni - x.nodi)
    x.quotaA = rapporto(x.A, x.turni)
    x.frequenzaCambio = rapporto(x.cambi, x.transizioni)
    x.nodiPerTurno = rapporto(x.nodi, x.turni)
    x.creditoMedioResiduo = rapporto(x.creditoResiduo, x.partite)
  }
  return { totale, bande }
}

// Scarti M meno R34. Confronto esatto prima della conversione per il resoconto.
// Per i nodi il denominatore è la media di R34, per le frequenze l'unità.
function scarto(m, dm, r, dr, relativo = false) {
  if (!dm || !dr || (relativo && !r)) return null
  const delta = BigInt(m) * BigInt(dr) - BigInt(r) * BigInt(dm)
  const base = BigInt(dm) * BigInt(relativo ? r : dr)
  const entro = 100n * delta <= 5n * base && 100n * delta >= -5n * base
  return { valore: Number(100n * delta) / Number(base), entro }
}

export function confrontoModalita(R34, M) {
  const misure = {
    quotaAPP: scarto(M.A, M.turni, R34.A, R34.turni),
    cambiPP: scarto(M.cambi, M.transizioni, R34.cambi, R34.transizioni),
    nodiPercento: scarto(M.nodi, M.turni, R34.nodi, R34.turni, true)
  }
  const scarti = tabella(Object.keys(misure), k => misure[k]?.valore ?? null)
  return { R34, M, scarti, entroTolleranza: tabella(Object.keys(misure), k => misure[k]?.entro ?? null) }
}

function confronti(partite) {
  function serie(avversario) {
    const [r, m] = ['R34','M'].map(chi => {
      const giochi = partite.filter(g => {
        if (avversario === 'diretto') return coppia(g) === 'R34-M'
        const giocatori = [g.bianco, g.nero]
        return giocatori.includes(chi) && (!avversario || giocatori.includes(avversario))
      })
      assert.equal(giochi.length, avversario ? 288 : 864)
      return profilo(giochi, chi)
    })
    return { ...confrontoModalita(r.totale, m.totale),
      fasce: tabella(fasce, k => confrontoModalita(r.bande[k], m.bande[k])) }
  }
  const diretto = serie('diretto')
  const comparabile = Object.values(diretto.entroTolleranza).every(v => v === true)
  return { diretto, globale: serie(), controA: serie('A'), controC: serie('C'),
    tolleranze: { quotaAPP: 5, cambiPP: 5, nodiPercento: 5 }, comparabile }
}

// L'identità di ricerca è più ampia di quella di riuso del banco. Strategie
// diverse possono aver richiesto la stessa modalità sullo stesso prefisso.
function coerenza(partite, sim) {
  const indice = new Map()
  let verifiche = 0, fraGiocatoriDiversi = 0, riusi = 0
  for (const g of partite) for (const [i,q] of g.replies.entries()) {
    const chiave = q.tipo + '/' + q.creditoPrima + '/' + q.position
    if (g.tempi[i][3]) riusi++
    const prima = indice.get(chiave)
    if (!prima) {
      indice.set(chiave, { id: g.id, risposta: q })
      continue
    }
    const p = prima.risposta
    const richiesta = { prima: prima.id, seconda: g.id, ply: q.ply, tipo: q.tipo, credito: q.creditoPrima }
    assert.equal(p.fen, q.fen)
    assert.equal(p.go, q.go)
    assert.deepEqual(p.options, q.options)
    // compare mantiene ordine, contatori, scelte e anche la riga auto03.
    compare(p.lines, q.lines, richiesta)
    assert.equal(p.move, q.move)
    assert.equal(p.nodi, q.nodi)
    assert.equal(p.creditoDopo, q.creditoDopo)
    assert.deepEqual(p.traccia, q.traccia)
    verifiche++
    if (p.engine !== q.engine) fraGiocatoriDiversi++
  }
  assert.equal(riusi, sim.riusi)
  assert.equal(indice.size + verifiche, sim.turni)
  assert.equal(sim.ricerche + riusi, sim.turni)
  assert(verifiche >= riusi)
  return { turni: sim.turni, chiavi: indice.size, verifiche, riusi,
    verificheFraRicercheFisiche: verifiche - riusi, fraGiocatoriDiversi, anomalie: 0 }
}

function prefisso(r, a) {
  const esitiCoincidenti = r.result === a.result
  const deltaPunti = punteggio([r], 'R34').punti - punteggio([a], 'A').punti
  let comuni = 0, modalitaDiversaMossaUguale = 0, stessaModalitaCreditoDiversoMossaUguale = 0
  let verifichePariCondizioni = 0, divergenza = null
  for (; comuni < Math.min(r.replies.length, a.replies.length); comuni++) {
    const p = r.replies[comuni], q = a.replies[comuni]
    assert.equal(p.position, q.position)
    assert.equal(p.ply, q.ply)
    const modalitaDiversa = p.tipo !== q.tipo, creditoDiverso = p.creditoPrima !== q.creditoPrima
    if (!modalitaDiversa && !creditoDiverso) verifichePariCondizioni++
    if (p.move !== q.move) {
      assert(modalitaDiversa || creditoDiverso, 'Mossa diversa a parità di storia, modalità e credito')
      assert.equal(p.engine, 'R34')
      assert.equal(q.engine, 'A')
      divergenza = { ply: p.ply, modalitaDiversa, creditoDiverso,
        R34: { mossa: p.move, tipo: p.tipo, credito: p.creditoPrima },
        A: { mossa: q.move, tipo: q.tipo, credito: q.creditoPrima } }
      break
    }
    if (modalitaDiversa) modalitaDiversaMossaUguale++
    else if (creditoDiverso) stessaModalitaCreditoDiversoMossaUguale++
  }
  if (!divergenza) {
    assert.equal(r.replies.length, a.replies.length)
    assert(esitiCoincidenti, 'Esiti diversi a parità di mosse')
    assert.equal(r.reason, a.reason)
    assert.equal(r.final, a.final)
  }
  return { apertura: r.apertura, famiglia: r.famiglia, colore: colore(r), idR34: r.id, idA: a.id,
    risultatoR34: r.result, risultatoA: a.result, esitiCoincidenti, deltaPunti, comuni, verifichePariCondizioni,
    modalitaDiversaMossaUguale, stessaModalitaCreditoDiversoMossaUguale, divergenza }
}

function conta(righe) {
  const somma = k => righe.reduce((s,x) => s + x[k], 0)
  const numero = f => righe.filter(f).length
  return { coppie: righe.length, identiche: numero(x => !x.divergenza), esitiCoincidenti: somma('esitiCoincidenti'),
    miglioriR34: numero(x => x.deltaPunti > 0), miglioriA: numero(x => x.deltaPunti < 0),
    deltaPunti: somma('deltaPunti'), semimosseComuni: somma('comuni'),
    verifichePariCondizioni: somma('verifichePariCondizioni'),
    modalitaDiversaMossaUguale: somma('modalitaDiversaMossaUguale'),
    partiteConModalitaDiversaMossaUguale: numero(x => x.modalitaDiversaMossaUguale > 0),
    stessaModalitaCreditoDiversoMossaUguale: somma('stessaModalitaCreditoDiversoMossaUguale'),
    divergenzeModalitaDiversa: numero(x => x.divergenza?.modalitaDiversa),
    divergenzeCreditoDiverso: numero(x => x.divergenza?.modalitaDiversa === false),
    divergenzeEntrambeDifferenze: numero(x => x.divergenza?.modalitaDiversa && x.divergenza.creditoDiverso) }
}

function sequenze(partite, sim) {
  const controlli = coerenza(partite, sim)
  const gruppi = Map.groupBy(partite.filter(g => g.avversario === 'C' && g.chi !== 'M'), g => g.apertura)
  const dettaglio = []
  for (const apertura of [...gruppi.keys()].sort((a,b) => a - b)) {
    const g = gruppi.get(apertura)
    for (const c of colori) dettaglio.push(prefisso(g.find(x => x[c] === 'R34'), g.find(x => x[c] === 'A')))
  }
  const totale = conta(dettaglio)
  assert.equal(totale.coppie, 288)
  assert.equal(totale.identiche + totale.divergenzeModalitaDiversa + totale.divergenzeCreditoDiverso, 288)
  const perColore = righe => tabella(colori, c => conta(righe.filter(x => x.colore === c)))
  const famiglie = Map.groupBy(dettaglio, x => x.famiglia)
  const perFamiglia = tabella([...famiglie.keys()].sort(), k => ({
    ...conta(famiglie.get(k)), ...perColore(famiglie.get(k))
  }))
  return { totale, perColore: perColore(dettaglio), perFamiglia, coerenza: controlli, dettaglio }
}

export function riepilogo(partite, simultaneita) {
  verifica(partite, simultaneita)
  const { prove, minimo, famiglie } = risultati(partite)
  const confronto = confronti(partite), prefissi = sequenze(partite, simultaneita)
  assert.equal(prefissi.totale.deltaPunti, prove['R34-C'].punti - prove['A-C'].punti)
  const supera = tabella(['A','C','M'], k => prove['R34-' + k].punti > 144)
  const anomalie = simultaneita.anomalie + prefissi.coerenza.anomalie
  const comparabile = confronto.comparabile
  const candidato = Object.values(supera).every(Boolean) && comparabile && anomalie === 0
  const verdetto = candidato ? 'R34 candidato da confermare, C-PVS resta stabile' :
    'R34 non candidato, C-PVS resta stabile'
  const sceltaContestuale = !comparabile ? 'Giudizio sospeso, controllo poco comparabile' :
    anomalie ? 'Giudizio sospeso per anomalie' :
    supera.M ? 'R34 supera M nel campione' : 'R34 non supera M nel campione'
  const esito = { primaria: 'R34-A', partite: partite.length, completa: true, seme, repliche, prove, minimo,
    supera, comparabile, anomalie, candidato, verdetto, sceltaContestuale }
  return { esito, famiglie, confronto, sequenze: prefissi }
}
