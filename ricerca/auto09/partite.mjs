// La coda di AUTO-05 preserva lo stesso flusso per ogni partita alla ripresa.
// Qui il contesto lega anche gli alberi, il modello e il calendario della fase.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { hrtime } from 'node:process'
import { gunzipSync } from 'node:zlib'
import { motore } from '../auto03/ricerca.mjs'
import { leggiModello } from '../auto03/modello.mjs'
import { nuovo, ricostruisci, esegui, indicizza } from './turni.mjs'
import { verifica, leggiPartite } from '../auto08/partite.mjs'
import { scrivi, pacchetto } from '../auto06/archivio.mjs'
import { root, hash, leggi, ora, recupera } from '../pilota/archivio.mjs'
import { apri, identita } from '../auto01/partite.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { digest, distribuisci, limiti } from '../auto01/coda.mjs'
import { processiPerFlusso, ripercorri } from '../auto08/coda.mjs'

export { limiti, leggiPartite }
const salva = (file,dati) => scrivi(file,pacchetto(dati))
const idFile = id => String(id).padStart(4, '0')
const partita = (dir, id) => join(dir, 'id', idFile(id) + '.json.gz')
const stato = dir => join(dir, 'stato.json.gz')
const diagnosi = dir => join(dir, 'diagnosi.gz')
const righe = path => gunzipSync(readFileSync(path)).toString().trimEnd().split('\n').map(s => JSON.parse(s))
const pausa = dir => join(dir, 'pausa')

const saluto = '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00'
const percorso = join(root, 'runs/AUTO-03/modello.txt')

// Il calendario è già congelato. Controllo anche che ciascuna radice
// abbia tutti e soli i confronti dovuti, una volta per orientamento.
function partecipanti(calendario) {
  const size = calendario.length
  const numero=144, gruppi=24
  assert.equal(size,1728)
  const radici = new Map(), nomi = new Set(), famiglie = new Map()
  for (const [i, r] of calendario.entries()) {
    assert.equal(r.id, i + 1)
    assert(r.mosse.length && r.famiglia.length)
    for (const v of [r.bianco, r.nero]) {
      assert.match(v, /^[A-Za-z0-9_-]+$/)
      nomi.add(v)
    }
    const chiave = keys(r.fen).orbit
    if (!radici.has(chiave)) {
      radici.set(chiave, { prima: r, ordini: new Set() })
      famiglie.set(r.famiglia, (famiglie.get(r.famiglia) ?? 0) + 1)
    }
    const { prima, ordini } = radici.get(chiave)
    assert.equal(r.famiglia, prima.famiglia)
    assert.equal(r.fen, prima.fen)
    assert.equal(r.apertura, prima.apertura)
    assert.deepEqual(r.mosse, prima.mosse)
    assert.notEqual(r.bianco, r.nero)
    const ordine = [r.bianco, r.nero].join(' ')
    assert(!ordini.has(ordine), 'Partita duplicata sulla stessa radice')
    ordini.add(ordine)
  }
  assert.equal(radici.size, numero)
  assert.equal(famiglie.size, gruppi)
  assert([...famiglie.values()].every(n => n === numero/gruppi))
  assert.deepEqual([...nomi].sort(),['A','C','M','R34'])
  const comune = radici.values().next().value.ordini
  assert.equal(comune.size,12)
  for (const { ordini } of radici.values()) {
    assert.deepEqual(ordini, comune)
    for (const o of ordini) assert(ordini.has(o.split(' ').reverse().join(' ')))
  }
  return [...nomi].sort()
}

export function prepara(calendario, impronta, strategie, offline) {
  const piano = join(root,'runs/AUTO-09/piano.json')
  assert.equal(hash(piano),impronta)
  const v = leggi(piano).eseguibili
  const contesto = { impronta, calendario: digest(calendario), numero: calendario.length,
    limiti, saluto, eseguibili: {C:v.C,A:v.politica}, pesi:v.pesi, modello:v.modello,
    strategie, interprete:v.interprete }
  assert.equal(hash(percorso),v.modello)
  for(const id of partecipanti(calendario)) assert(Object.hasOwn(strategie,id))
  for (const tipo of processiPerFlusso()) {
    const {exe,args} = motore(tipo)
    assert(isAbsolute(exe) && isAbsolute(args[1]))
    assert.deepEqual(args,['--weights',args[1],...tipo==='C'?[]:['--allocate',percorso]])
    assert.equal(hash(args[1]),v.pesi)
    if(!offline) assert.equal(hash(exe),contesto.eseguibili[tipo])
  }
  return contesto
}

// Se il processo si chiude fra sincronizzazione e rinomina, usa il record
// completo con checksum soltanto se prolunga la sequenza già consolidata.
function recuperaUltimo(path,campo) {
  const vecchio=existsSync(path)?recupera(path):null
  if(!existsSync(path+'.tmp')) return vecchio
  const nuovo=recupera(path+'.tmp')
  if(vecchio) assert.deepEqual(nuovo[campo].slice(0,vecchio[campo].length),vecchio[campo])
  salva(path,nuovo)
  return nuovo
}

export function recupero(dir, piano, contesto, regole, fermo) {
  const partite = new Map(), riprese = new Map()
  const salvato = recuperaUltimo(stato(dir),'eventi') ?? { contesto, eventi: [] }
  assert.deepEqual(salvato.contesto, contesto, 'Motori, pesi, piano o calendario diversi alla ripresa')
  for (const r of piano) {
    if (fermo()) return null
    const path = partita(dir, r.id)
    const g = recuperaUltimo(path,'replies')
    if (!g) continue
    assert.equal(g.id, r.id)
    const ref=ricostruisci(g,r,contesto,regole)
    if (!g.result) riprese.set(g.id, ref)
    partite.set(r.id, g)
  }
  // Il digest della chiusura lega ogni partita già terminata al registro.
  const x = ripercorri(piano, salvato.eventi, partite)
  for (const g of partite.values()) {
    if (g.result && !x.complete.has(g.id)) {
      // Interruzione dopo il salvataggio terminale ma prima della chiusura.
      x.registra(g, true, true)
    }
  }
  return { x, partite, riprese }
}

async function campagna({ dir, piano, regole, contesto, fermo, progresso }, { x, partite, riprese }) {
  const ricerche = indicizza(partite)
  const base = hrtime.bigint()
  const timer = () => Number(hrtime.bigint() - base)
  const salvaStato = () => {
    salva(stato(dir), { contesto, eventi: x.eventi })
    progresso({ fase: 'partite', concluse: x.concluse(), totali: piano.length, attive: x.attive.size })
  }
  const nomi = processiPerFlusso(piano)
  const richieste = Array.from({ length: limiti.flussi }, () => nomi.map(v => apri(motore(v), timer))).flat()
  const risultati = await Promise.allSettled(richieste)
  const aperti = risultati.filter(x => x.status === 'fulfilled').map(x => x.value)
  let errore
  try {
    for (const r of risultati) if (r.status === 'rejected') throw r.reason
    const flussi = Array.from({ length: limiti.flussi }, (_, i) =>
      Object.fromEntries(nomi.map((v, j) => [v, aperti[i * nomi.length + j]])))
    x.avvia(identita(flussi))
    salvaStato()
    await distribuisci(x, (i, id, stop) => {
      const r = piano[id - 1]
      const g = partite.get(id) ?? nuovo(r,i,contesto)
      assert.equal(g.flusso, i)
      assert(!g.result)
      const ref = riprese.get(id) ?? ricostruisci(g, r, contesto, regole)
      return esegui(g, ref, flussi[i - 1], x.sessione(), timer, aggiornato => {
        salva(partita(dir, id), aggiornato)
        partite.set(id, aggiornato)
      }, stop, ricerche)
    }, salvaStato, fermo)
  } catch (e) { errore = e } finally {
    const uscite = await Promise.allSettled(aperti.map(m => m.close()))
    for (const r of uscite) if (r.status === 'rejected') errore ??= r.reason
  }
  if (errore) throw errore
  if (x.concluse() < piano.length) {
    x.pausa()
    salvaStato()
  }
}

// Una partita per file anche nella copia di pausa. Nessuna stringa monolitica
// per l'intero torneo. I file locali più recenti prevalgono alla ripresa.
export function esportaPausa({ area: dir, out: uscita }) {
  if (!existsSync(stato(dir)) || existsSync(join(uscita, 'simultaneita.json'))) return null
  assert(!existsSync(diagnosi(dir)), 'Prima esaminare la diagnosi tecnica')
  const s = recupera(stato(dir)), salvati=[]
  for(let i=1;i<=s.contesto.numero;i++) {
    const f=partita(dir,i)
    if(!existsSync(f)) continue
    const g=recupera(f)
    assert.equal(g.id,i)
    scrivi(partita(pausa(uscita),i),readFileSync(f))
    salvati.push({id:i,digest:digest(g)})
  }
  salva(stato(pausa(uscita)),{stato:s,salvati})
  return salvati.length
}

export function ripristina(dir, uscita, contesto) {
  const indice=stato(pausa(uscita))
  if (existsSync(stato(dir)) || existsSync(stato(dir)+'.tmp') || !existsSync(indice)) return
  const p = recupera(indice)
  assert.deepEqual(p.stato.contesto, contesto)
  const visti = new Set()
  for (const {id,digest:firma} of p.salvati) {
    assert(Number.isInteger(id) && id >= 1 && id <= contesto.numero && !visti.has(id))
    visti.add(id)
    const g=recupera(partita(pausa(uscita),id))
    assert.equal(g.id,id)
    assert.equal(digest(g),firma)
    const f=partita(dir,id)
    if (existsSync(f)) assert.deepEqual(recupera(f), g)
    else salva(f, g)
  }
  salva(stato(dir), p.stato)
}

export async function torneo({ out, area, offline = false, fermo = () => false, progresso = () => {},
  calendario, strategie, impronta, decidi, controlla }) {
  const regole = {model:leggiModello(percorso), decidi, verifica:controlla}
  const contesto = prepara(calendario, impronta, strategie, offline)
  if (fermo()) return null
  const completato = join(out, 'simultaneita.json')
  if (offline || existsSync(completato)) {
    const riepilogo = leggi(completato)
    assert.deepEqual(riepilogo.contesto, contesto)
    assert.equal(riepilogo.partite, calendario.length)
    const eventi = righe(join(out, 'eventi.jsonl.gz'))
    const partite = new Map(leggiPartite(out).map(g => [g.id, g]))
    // Il banco originale ricostruisce coda, digest, fonti e PGN compressi.
    // La scelta stocastica è verificata dal rigioco specifico di AUTO-09.
    const archivio=verifica(out, calendario, contesto, eventi, partite, true, fermo, regole, false)
    if(offline) for(const [i,g] of archivio.entries()) ricostruisci(g,calendario[i],contesto,regole)
    return archivio
  }
  mkdirSync(area, { recursive: true })
  assert(!existsSync(diagnosi(area)), 'Incidente tecnico da esaminare nel banco')
  function sospendi() {
    esportaPausa({ area, out })
    return null
  }
  try {
    ripristina(area, out, contesto)
    assert(!existsSync(join(out, 'uci')) || existsSync(stato(area)),
      'Archivio di fase parziale senza stato associato')
    const dati = recupero(area, calendario, contesto, regole, fermo)
    if (!dati || fermo()) return sospendi()
    if (dati.x.concluse() !== calendario.length) {
      await campagna({ dir: area, piano: calendario, regole, contesto, fermo, progresso }, dati)
      assert.deepEqual(prepara(calendario, impronta, strategie, false), contesto)
      if (dati.x.concluse() < calendario.length) return sospendi()
    } else salva(stato(area), { contesto, eventi: dati.x.eventi })
    if (fermo()) return sospendi()
    return verifica(out, calendario, contesto, dati.x.eventi, dati.partite, false, fermo, regole) ?? sospendi()
  } catch (e) {
    salva(diagnosi(area), { utc: ora(), stack: e.stack, partita: e.partita,
      richiesta: e.richiesta, scambio: e.exchange })
    throw e
  }
}
