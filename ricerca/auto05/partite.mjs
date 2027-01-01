// Partite a quota fissa. Il turno usa l'arbitro del pilota e la sessione
// UCI di AUTO-01. Le prenotazioni e le finestre effettive sono in coda.mjs.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { hrtime } from 'node:process'
import { gunzipSync, gzipSync } from 'node:zlib'
import { controllo, rigioca } from '../pilota/partite.mjs'
import { root, hash, invariato, json, leggi, ora, recupera, salva } from '../pilota/archivio.mjs'
import { apri, identita, ricostruisci } from '../auto01/partite.mjs'
import { pgn } from '../auto02/partite.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { digest, distribuisci, limiti } from '../auto01/coda.mjs'
import { processoNero, processiPerFlusso, ripercorri, simultaneita } from './coda.mjs'

export { limiti }
const go = 'go nodes 262144'
const idFile = id => String(id).padStart(4, '0')
const partita = (dir, id) => join(dir, 'id', idFile(id) + '.json.gz')
const stato = dir => join(dir, 'stato.json.gz')
const diagnosi = dir => join(dir, 'diagnosi.gz')
const archivio = (dir, id) => join(dir, 'uci', idFile(id) + '.jsonl.gz')
const jsonl = arr => gzipSync(arr.map(r => JSON.stringify(r) + '\n').join(''))
const righe = path => gunzipSync(readFileSync(path)).toString().trimEnd().split('\n').map(s => JSON.parse(s))
const pausa = dir => join(dir, 'pausa.gz')

const saluto = '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00'
const vincoli = leggi(join(root, 'runs/AUTO-04/piano.json')).eseguibili

// Il calendario è già congelato. Controllo anche che ciascuna radice
// abbia tutti e soli i confronti dovuti, una volta per orientamento.
function partecipanti(calendario) {
  const size = calendario.length
  const fase = calendario[0].fase
  const [numero, gruppi, minimo, massimo] = fase.startsWith('studio') ? [40,8,1,2]
    : fase.startsWith('controllo') ? [12,4,1,2] : fase.startsWith('sfida') ? [16,4,2,4] : [50,10,2,8]
  assert(size >= numero * minimo && size <= numero * massimo)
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
    assert.equal(r.bianco === r.nero, minimo === 1)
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

// Una TT si ricrea ad ogni go. Due richieste con gli stessi pesi e la stessa
// storia hanno la stessa risposta anche se cambia il nome dell'avversario.
export const chiave = (g, q) => g.pesi[q.engine] + q.position
export async function esegui(g, ref, motori, sessione, timer, persisti, fermo, ricerche = new Map()) {
  let richiesta
  try {
    await Promise.all([g.bianco, processoNero(g)].map(async v => {
      const m = motori[v]
      await m.ready(limiti.options)
      assert.deepEqual(m.sent.splice(0), [[...limiti.options, 'isready'].join('\n')])
    }))
    g.inizio ??= ora()
    while (!fermo()) {
      const q = ref.request(), m = motori[q.ply % 2 ? g.bianco : processoNero(g)]
      richiesta = q
      const k = chiave(g,q), nota = ricerche.get(k)
      if (!nota) ricerche.set(k, { id:g.id, risposta:m.search(q) })
      const raw = await ricerche.get(k).risposta
      const fine = timer()
      richiesta = { ...q, ...raw }
      if (!nota) assert.deepEqual(m.sent.splice(0), [q.position + '\nisready', go, 'isready'])
      const reply = richiesta
      controllo(reply)
      reply.move = ref.apply(raw)
      g.replies.push(reply)
      g.tempi.push(nota ? [sessione, fine, fine, nota.id] : [sessione, m.invio(), fine])
      const end = ref.end()
      if (end) {
        assert(end.result !== '*')
        if (ora() === g.inizio) await new Promise(resolve => setTimeout(resolve, 2))
        Object.assign(g, end, { fine: ora(), final: ref.board.fen() })
        g.pgn = pgn(g, ref)
      }
      persisti(g)
      if (end) return g
    }
    return null
  } catch (e) {
    e.partita = g
    e.richiesta = richiesta ?? ref.request()
    throw e
  }
}

export function recupero(dir, piano, contesto, fermo) {
  const partite = new Map(), riprese = new Map()
  const salvato = existsSync(stato(dir)) ? recupera(stato(dir)) : { contesto, eventi: [] }
  assert.deepEqual(salvato.contesto, contesto, 'Motori, pesi, piano o calendario diversi alla ripresa')
  for (const r of piano) {
    if (fermo()) return null
    const path = partita(dir, r.id)
    if (!existsSync(path)) continue
    const g = recupera(path)
    assert.equal(g.id, r.id)
    if (!g.result) riprese.set(g.id, ricostruisci(g, r, contesto))
    partite.set(r.id, g)
  }
  // Il digest della chiusura lega ogni partita già terminata al registro.
  const x = ripercorri(piano, salvato.eventi, partite)
  for (const g of partite.values()) {
    if (g.result && !x.complete.has(g.id)) {
      // Interruzione dopo il salvataggio terminale ma prima della chiusura.
      assert.equal(rigioca(g, piano[g.id - 1], contesto), g.pgn)
      x.registra(g, true, true)
    }
  }
  return { x, partite, riprese }
}

async function campagna({ dir, piano, modelli, contesto, fermo, progresso }, { x, partite, riprese }) {
  const ricerche = new Map()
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
export function verifica(dir, piano, contesto, eventi, partite, offline, fermo = () => false, integrale = offline) {
  const dati = piano.map(r => partite.get(r.id))
  const riepilogo = simultaneita(piano, eventi, partite, contesto)
  for (let i = 0; i < piano.length; i += 32) {
    if (fermo()) return null
    const lotto = dati.slice(i, i + 32)
    invariato(archivio(dir, lotto[0].id), jsonl(lotto), offline)
    if (integrale) for (const [j, g] of lotto.entries()) {
      if (fermo()) return null
      assert.equal(rigioca(g, piano[i + j], contesto), g.pgn)
    }
  }
  if (fermo()) return null
  assert.deepEqual(readdirSync(join(dir, 'uci')).filter(n => !n.endsWith('.tmp')).sort(),
    piano.filter((_, i) => !(i % 32)).map(r => idFile(r.id) + '.jsonl.gz'))
  invariato(join(dir, 'eventi.jsonl.gz'), jsonl(eventi), offline)
  invariato(join(dir, 'partite.pgn.gz'), gzipSync(dati.map(g => g.pgn).join('\n\n') + '\n'), offline)
  invariato(join(dir, 'simultaneita.json'), json(riepilogo), offline)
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
  calendario, modelli, impronta }) {
  const contesto = prepara(calendario, impronta, modelli, offline)
  if (fermo()) return null
  const completato = join(out, 'simultaneita.json')
  if (offline || existsSync(completato)) {
    const riepilogo = leggi(completato)
    assert.deepEqual(riepilogo.contesto, contesto)
    assert.equal(riepilogo.partite, calendario.length)
    const eventi = righe(join(out, 'eventi.jsonl.gz'))
    const partite = new Map(leggiPartite(out).map(g => [g.id, g]))
    if (offline) return verifica(out, calendario, contesto, eventi, partite, true, fermo)
    assert.deepEqual(simultaneita(calendario, eventi, partite, contesto), riepilogo)
    return [...partite.values()]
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
    const dati = recupero(area, calendario, contesto, fermo)
    if (!dati || fermo()) return sospendi()
    if (dati.x.concluse() !== calendario.length) {
      await campagna({ dir: area, piano: calendario, modelli, contesto, fermo, progresso }, dati)
      assert.deepEqual(prepara(calendario, impronta, modelli), contesto)
      if (dati.x.concluse() < calendario.length) return sospendi()
    } else salva(stato(area), { contesto, eventi: dati.x.eventi })
    if (fermo()) return sospendi()
    return verifica(out, calendario, contesto, dati.x.eventi, dati.partite, false, fermo) ?? sospendi()
  } catch (e) {
    salva(diagnosi(area), { utc: ora(), stack: e.stack, partita: e.partita,
      richiesta: e.richiesta, scambio: e.exchange })
    throw e
  }
}
