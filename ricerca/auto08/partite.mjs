// La coda di AUTO-05 preserva lo stesso flusso per ogni partita alla ripresa.
// Qui il contesto lega anche gli alberi, il modello e il calendario della fase.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { hrtime } from 'node:process'
import { gunzipSync, gzipSync } from 'node:zlib'
import { motore } from '../auto03/ricerca.mjs'
import { leggiModello } from '../auto03/modello.mjs'
import { nuovo, ricostruisci, esegui, indicizza } from './turni.mjs'
import { scrivi, pacchetto, sigilla } from '../auto06/archivio.mjs'
import { root, hash, json, leggi, ora, recupera } from '../pilota/archivio.mjs'
import { apri, identita } from '../auto01/partite.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { digest, distribuisci, limiti } from '../auto01/coda.mjs'
import { processiPerFlusso, ripercorri, simultaneita } from './coda.mjs'

export { limiti }
const salva = (file,dati) => scrivi(file,pacchetto(dati))
const idFile = id => String(id).padStart(4, '0')
const partita = (dir, id) => join(dir, 'id', idFile(id) + '.json.gz')
const stato = dir => join(dir, 'stato.json.gz')
const diagnosi = dir => join(dir, 'diagnosi.gz')
const archivio = (dir, id) => join(dir, 'uci', idFile(id) + '.jsonl.gz')
const jsonl = arr => gzipSync(arr.map(r => JSON.stringify(r) + '\n').join(''))
const righe = path => gunzipSync(readFileSync(path)).toString().trimEnd().split('\n').map(s => JSON.parse(s))
const pausa = dir => join(dir, 'pausa.gz')

const saluto = '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00'
const percorso = join(root, 'runs/AUTO-03/modello.txt')

// Il calendario è già congelato. Controllo anche che ciascuna radice
// abbia tutti e soli i confronti dovuti, una volta per orientamento.
function partecipanti(calendario) {
  const size = calendario.length
  const finale = calendario[0].fase === 'finale'
  const [numero, gruppi] = finale ? [48,24] : [24,8]
  assert(size % (numero*2) === 0 && size <= (finale ? 384 : 480))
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
  for (const { ordini } of radici.values()) {
    assert.deepEqual(ordini, comune)
    for (const o of ordini) assert(ordini.has(o.split(' ').reverse().join(' ')))
  }
  return [...nomi].sort()
}

export function prepara(calendario, impronta, strategie, offline) {
  const piano = join(root,'runs/AUTO-08/piano.json')
  assert.equal(hash(piano),impronta)
  const v = leggi(piano).eseguibili
  const contesto = { impronta, calendario: digest(calendario), numero: calendario.length,
    limiti, saluto, eseguibili: {C:v.C,A:v.politica}, pesi:v.pesi, modello:v.modello,
    strategie:strategie, interprete:v.interprete }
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

// Una copia autonoma di tutti gli ID già avviati con la cronologia.
// Non contiene percorsi assoluti o file di processo. Lo stato locale prevale
// su una copia esportata prima di una successiva ripresa.
export function esportaPausa({ area: dir, out: uscita }) {
  if (!existsSync(stato(dir)) || existsSync(join(uscita, 'simultaneita.json'))) return null
  assert(!existsSync(diagnosi(dir)), 'Prima esaminare la diagnosi tecnica')
  const s = recupera(stato(dir))
  const id = []
  for (let i = 1; i <= s.contesto.numero; i++) {
    if (existsSync(partita(dir, i))) id.push(recupera(partita(dir, i)))
  }
  salva(pausa(uscita), { stato: s, id })
  return { concluse: id.filter(g => g.result).length, turni: id.reduce((n, g) => n + g.replies.length, 0) }
}

export function ripristina(dir, uscita, contesto) {
  if (existsSync(stato(dir)) || !existsSync(pausa(uscita))) return
  const p = recupera(pausa(uscita))
  assert.deepEqual(p.stato.contesto, contesto)
  const visti = new Set()
  for (const g of p.id) {
    assert(Number.isInteger(g.id) && g.id >= 1 && g.id <= contesto.numero && !visti.has(g.id))
    visti.add(g.id)
    const f = partita(dir, g.id)
    if (existsSync(f)) assert.deepEqual(recupera(f), g)
    else salva(f, g)
  }
  salva(stato(dir), p.stato)
}

// Le verifiche di scacchiera sono già eseguite mossa per mossa in partita.
// In campagna si ricontrollano i digest, le finestre UCI e l'integrità dei lotti.
export function verifica(dir, piano, contesto, eventi, partite, offline, fermo, regole, integrale = offline) {
  const dati = piano.map(r => partite.get(r.id))
  indicizza(partite)
  const riepilogo = simultaneita(piano, eventi, partite, contesto)
  for (let i = 0; i < piano.length; i += 32) {
    if (fermo()) return null
    const lotto = dati.slice(i, i + 32)
    sigilla(archivio(dir, lotto[0].id), jsonl(lotto), offline)
    if (integrale) for (const [j, g] of lotto.entries()) {
      if (fermo()) return null
      ricostruisci(g, piano[i + j], contesto, regole)
    }
  }
  if (fermo()) return null
  assert.deepEqual(readdirSync(join(dir, 'uci')).filter(n => !n.endsWith('.tmp')).sort(),
    piano.filter((_, i) => !(i % 32)).map(r => idFile(r.id) + '.jsonl.gz'))
  sigilla(join(dir, 'eventi.jsonl.gz'), jsonl(eventi), offline)
  sigilla(join(dir, 'partite.pgn.gz'), gzipSync(dati.map(g => g.pgn).join('\n\n') + '\n'), offline)
  sigilla(join(dir, 'simultaneita.json'), json(riepilogo), offline)
  return dati
}

// Lettura rapida in ordine di calendario, senza rieseguire una sola mossa.
export function leggiPartite(out) {
  const { partite } = leggi(join(out, 'simultaneita.json'))
  const dati = []
  for (let i = 1; i <= partite; i += 32) {
    const lotto = righe(archivio(out, i))
    assert.equal(lotto.length, Math.min(32, partite - i + 1))
    for (const g of lotto) {
      assert.equal(g.id, dati.length + 1)
      dati.push(g)
    }
  }
  return dati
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
    return verifica(out, calendario, contesto, eventi, partite, true, fermo, regole, offline)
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
