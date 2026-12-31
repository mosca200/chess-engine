// Calendario e fonti specifici di AUTO-07. Il banco AUTO-05 esegue il turno,
// ripristina gli ID, tiene la coda e convalida i registri e gli intervalli UCI.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { hrtime } from 'node:process'
import { gunzipSync } from 'node:zlib'
import { controllo } from '../pilota/partite.mjs'
import { root, hash, leggi, ora } from '../pilota/archivio.mjs'
import { apri, identita, ricostruisci } from '../auto01/partite.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { digest, distribuisci, limiti } from '../auto01/coda.mjs'
import { processiPerFlusso } from '../auto05/coda.mjs'
import { esegui, chiave, recupero, verifica, leggiPartite, esportaPausa, ripristina } from '../auto05/partite.mjs'
import { scrivi, pacchetto } from '../auto06/archivio.mjs'

const salva=(f,dati)=>scrivi(f,pacchetto(dati))
const go='go nodes 262144'
const partita=(dir,id)=>join(dir,'id',String(id).padStart(4,'0')+'.json.gz')
const stato=dir=>join(dir,'stato.json.gz')
const righe=path=>gunzipSync(readFileSync(path)).toString().trimEnd().split('\n').map(s=>JSON.parse(s))

export function programma(radici) {
  const partite=[]
  // Una radice per volta nel giro di 48. I flussi iniziano su storie distinte.
  for(const avversario of ['C','V']) for(const bianco of ['P',avversario]) {
    for(const [i,{famiglia,mosse,fen}] of radici.entries()) {
      const nero=bianco==='P'?avversario:'P'
      partite.push({id:partite.length+1,apertura:i+1,famiglia,mosse,fen,avversario,bianco,nero})
    }
  }
  return partite
}

const saluto = '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00'
const vincoli = leggi(join(root, 'runs/AUTO-06/piano.json')).eseguibili

// Il calendario è già congelato. Controllo anche che ciascuna radice
// abbia tutti e soli i confronti dovuti, una volta per orientamento.
function partecipanti(calendario) {
  const size = calendario.length
  const numero=48, gruppi=24
  assert.equal(size,192)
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
  const comune = radici.values().next().value.ordini
  assert.deepEqual(comune,new Set(['C P','P C','V P','P V']))
  for (const { ordini } of radici.values()) {
    assert.deepEqual(ordini, comune)
    for (const o of ordini) assert(ordini.has(o.split(' ').reverse().join(' ')))
  }
  return [...nomi].sort()
}

export function prepara(calendario, impronta, modelli, offline = false) {
  assert.match(impronta, /^[a-f0-9]{64}$/)
  const contesto = { impronta, calendario: digest(calendario), numero: calendario.length,
    limiti, saluto, base: vincoli.pesi, eseguibili: {}, pesi: {} }
  for (const v of partecipanti(calendario)) {
    const { exe, args } = modelli[v]
    assert(isAbsolute(exe) && isAbsolute(args[1]))
    assert.deepEqual(args, v === 'C' ? ['--weights', args[1]] : ['--weights', args[1], '--net', args[3]])
    assert.equal(hash(args[1]), vincoli.pesi)
    if (v !== 'C') assert(isAbsolute(args[3]))
    contesto.eseguibili[v] = v === 'C' ? vincoli.C : vincoli.politica
    if (!offline) assert.equal(hash(exe), contesto.eseguibili[v])
    contesto.pesi[v] = hash(args.at(-1))
  }
  return contesto
}

// La mappa dei turni in AUTO-05 è indicizzata da pesi e storia completa.
// C è l'unico motore ammesso a fornire risposte tra semi diversi.
export function fontiC(precedenti,contesto) {
  const note=new Map()
  for(const [id,g] of precedenti) {
    assert.equal(g.impronta,contesto.impronta)
    assert.equal(g.eseguibili.C,contesto.eseguibili.C)
    assert.equal(g.pesi.C,contesto.pesi.C)
    assert.deepEqual(g.options,contesto.limiti.options)
    assert.equal(g.go,go)
    for(const [i,q] of g.replies.entries()) {
      if(q.engine!=='C' || g.tempi[i][3]) continue
      assert.equal(q.timeoutMs,limiti.timeoutMs)
      assert.equal(controllo(q).move,q.move)
      const k=chiave(g,q)
      assert(!note.has(k))
      note.set(k,{id,risposta:{lines:q.lines,ns:q.ns}})
    }
  }
  return note
}

// ID interi nella fase, stringhe seme/id per le fonti esterne. La coda
// enumera solo le sue 192 partite ma può convalidare anche i rinvii esterni.
export function conFonti(giochi,precedenti,contesto) {
  const note=fontiC(precedenti,contesto)
  class Registro extends Map {
    get(id) { return typeof id==='string'?precedenti.get(id):super.get(id) }
  }
  for(const g of giochi) for(const [i,q] of g.replies.entries()) {
    const da=g.tempi[i][3], esterna=typeof da==='string'
    const fonte=note.get(chiave(g,q))
    assert.equal(esterna,Boolean(fonte))
    if(esterna) {
      assert.equal(q.engine,'C')
      assert.equal(da,fonte.id)
      assert.equal(q.go,go)
      assert.deepEqual({lines:q.lines,ns:q.ns},fonte.risposta)
    }
  }
  return new Registro(giochi.map(g=>[g.id,g]))
}

async function campagna({ dir, piano, modelli, contesto, fermo, progresso, precedenti }, { x, partite, riprese }) {
  const ricerche = fontiC(precedenti,contesto)
  for (const g of partite.values()) for (const [i,q] of g.replies.entries()) {
    if (!g.tempi[i][3]) ricerche.set(chiave(g,q), { id:g.id, risposta:{ lines:q.lines, ns:q.ns } })
  }
  const base = hrtime.bigint()
  const timer = () => Number(hrtime.bigint() - base)
  const salvaStato = () => {
    salva(stato(dir), { contesto, eventi: x.eventi })
    progresso({ fase: 'partite', concluse: x.concluse(), totali: piano.length, attive: x.attive.size })
  }
  const nomi = processiPerFlusso(piano)
  const richieste = Array.from({ length: limiti.flussi }, () => nomi.map(v => apri(modelli[v.split(':')[0]], timer))).flat()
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
      const g = partite.get(id) ?? { ...r, flusso: i, impronta: contesto.impronta,
        eseguibili: contesto.eseguibili, pesi: contesto.pesi, go, options: limiti.options, replies: [], tempi: [] }
      assert.equal(g.flusso, i)
      assert(!g.result)
      const ref = riprese.get(id) ?? ricostruisci(g, r, contesto)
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

export async function torneo({ out, area, offline = false, fermo = () => false, progresso = () => {},
  calendario, modelli, impronta, precedenti = new Map() }) {
  const contesto = prepara(calendario, impronta, modelli, offline)
  if (fermo()) return null
  const completato = join(out, 'simultaneita.json')
  if (offline || existsSync(completato)) {
    const riepilogo = leggi(completato)
    assert.deepEqual(riepilogo.contesto, contesto)
    assert.equal(riepilogo.partite, calendario.length)
    const eventi = righe(join(out, 'eventi.jsonl.gz'))
    const partite = conFonti(leggiPartite(out),precedenti,contesto)
    return verifica(out, calendario, contesto, eventi, partite, true, fermo, offline)
  }
  mkdirSync(area, { recursive: true })
  function sospendi() {
    esportaPausa({ area, out })
    return null
  }
  try {
    ripristina(area, out, contesto)
    assert(!existsSync(join(out, 'uci')) || existsSync(stato(area)),
      'Archivio di fase parziale senza stato associato')
    const dati = recupero(area, calendario, contesto, fermo)
    if (!dati || fermo()) return sospendi()
    if (dati.x.concluse() !== calendario.length) {
      await campagna({ dir: area, piano: calendario, modelli, contesto, fermo, progresso, precedenti }, dati)
      assert.deepEqual(prepara(calendario, impronta, modelli), contesto)
      if (dati.x.concluse() < calendario.length) return sospendi()
    } else salva(stato(area), { contesto, eventi: dati.x.eventi })
    if (fermo()) return sospendi()
    return verifica(out, calendario, contesto, dati.x.eventi, conFonti([...dati.partite.values()],precedenti,contesto), false, fermo) ?? sospendi()
  } catch (e) {
    salva(join(area,'diagnosi.gz'), { utc: ora(), stack: e.stack, partita: e.partita,
      richiesta: e.richiesta, scambio: e.exchange })
    throw e
  }
}
