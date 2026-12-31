import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { rng, root, sha } from '../auto01/comune.mjs'
import { storieStudio } from './aperture.mjs'

const modi = ['A', 'C', 'S']
const crediti = [0, 131072, 262144, 524288]
export const soglie = Object.freeze({
  credito: [0, 131071, 262143, 524287],
  semimosse: [20, 32, 48, 64, 80, 96, 128],
  stasi: [0, 1, 3, 7],
  pedoni: [6, 8, 10, 12, 14],
  pezzi: [2, 4, 6, 8, 10, 12],
  donne: [0, 1],
  saldo: [-4, -2, -1, 0, 1, 3],
  centro: [3, 5, 7, 9, 11]
})
for (const tagli of Object.values(soglie)) Object.freeze(tagli)

export function comportamento() {
  return storieStudio().flatMap(({id, fen}) =>
    crediti.map(credito => ({id: id + '/' + credito, fen, credito})))
}

// La FEN è quella verificata dal banco. Il saldo è personale, prima dell'accredito.
function estrai(fen, credito) {
  assert(Number.isSafeInteger(credito) && credito >= 0)
  const [board, turno, , , mezze, mossa, ...extra] = fen.split(' ')
  assert(!extra.length && ['w', 'b'].includes(turno))
  const stasi = Number(mezze), numero = Number(mossa)
  assert(Number.isInteger(stasi) && stasi >= 0 && stasi <= 1e9)
  assert(Number.isInteger(numero) && numero > 0 && numero <= 1e9)
  const semimosse = 2 * (numero - 1) + Number(turno === 'b')
  let saldo = 0, pedoni = 0, pezzi = 0, donne = 0, centro = 0
  const valori = {p: 1, n: 3, b: 3, r: 5, q: 9, k: 0}
  const traverse = board.split('/')
  assert.equal(traverse.length, 8)
  for (const [r, traversa] of traverse.entries()) {
    let c = 0
    for (const p of traversa) {
      if (p >= '1' && p <= '8') c += Number(p)
      else {
        const tipo = p.toLowerCase()
        assert(Object.hasOwn(valori, tipo))
        saldo += valori[tipo] * (tipo === p ? -1 : 1)
        if (tipo === 'p') pedoni++
        else if (tipo !== 'k') pezzi++
        if (tipo === 'q') donne++
        if (c >= 2 && c < 6 && r >= 2 && r < 6) centro++
        c++
      }
    }
    assert.equal(c, 8)
  }
  if (turno === 'b') saldo = -saldo
  return {credito, semimosse, stasi, pedoni, pezzi, donne, saldo, centro}
}

// Ogni segnale può comparire una volta sola nell'intero albero. Due rami
// identici dopo la riduzione ricorsiva sono quindi necessariamente foglie.
export function canonico(albero) {
  const visti = new Set()
  function riduci(t) {
    if (modi.includes(t)) return t
    assert(Array.isArray(t) && t.length === 4)
    const [s, q, vero, falso] = t
    assert(typeof s === 'string' && Object.hasOwn(soglie, s) && soglie[s].includes(q))
    assert(!visti.has(s) && visti.size < 3)
    visti.add(s)
    const a = riduci(vero), b = riduci(falso)
    return a === b ? a : [s, q, a, b]
  }
  return riduci(albero)
}

function applica(t, valori) {
  while (Array.isArray(t)) t = valori[t[0]] <= t[1] ? t[2] : t[3]
  return t
}

export function decidi(albero, fen, credito) {
  return applica(canonico(albero), estrai(fen, credito))
}

function posizioni(t, via = '') {
  const lista = [{t, via}]
  if (Array.isArray(t)) lista.push(...posizioni(t[2], via + 'V'), ...posizioni(t[3], via + 'F'))
  return lista
}

const decisioni = lista => lista.filter(({t}) => Array.isArray(t))
const segnali = lista => decisioni(lista).map(({t}) => t[0])

// Ogni segnale cambia le risposte ai test solo al superamento delle soglie.
// Basta un rappresentante intero per intervallo, indipendentemente dall'ordine dei test.
export function equivalenti(a, b) {
  a = canonico(a)
  b = canonico(b)
  const tagli = new Map()
  for (const {t: [s, q]} of decisioni([...posizioni(a), ...posizioni(b)])) {
    if (!tagli.has(s)) tagli.set(s, new Set())
    tagli.get(s).add(q)
  }
  const assi = [...tagli].map(([s, qs]) => [s, [...qs, Math.max(...qs) + 1]])
  const x = {}
  function uguali(i) {
    if (i === assi.length) return applica(a, x) === applica(b, x)
    const [s, valori] = assi[i]
    for (const v of valori) {
      x[s] = v
      if (!uguali(i + 1)) return false
    }
    return true
  }
  return uguali(0)
}

function scegli(lista, next) {
  assert(lista.length)
  return lista[next(lista.length)]
}

function test(usati, next, precedente = null) {
  const s = scegli(Object.keys(soglie).filter(k => !usati.includes(k)), next)
  usati.push(s)
  const tagli = s === precedente?.[0] ? soglie[s].filter(q => q !== precedente[1]) : soglie[s]
  return [s, scegli(tagli, next)]
}

function genera(n, usati, next) {
  if (n === 0) return scegli(modi, next)
  const sinistra = next(n)
  return [...test(usati, next), genera(sinistra, usati, next), genera(n - 1 - sinistra, usati, next)]
}

function innesta(t, via, nuovo) {
  if (!via) return nuovo
  const copia = [...t], i = via[0] === 'V' ? 2 : 3
  copia[i] = innesta(t[i], via.slice(1), nuovo)
  return copia
}

function muta(genitore, next) {
  const lista = posizioni(genitore), nodi = decisioni(lista)
  // Se il genitore è una foglia, solo l'espansione può produrre un albero non costante.
  const tipo = nodi.length ? scegli(['decisione', 'foglia', 'sottoalbero'], next) : 'sottoalbero'
  let candidati
  if (tipo === 'decisione') candidati = nodi
  if (tipo === 'foglia') candidati = lista.filter(({t}) => !Array.isArray(t))
  if (tipo === 'sottoalbero') candidati = lista.filter(({t, via}) =>
    !nodi.length || (via && (Array.isArray(t) || nodi.length < 3)))
  const {t, via} = scegli(candidati, next)
  let nuovo
  if (tipo === 'decisione') {
    const usati = segnali(nodi.filter(x => x.via !== via))
    nuovo = [...test(usati, next, t), t[2], t[3]]
  } else if (tipo === 'foglia') {
    nuovo = scegli(modi.filter(m => m !== t), next)
  } else {
    const usati = segnali(nodi.filter(x => !x.via.startsWith(via)))
    const minimo = Array.isArray(t) ? 0 : 1
    nuovo = genera(minimo + next(4 - usati.length - minimo), usati, next)
  }
  return {tipo, via, nuovo, proposta: innesta(genitore, via, nuovo)}
}

function profilo(albero, dati) {
  const lista = posizioni(albero), dimensione = decisioni(lista).length
  const foglie = Object.fromEntries(lista.filter(({t}) => !Array.isArray(t)).map(x => [x.via, 0]))
  const frequenze = {A: 0, C: 0, S: 0}
  const scelte = dati.map(x => {
    let t = albero, via = ''
    while (Array.isArray(t)) {
      const vero = x[t[0]] <= t[1]
      via += vero ? 'V' : 'F'
      t = t[vero ? 2 : 3]
    }
    foglie[via]++
    frequenze[t]++
    return t
  }).join('')
  return {scelte, dimensione, foglie, frequenze, impronta: sha(scelte)}
}

function distanza(a, b) {
  assert.equal(a.length, b.length)
  let d = 0
  for (let i = 0; i < a.length; i++) d += Number(a[i] !== b[i])
  return d
}

export function popola(generazione, percorso, genitore, campione) {
  assert(generazione === 1 ? percorso === 'ER' : [2, 3].includes(generazione) && ['E', 'R'].includes(percorso))
  if (generazione === 1) assert(genitore.id === 'A' && genitore.albero === 'A')
  const seme = {ER: 18010, E: 18020, R: 18030}[percorso] + generazione
  const next = rng(seme), dati = campione.map(({fen, credito}) => estrai(fen, credito))
  const n = dati.length
  assert(n > 0)
  const base = canonico(genitore.albero)
  const {scelte, ...profiloBase} = profilo(base, dati)
  const strategie = [{id: genitore.id, albero: base, ...profiloBase, cambi: 0, distanze: {}, tipo: 'genitore'}]
  const tracce = [scelte]
  const scarti = {costante: 0, identica: 0, concentrazione: 0, rara: 0, vicina: 0}
  let tentativi = 0
  while (strategie.length < 5) {
    assert(++tentativi <= 10000, 'Impossibile completare la popolazione con i vincoli fissati')
    const {proposta, ...origine} = percorso === 'E'
      ? muta(base, next)
      : {tipo: 'nuova', proposta: genera(1 + next(3), [], next)}
    const albero = canonico(proposta)
    if (!Array.isArray(albero)) { scarti.costante++; continue }
    if (strategie.some(s => equivalenti(s.albero, albero))) { scarti.identica++; continue }
    const {scelte: nuove, ...profiloNuovo} = profilo(albero, dati)
    if (10 * Math.max(...Object.values(profiloNuovo.frequenze)) > n * 9) { scarti.concentrazione++; continue }
    if (50 * Math.min(...Object.values(profiloNuovo.foglie)) < n) { scarti.rara++; continue }
    const differenze = tracce.map(t => distanza(t, nuove))
    if (20 * Math.min(...differenze) < n) { scarti.vicina++; continue }
    const distanze = Object.fromEntries(strategie.map(({id}, i) => [id, differenze[i]]))
    const id = percorso + generazione + strategie.length
    assert(!strategie.some(s => s.id === id))
    strategie.push({id, albero, ...profiloNuovo, cambi: differenze[0], distanze, ...origine, tentativo: tentativi})
    tracce.push(nuove)
  }
  return {generazione, percorso, genitore: genitore.id, seme, n, tentativi, scarti, strategie}
}

// Un unico interprete persistente per il lotto. Consegna FIFO anche con più
// partite contemporanee. Qualunque errore invalida tutte le richieste in volo.
export async function apri() {
  const figlio = spawn(join(root, 'build/interprete.exe'), [], {windowsHide: true, stdio: ['pipe', 'pipe', 'ignore']})
  const coda = []
  let guasto, chiusura = false
  function fallisci(e) {
    if (guasto) return
    guasto = e
    for (const {ko} of coda.splice(0)) ko(e)
    figlio.kill()
  }
  figlio.on('error', fallisci)
  figlio.stdin.on('error', fallisci)
  figlio.stdout.on('error', fallisci)
  const righe = createInterface({input: figlio.stdout, crlfDelay: Infinity})
  righe.on('error', fallisci)
  righe.on('line', r => {
    if (!modi.includes(r) || !coda.length) fallisci(Error('Risposta interprete non valida'))
    else coda.shift().ok(r)
  })
  const uscita = new Promise(resolve => figlio.once('close', codice => {
    if (codice !== 0 || !chiusura || coda.length) fallisci(Error('Uscita imprevista interprete ' + codice))
    resolve()
  }))
  await once(figlio, 'spawn')
  return {
    async decidi(albero, fen, credito) {
      if (guasto) throw guasto
      assert(!chiusura, 'Interprete chiuso')
      assert(typeof fen === 'string' && Number.isSafeInteger(credito) && credito >= 0)
      const richiesta = JSON.stringify([canonico(albero), fen, credito]) + '\n'
      return new Promise((ok, ko) => {
        coda.push({ok, ko})
        figlio.stdin.write(richiesta)
      })
    },
    async close() {
      if (!chiusura) {
        chiusura = true
        figlio.stdin.end()
      }
      await uscita
      if (guasto) throw guasto
    }
  }
}
