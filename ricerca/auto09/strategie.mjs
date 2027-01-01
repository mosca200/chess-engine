import assert from 'node:assert/strict'
import { join } from 'node:path'
import { leggi, root, sha } from '../pilota/archivio.mjs'
import { canonico, decidi } from '../auto08/alberi.mjs'
import { leggiPartite } from '../auto08/partite.mjs'

const dominio = 'AUTO-09/M/v1', seme = 19011
const modi = ['A', 'C']
const fasce = ['2-20', '21-40', '41-60', '61+']

// Turno proprio di destinazione. Al primo non esiste una transizione.
function riga(tabella, turno, precedente) {
  assert(Number.isSafeInteger(turno) && turno > 0)
  assert(turno === 1 ? precedente === null : modi.includes(precedente))
  const fascia = turno === 1 ? '1' : fasce[Number(turno > 20) + Number(turno > 40) + Number(turno > 60)]
  const voce = tabella.righe.find(x => x.fascia === fascia && x.precedente === precedente)
  assert(voce)
  return voce
}

// Nessun risultato, avversario o segnale della posizione entra nella stima.
export function conta(sequenze) {
  const righe = [{fascia: '1', precedente: null, A: 0, C: 0},
    ...fasce.flatMap(fascia => modi.map(precedente => ({fascia, precedente, A: 0, C: 0})))]
  const tabella = {dominio, seme, partite: sequenze.length, turni: 0, A: 0, C: 0, cambi: 0, righe}
  for (const sequenza of sequenze) {
    assert(sequenza.length > 0)
    let precedente = null, turno = 0
    for (const tipo of sequenza) {
      assert(modi.includes(tipo))
      riga(tabella, ++turno, precedente)[tipo]++
      if (precedente && precedente !== tipo) tabella.cambi++
      tabella.turni++
      tabella[tipo]++
      precedente = tipo
    }
  }
  for (const x of righe) Object.freeze(x)
  Object.freeze(righe)
  return Object.freeze(tabella)
}

// Una coordinata, un solo intero. Il precedente sceglie la riga, mai il flusso.
// Il confronto fra prodotti interi evita di arrotondare le frequenze empiriche.
export function estrai(tabella, apertura, colore, turno, precedente) {
  assert(tabella.dominio === dominio && tabella.seme === seme)
  assert(Number.isInteger(apertura) && apertura >= 1 && apertura <= 144)
  assert(colore === 'bianco' || colore === 'nero')
  const {fascia, A, C} = riga(tabella, turno, precedente)
  const totale = A + C
  assert(Number.isSafeInteger(A) && Number.isSafeInteger(C) && A >= 0 && C >= 0)
  assert(Number.isSafeInteger(totale) && totale > 0)
  const chiave = JSON.stringify([dominio, seme, apertura, colore, turno])
  const u48 = Number.parseInt(sha(chiave).slice(0, 12), 16)
  const tipo = BigInt(u48) * BigInt(totale) < BigInt(A) * (1n << 48n) ? 'A' : 'C'
  return {tipo, apertura, colore, turno, precedente, fascia, u48, A, totale}
}

// I vincitori sono già fissati. Seguiamo la selezione registrata senza
// ricalcolare classifiche, proporre altri alberi o leggere i punti.
export function verificaR34(leggi08) {
  const finalista = leggi08('finalisti.json').R
  assert.deepEqual(finalista, {id: 'R34', albero: ['stasi', 3, 'A', 'C']})
  const genealogia = []
  let genitore = {id: 'A', albero: 'A'}
  for (const [generazione, percorso, seme, id, ordine] of [
    [1, 'ER', 18011, 'A', 0], [2, 'R', 18032, 'R24', 4], [3, 'R', 18033, 'R34', 4]
  ]) {
    const file = nome => leggi08('gen' + generazione + '/' + nome + '.json')
    const gruppo = file('popolazione')[percorso]
    const piano = file('strategie'), scelta = file('selezione')
    assert.deepEqual([gruppo.generazione, gruppo.percorso, gruppo.seme, gruppo.genitore],
      [generazione, percorso, seme, genitore.id])
    assert.equal(gruppo.strategie.length, 5)
    const base = gruppo.strategie[0], candidato = gruppo.strategie[ordine]
    assert.equal(base.tipo, 'genitore')
    assert.deepEqual({id: base.id, albero: base.albero}, genitore)
    assert.equal(candidato.tipo, ordine === 0 ? 'genitore' : 'nuova')
    assert.equal(candidato.id, id)
    assert.deepEqual(canonico(candidato.albero), candidato.albero)
    assert.deepEqual(piano.strategie[id], candidato.albero)
    assert.equal(piano.fonti[id], id)
    assert.equal(scelta.classifiche[percorso].vincitore, id)
    assert.deepEqual(scelta.vincitori.R, {id, albero: candidato.albero})
    genealogia.push({generazione, percorso, seme, genitore: genitore.id, ordine,
      tipo: candidato.tipo, ...scelta.vincitori.R})
    genitore = scelta.vincitori.R
  }
  assert.deepEqual(finalista, genitore)
  return {genealogia, albero: Object.freeze(finalista.albero)}
}

// Le risposte UCI partono dopo il libro. Controlliamo chi muove e la politica
// che ha prodotto la scelta, poi tratteniamo soltanto le lettere di R34.
export function sequenzeR34(partite, albero) {
  const politica = sha(JSON.stringify(albero))
  const viste = new Set(), sequenze = []
  for (const g of partite) {
    if (g.chi !== 'R34') continue
    assert.equal(g.fase, 'gen3')
    assert.deepEqual([g.bianco, g.nero].sort(), ['C', 'R34'])
    assert(Number.isInteger(g.apertura) && g.apertura >= 1 && g.apertura <= 24)
    const chiave = g.apertura + '/' + g.bianco
    assert(!viste.has(chiave))
    viste.add(chiave)
    const sequenza = []
    for (const [i, q] of g.replies.entries()) {
      assert.equal(q.engine, (g.mosse.length + i) % 2 ? g.nero : g.bianco)
      if (q.engine !== 'R34') continue
      assert.equal(q.politica, politica)
      assert.equal(q.tipo, decidi(albero, q.fen, q.creditoPrima))
      sequenza.push(q.tipo)
    }
    sequenze.push(sequenza)
  }
  assert.equal(viste.size, 48)
  return sequenze
}

export function prepara() {
  const dir = join(root, 'runs/AUTO-08')
  const {albero, genealogia} = verificaR34(nome => leggi(join(dir, nome)))
  const M = conta(sequenzeR34(leggiPartite(join(dir, 'gen3')), albero))
  assert.deepEqual([M.partite, M.turni, M.A, M.C, M.cambi], [48, 2749, 1992, 757, 478])
  assert.deepEqual([M.righe[0].A, M.righe[0].C], [45, 3])
  assert(M.righe.every(r => r.A + r.C > 0))
  return {strategie: {R34: albero, C: 'C', A: 'A', M}, genealogia}
}
