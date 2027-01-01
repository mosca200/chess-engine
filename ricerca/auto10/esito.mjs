import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { punteggio } from '../auto04/esito.mjs'
import { minimo, quota } from '../auto03/ricerca.mjs'

const seme = 20081, repliche = 10000
const coppie = ['A-B1','A-B2','B1-C','B2-C','A-C']
const medie = { 'A-B': ['A-B1','A-B2'], 'B-C': ['B1-C','B2-C'] }
const prove = [...coppie, ...Object.keys(medie)]
const colori = ['bianco','nero']
const tabella = (chiavi, calcola) => Object.fromEntries(chiavi.map(k => [k, calcola(k)]))
const coppia = g => g.chi + '-' + g.avversario

function verifica(partite, sim) {
  assert.equal(partite.length, 1440)
  assert.equal(sim.partite, partite.length)
  assert(Number.isSafeInteger(sim.anomalie) && sim.anomalie >= 0)
  assert.equal(sim.massimoPartite, 12)
  assert.equal(sim.massimoRicerche, 12)
  assert(sim.nsDodici > 0)
  const radici = new Map(), id = new Set()
  let turni = 0
  for (const g of partite) {
    assert(Number.isInteger(g.id) && g.id >= 1 && g.id <= 1440 && !id.has(g.id))
    id.add(g.id)
    assert.equal(g.fase, 'torneo')
    assert(Number.isInteger(g.apertura) && g.apertura >= 1 && g.apertura <= 144)
    assert(g.replies.length && g.replies.length === g.tempi.length)
    turni += g.replies.length
    assert(coppie.includes(coppia(g)))
    assert.deepEqual([g.bianco, g.nero].sort(), [g.chi, g.avversario].sort())
    if (!radici.has(g.apertura)) radici.set(g.apertura, { prima: g, viste: new Set() })
    const { prima, viste } = radici.get(g.apertura)
    assert.equal(prima.famiglia, g.famiglia)
    assert.equal(prima.fen, g.fen)
    assert.deepEqual(prima.mosse, g.mosse)
    const chiave = coppia(g) + '/' + g.bianco
    assert(!viste.has(chiave), 'Confronto duplicato a radice e colore uguali')
    viste.add(chiave)
  }
  assert.equal(sim.turni, turni)
  assert.equal(new Set([...radici.values()].map(x => x.prima.fen)).size, 144)
  for (const { viste } of radici.values()) assert.equal(viste.size, 10)
}

// Le repliche hanno uguale numerosità anche entro famiglia e colore.
// La media delle percentuali è quindi esatta usando la somma dei mezzi punti.
function media(x, y) {
  assert.equal(x.n, y.n)
  const somma = tabella(['n','vinte','patte','perse','punti'], k => x[k] + y[k])
  return { ...somma, percentuale: 100 * somma.punti / somma.n }
}

function punteggi(partite) {
  const serie = tabella(coppie, k => {
    const giochi = partite.filter(g => coppia(g) === k), chi = giochi[0].chi
    return { ...punteggio(giochi, chi),
      ...tabella(colori, c => punteggio(giochi.filter(g => g[c] === chi), chi)) }
  })
  for (const [k,[x,y]] of Object.entries(medie)) {
    serie[k] = { ...media(serie[x], serie[y]),
      ...tabella(colori, c => media(serie[x][c], serie[y][c])) }
  }
  return serie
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
    assert.equal(gruppo.length, 60)
    return punteggi(gruppo)
  })
  const estrai = random(seme)
  const campioni = tabella(prove, () => ({ tutti: [], bianco: [], nero: [] }))
  for (let i = 0; i < repliche; i++) {
    // Le stesse 24 estrazioni per tutte le serie, comprese le due repliche.
    const punti = tabella(coppie, () => ({ bianco: 0, nero: 0 }))
    for (let j = 0; j < 24; j++) {
      const gruppo = perFamiglia[nomi[Math.floor(24 * estrai())]]
      for (const k of coppie) {
        punti[k].bianco += gruppo[k].bianco.punti
        punti[k].nero += gruppo[k].nero.punti
      }
    }
    for (const [k,[x,y]] of Object.entries(medie))
      punti[k] = tabella(colori, c => punti[x][c] + punti[y][c])
    for (const k of prove) {
      campioni[k].tutti.push(100 * (punti[k].bianco + punti[k].nero) / totale[k].n)
      for (const c of colori) campioni[k][c].push(100 * punti[k][c] / totale[k][c].n)
    }
  }
  const sintesi = tabella(prove, k => {
    const { bianco, nero, ...serie } = totale[k]
    const limiti = intervallo(campioni[k].tutti)
    Object.assign(totale[k], limiti)
    for (const c of colori) Object.assign(totale[k][c], intervallo(campioni[k][c]))
    return { ...serie, ...limiti }
  })
  return { sintesi, famiglie: { totale, perFamiglia } }
}

const azioni = ['arresti','ordinarie','estensioni']
const fasce = ['0','1','2','3+']
const rapporto = (a,b) => b ? a / b : null
const tolleranze = { nodiPercento: 5, arrestiPP: 5, ordinariePP: 5, estensioniPP: 5 }

function contatore() {
  return { turni: 0, utili: 0, senzaPunto: 0, arresti: 0, ordinarie: 0, estensioni: 0,
    nodi: 0, partiteConcluse: 0, creditoResiduo: 0 }
}

function registra(x, q, utile) {
  x.turni++
  x.nodi += q.nodi
  if (utile) {
    x.utili++
    x[azioni[q.effettiva]]++
  } else x.senzaPunto++
}

function profilo(giochi, chi) {
  const totale = contatore(), bande = tabella(fasce, contatore)
  for (const g of giochi) {
    let credito = 0, ultima
    for (const q of g.replies) {
      if (q.engine !== chi) continue
      assert.equal(q.tipo, 'A')
      assert.equal(q.creditoPrima, credito)
      const { d, n, a } = q.traccia
      assert.equal(q.traccia.credito, credito)
      assert([0,1,2].includes(a) && q.effettiva === a)
      const utile = d !== 0
      if (utile) {
        assert(Number.isInteger(d) && d > 0 && d < 128)
        assert(Number.isInteger(n) && n >= minimo && n < quota && n <= q.nodi)
      } else assert(n === 0 && a === 1)
      if (chi !== 'A') {
        const { richiesta } = q.estrazione
        assert([0,1,2].includes(richiesta) && (richiesta !== 2 || credito >= quota))
        if (utile) assert.equal(a, richiesta)
      }
      assert(a !== 2 || credito >= quota)
      assert(Number.isSafeInteger(q.nodi) && q.nodi > 0 && (a === 0 ? q.nodi === n : q.nodi <= a * quota))
      ultima = bande[fasce[Math.min(3, Math.floor(credito / quota))]]
      registra(totale, q, utile)
      registra(ultima, q, utile)
      credito += quota - q.nodi
      assert.equal(q.creditoDopo, credito)
      assert(credito >= 0)
    }
    // Il saldo di fine partita si conta una volta sola. Per fascia lo si
    // attribuisce al credito disponibile prima dell'ultimo turno del giocatore.
    totale.partiteConcluse++
    totale.creditoResiduo += credito
    if (ultima) {
      ultima.partiteConcluse++
      ultima.creditoResiduo += credito
    }
  }
  assert.equal(totale.creditoResiduo, quota * totale.turni - totale.nodi)
  for (const x of [totale, ...Object.values(bande)]) {
    assert.equal(x.turni, x.utili + x.senzaPunto)
    assert.equal(x.utili, x.arresti + x.ordinarie + x.estensioni)
    x.frequenze = tabella(azioni, k => rapporto(100 * x[k], x.utili))
    x.nodiPerTurno = rapporto(x.nodi, x.turni)
    x.senzaPuntoPercento = rapporto(100 * x.senzaPunto, x.turni)
    x.creditoMedioResiduo = rapporto(x.creditoResiduo, x.partiteConcluse)
  }
  return { totale, bande }
}

// Scarto B meno A. Il confronto con la soglia è fra interi, prima
// di convertire in percentuale relativa (nodi) o punti percentuali (azioni).
function scarto(b, db, a, da, soglia, relativo = false) {
  if (!db || !da || (relativo && !a)) return { valore: null, entro: null }
  const delta = 100n * (BigInt(b) * BigInt(da) - BigInt(a) * BigInt(db))
  const base = BigInt(db) * BigInt(relativo ? a : da)
  const limite = BigInt(soglia) * base
  return { valore: Number(delta) / Number(base), entro: -limite <= delta && delta <= limite }
}

export function confrontoAzioni(A, B) {
  const misure = { nodiPercento: scarto(B.nodi, B.turni, A.nodi, A.turni, tolleranze.nodiPercento, true) }
  for (const k of azioni)
    misure[k + 'PP'] = scarto(B[k], B.utili, A[k], A.utili, tolleranze[k + 'PP'])
  const scarti = tabella(Object.keys(misure), k => misure[k].valore)
  const entroTolleranza = tabella(Object.keys(misure), k => misure[k].entro)
  const delta = k => A[k] == null || B[k] == null ? null : B[k] - A[k]
  const altriScarti = { senzaPuntoPP: delta('senzaPuntoPercento'), creditoMedioResiduo: delta('creditoMedioResiduo') }
  return { A, B, scarti, entroTolleranza, altriScarti }
}

function confronti(partite) {
  const repliche = tabella(medie['A-B'], k => {
    const giochi = partite.filter(g => coppia(g) === k)
    const a = profilo(giochi, 'A'), b = profilo(giochi, giochi[0].avversario)
    const totale = confrontoAzioni(a.totale, b.totale)
    const comparabile = Object.values(totale.entroTolleranza).every(v => v === true)
    return { ...totale, comparabile,
      fasce: tabella(fasce, f => confrontoAzioni(a.bande[f], b.bande[f])) }
  })
  return { tolleranze, comparabile: Object.values(repliche).every(r => r.comparabile), repliche }
}

function giudizio(sintesi, comparabile, anomalie) {
  const supera = tabella(prove, k => sintesi[k].percentuale > 50)
  const diretta = sintesi['A-B']
  const concordi = supera['A-B1'] && supera['A-B2']
  const segnaliSostenuti = !anomalie && comparabile && concordi && diretta.ic[0] > 50 && supera['A-C']
  const verdetto = anomalie ? 'Attribuzione sospesa per anomalie del torneo' :
    !comparabile ? 'Attribuzione sospesa per controllo non comparabile' :
    segnaliSostenuti ? 'Questa prova sostiene il valore dei segnali di A' :
      'Questa prova non dimostra un vantaggio dei segnali di A'
  const note = []
  if (!supera['A-C']) note.push('Il punteggio di A contro C non supera il 50%.')
  if (!concordi) note.push('Almeno una delle due repliche dirette dà ad A il 50% o meno.')
  if (!anomalie && supera['A-C'] && supera['B-C'] && (diretta.includePareggio || !concordi)) {
    const b = supera['B1-C'] && supera['B2-C'] ? 'entrambe le repliche di B' : 'B in media'
    note.push('A e ' + b + ' superano C nel campione. È possibile un beneficio della flessibilità.')
    if (diretta.includePareggio) note.push('Il contributo dei segnali resta incerto.')
  }
  if (diretta.includePareggio) note.push('L’intervallo primario include la parità e non dimostra equivalenza.')
  if (diretta.ic[1] < 50) note.push('L’intervallo primario è interamente a favore di B.')
  note.push('C-PVS resta il riferimento. Nessuna stima Elo o conclusione a tempo uguale.')
  return { supera, segnaliSostenuti, verdetto, interpretazione: note.join(' ') }
}

export function riepilogo(partite, simultaneita) {
  verifica(partite, simultaneita)
  const confronto = confronti(partite), { comparabile } = confronto
  const { sintesi, famiglie } = risultati(partite)
  const { anomalie } = simultaneita
  const esito = { primaria: 'A-B', partite: partite.length, completa: true, seme, repliche,
    prove: sintesi, comparabile, anomalie, ...giudizio(sintesi, comparabile, anomalie) }
  return { esito, famiglie, confronto }
}
