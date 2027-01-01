// I turni, il controllo dei PID e la ripresa dalla storia sono quelli di AUTO-01.
// Il solo C gioca da entrambi i lati, in processi distinti.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { hrtime } from 'node:process'
import { gunzipSync, gzipSync } from 'node:zlib'
import { rigioca } from '../pilota/partite.mjs'
import { hash, invariato, json, leggi, ora, recupera, salva } from '../pilota/archivio.mjs'
import { eseguibili, pesi } from '../sel/processi.mjs'
import { apri, esegui, identita, ricostruisci } from '../auto01/partite.mjs'
import { digest, distribuisci, limiti } from '../auto01/coda.mjs'
import { colori, ripercorri, simultaneita } from './coda.mjs'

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

export function prepara(calendario, impronta, modello) {
  assert.match(impronta, /^[a-f0-9]{64}$/)
  assert.equal(calendario.length, 192)
  if (modello) {
    const { exe, args } = modello
    assert(isAbsolute(exe) && isAbsolute(args[1]))
    assert.deepEqual(args, ['--weights', args[1]])
    assert.equal(hash(exe), eseguibili.C)
    assert.equal(hash(args[1]), pesi)
  }
  const radici = new Set(), famiglie = new Set()
  const piano = calendario.map((r, i) => {
    assert.equal(r.id, i + 1)
    assert.equal(r.bianco ?? 'C', 'C')
    assert.equal(r.nero ?? 'C', 'C')
    assert(typeof r.famiglia === 'string' && r.famiglia.length)
    assert(typeof r.fen === 'string' && r.fen.length && r.mosse.length)
    radici.add(r.fen.split(' ').slice(0, 4).join(' '))
    famiglie.add(r.famiglia)
    return { ...r, bianco: colori[0], nero: colori[1] }
  })
  assert.equal(radici.size, calendario.length)
  assert(famiglie.size >= 8)
  const entrambi = v => Object.fromEntries(colori.map(k => [k, v]))
  const contesto = { impronta, calendario: digest(calendario), limiti,
    eseguibili: entrambi(eseguibili.C), pesi: entrambi(pesi),
    saluto: '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00' }
  return { piano, contesto }
}

// La conversione non trasmette punteggi, risultati o informazioni sui motori.
const storie = dati => dati.map(g => ({ id: g.id, famiglia: g.famiglia,
  libro: g.mosse.length, mosse: [...g.mosse, ...g.replies.map(r => r.move)] }))

// Il testo PGN nasce dalla scacchiera appena arbitrata. Il ricalcolo offline
// rigioca l'intera storia UCI e rilegge il PGN con il validatore del pilota.
export function pgn(g, ref) {
  const intestazioni = { Event: 'PVS ' + go, Site: 'Locale', Date: '????.??.??', Round: String(g.id),
    White: g.bianco, Black: g.nero, Result: g.result, Termination: g.reason }
  for (const [k, v] of Object.entries(intestazioni)) ref.board.setHeader(k, v)
  return ref.board.pgn({ maxWidth: 80 })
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

async function campagna({ dir, piano, modello, contesto, fermo, mostra }, { x, partite, riprese }) {
  const base = hrtime.bigint()
  const timer = () => Number(hrtime.bigint() - base)
  const salvaStato = () => {
    salva(stato(dir), { contesto, eventi: x.eventi })
    mostra({ fase: 'partite', concluse: x.concluse(), totali: piano.length, attive: x.attive.size })
  }
  const risultati = await Promise.allSettled(Array.from({ length: 2 * limiti.flussi }, () => apri(modello, timer)))
  const aperti = risultati.filter(x => x.status === 'fulfilled').map(x => x.value)
  let errore
  try {
    for (const r of risultati) if (r.status === 'rejected') throw r.reason
    const flussi = Array.from({ length: limiti.flussi }, (_, i) =>
      Object.fromEntries(colori.map((v, j) => [v, aperti[i * 2 + j]])))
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
        if (aggiornato.result) aggiornato.pgn = pgn(aggiornato, ref)
        salva(partita(dir, id), aggiornato)
        partite.set(id, aggiornato)
      }, stop)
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
export function esportaPausa({ area, out }) {
  const dir = join(area, 'partite'), uscita = join(out, 'partite')
  if (!existsSync(stato(dir)) || existsSync(join(uscita, 'simultaneita.json'))) return null
  assert(!existsSync(diagnosi(dir)), 'Prima esaminare la diagnosi tecnica')
  const s = recupera(stato(dir))
  const id = []
  for (let i = 1; i <= 192; i++) {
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
    assert(Number.isInteger(g.id) && g.id >= 1 && g.id <= 192 && !visti.has(g.id))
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
  return storie(dati)
}

export function rileggi(parametri) {
  return leggiArchivio(parametri, true)
}

function leggiArchivio({ calendario, out, impronta, fermo = () => false }, integrale) {
  const dir = join(out, 'partite')
  const { piano, contesto } = prepara(calendario, impronta)
  assert.deepEqual(leggi(join(dir, 'simultaneita.json')).contesto, contesto)
  const eventi = righe(join(dir, 'eventi.jsonl.gz')), partite = new Map()
  for (let i = 0; i < piano.length; i += 32) {
    if (fermo()) return null
    const lotto = righe(archivio(dir, piano[i].id))
    assert.equal(lotto.length, 32)
    for (const [j, g] of lotto.entries()) {
      assert.equal(g.id, piano[i + j].id)
      partite.set(g.id, g)
    }
  }
  return verifica(dir, piano, contesto, eventi, partite, true, fermo, integrale)
}

export async function gioca({ calendario, modello, area, out, impronta, fermo = () => false, mostra = () => {} }) {
  const dir = join(area, 'partite'), uscita = join(out, 'partite')
  assert(modello)
  const { piano, contesto } = prepara(calendario, impronta, modello)
  mkdirSync(dir, { recursive: true })
  assert(!existsSync(diagnosi(dir)), 'Incidente tecnico da esaminare nel banco')
  if (fermo()) return null
  if (existsSync(join(uscita, 'simultaneita.json'))) return leggiArchivio({ calendario, out, impronta, fermo }, false)
  try {
    ripristina(dir, uscita, contesto)
    assert(!existsSync(join(uscita, 'uci')) || existsSync(stato(dir)),
      'Archivio di fase parziale senza stato associato')
    const dati = recupero(dir, piano, contesto, fermo)
    if (!dati || fermo()) return null
    if (dati.x.concluse() !== piano.length) {
      await campagna({ dir, piano, modello, contesto, fermo, mostra }, dati)
      assert.deepEqual(prepara(calendario, impronta, modello).contesto, contesto)
      if (dati.x.concluse() < piano.length) return null
    } else salva(stato(dir), { contesto, eventi: dati.x.eventi })
    if (fermo()) return null
    return verifica(uscita, piano, contesto, dati.x.eventi, dati.partite, false, fermo)
  } catch (e) {
    salva(diagnosi(dir), { utc: ora(), stack: e.stack, partita: e.partita,
      richiesta: e.richiesta, scambio: e.exchange })
    throw e
  }
}
