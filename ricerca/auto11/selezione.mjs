import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const avversari = ['A', 'C']
const percorsi = ['E', 'R']
const fase = g => 'G' + g
const slot = (g, ramo) => ramo + (g - 1)
const nomi = (g, ramo) => [1,2,3,4].map(i => ramo + g + i)

// Uscente e genitore hanno funzioni distinte. L'uscente torna a zero
// punti come qualsiasi altra politica. Per R la fonte delle mutazioni è A.
export function gruppi(generazione, precedenti = null) {
  assert([1,2,3].includes(generazione))
  if (generazione === 1) {
    assert.equal(precedenti, null)
    const nuove = nomi(1, 'G')
    return [{ramo:'G', genitore:'A', uscente:null, nuove, candidati:[...nuove]}]
  }
  assert.deepEqual(Object.keys(precedenti).sort(), percorsi)
  const astratto = percorsi.every(k => precedenti[k] === slot(generazione,k))
  if (!astratto) {
    for (const k of percorsi) {
      const ammessi = nomi(1,'G')
      if (generazione === 3) ammessi.push(...nomi(2,k))
      assert(ammessi.includes(precedenti[k]), 'Vincitore incompatibile con il percorso')
    }
    if (generazione === 2 || percorsi.every(k => precedenti[k].startsWith('G')))
      assert.equal(precedenti.E, precedenti.R, 'G1 ha un solo vincitore comune')
  }
  return percorsi.map(ramo => {
    const uscente = precedenti[ramo], nuove = nomi(generazione,ramo)
    return {ramo, genitore:ramo === 'E' ? uscente : 'A', uscente, nuove, candidati:[uscente,...nuove]}
  })
}

// Solo modelli identici per impronta possono condividere incontri.
// Il primo nome in ordine di piano fornisce i registri per gli altri.
export function fonti(elenco, sha256) {
  const sorgenti = new Map(), mappa = {}
  for (const {candidati} of elenco) {
    const viste = new Set()
    for (const id of candidati) {
      const hash = sha256[id]
      assert.match(hash, /^[a-f0-9]{64}$/)
      assert(!viste.has(hash), 'Modello duplicato nello stesso gruppo')
      viste.add(hash)
      if (!sorgenti.has(hash)) sorgenti.set(hash,id)
      mappa[id] = sorgenti.get(hash)
    }
  }
  return mappa
}

function verificaGruppi(g, elenco) {
  const precedenti = g === 1 ? null : Object.fromEntries(elenco.map(x => [x.ramo,x.uscente]))
  assert.deepEqual(elenco, gruppi(g,precedenti))
}

export function programma(generazione, radici, elenco, sha256) {
  verificaGruppi(generazione,elenco)
  assert(radici.length >= 1 && radici.length <= 16)
  assert.equal(new Set(radici.map(r => r.fen)).size, radici.length)
  if (radici.length === 16) {
    const famiglie = Map.groupBy(radici,r => r.famiglia)
    assert.equal(famiglie.size, 8)
    for (const v of famiglie.values()) assert.equal(v.length, 2)
  }
  const sorgenti = new Set(Object.values(fonti(elenco,sha256)))
  const calendario = []
  for (const chi of sorgenti) for (const avversario of avversari) {
    for (const [bianco,nero] of [[chi,avversario],[avversario,chi]]) {
      for (const [i,{famiglia,mosse,fen}] of radici.entries()) {
        assert(famiglia && Array.isArray(mosse) && fen)
        calendario.push({id:calendario.length+1, fase:fase(generazione), generazione,
          apertura:i+1, famiglia, mosse:[...mosse], fen, chi, avversario, bianco, nero})
      }
    }
  }
  return calendario
}

export function spareggio(seme, generazione, id) {
  assert(Number.isSafeInteger(seme) && seme >= 0 && seme <= 0xffffffff)
  const chiave = JSON.stringify(['AUTO-11/spareggio/v1',seme,generazione,id])
  return createHash('sha256').update(chiave).digest('hex')
}

function punteggio(partite, chi) {
  let vinte = 0, patte = 0, perse = 0
  for (const g of partite) {
    assert.equal(g.chi, chi)
    assert(['1-0','0-1','1/2-1/2'].includes(g.result), 'Partita senza risultato valido')
    if (g.result === '1/2-1/2') patte++
    else if ((g.result === '1-0') === (g.bianco === chi)) vinte++
    else perse++
  }
  return {n:partite.length, vinte, patte, perse, punti:vinte+patte/2}
}

const confronta = (a,b) => a < b ? -1 : a > b ? 1 : 0
const ordine = (a,b) => b.punti-a.punti || confronta(a.spareggio,b.spareggio) || confronta(a.id,b.id)

// Può ricevere i registri in qualsiasi ordine. La posizione di ogni ID
// è fissata nel calendario e solo il risultato contribuisce ai punti.
export function seleziona(generazione, radici, elenco, sha256, partite, seme) {
  const attese = programma(generazione,radici,elenco,sha256)
  assert(!elenco.some(x => x.uscente === slot(generazione,x.ramo)), 'Calendario astratto')
  assert.equal(partite.length, attese.length, 'Generazione incompleta')
  const viste = new Set()
  for (const g of partite) {
    assert(Number.isInteger(g.id) && g.id >= 1 && g.id <= attese.length)
    assert(!viste.has(g.id), 'Partita duplicata')
    viste.add(g.id)
    for (const [k,v] of Object.entries(attese[g.id-1])) assert.deepEqual(g[k], v, k)
    if (g.modello) assert.equal(g.modello[g.chi], sha256[g.chi], 'Modello diverso nel registro')
  }
  const mappa = fonti(elenco,sha256), giochi = Map.groupBy(partite,g => g.chi)
  const classifiche = {}
  for (const {ramo,candidati} of elenco) {
    classifiche[ramo] = candidati.map(id => {
      const fonte = mappa[id], serie = giochi.get(fonte)
      const contro = Object.fromEntries(avversari.map(k =>
        [k,punteggio(serie.filter(g => g.avversario === k),fonte)]))
      const totale = punteggio(serie,fonte)
      assert.equal(totale.n, 4*radici.length)
      assert.equal(totale.punti, contro.A.punti+contro.C.punti)
      return {id, fonte, sha256:sha256[id], spareggio:spareggio(seme,generazione,id), ...totale, contro}
    }).sort(ordine)
  }
  const vincitori = Object.fromEntries(percorsi.map(k => [k,(classifiche.G ?? classifiche[k])[0].id]))
  const perPercorso = (classifiche.G ?? classifiche.E).length * 4 * radici.length
  const condivise = 2*perPercorso - partite.length
  return {generazione, vincitori, classifiche, partite:partite.length, condivise, fonti:mappa}
}
