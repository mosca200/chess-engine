import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { hrtime } from 'node:process'
import { gunzipSync, gzipSync } from 'node:zlib'
import { hash, invariato, json, leggi, ora, recupera, salva } from '../pilota/archivio.mjs'
import { eseguibili, pesi } from '../sel/processi.mjs'
import { apri, identita } from '../auto01/partite.mjs'
import { digest, distribuisci, limiti } from '../auto01/coda.mjs'
import { esportaPausa, ripristina } from '../auto02/partite.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { nomi, ripercorri, simultaneita } from './coda.mjs'
import { go, esegui, ricostruisci } from './partite-turni.mjs'
import { valuta } from './ricerca.mjs'
import { leggiModello } from './modello.mjs'

export { limiti, esportaPausa }
const idFile = id => String(id).padStart(4, '0')
const partita = (dir, id) => join(dir, 'id', idFile(id) + '.json.gz')
const stato = dir => join(dir, 'stato.json.gz')
const diagnosi = dir => join(dir, 'diagnosi.gz')
const archivio = (dir, id) => join(dir, 'uci', idFile(id) + '.jsonl.gz')
const jsonl = arr => gzipSync(arr.map(r => JSON.stringify(r) + '\n').join(''))
const righe = path => gunzipSync(readFileSync(path)).toString().trimEnd().split('\n').map(s => JSON.parse(s))

export function prepara(calendario, impronta, out, modelli) {
  const piano = join(out, 'piano.json')
  assert.equal(hash(piano), impronta)
  const politica = leggi(piano).eseguibili.politica
  assert.match(politica, /^[a-f0-9]{64}$/)
  const modello = hash(join(out, 'modello.txt'))
  const contesto = { impronta, calendario: digest(calendario), limiti, modello,
    eseguibili: { A: politica, C: eseguibili.C, H: politica }, pesi: { A: pesi, C: pesi, H: pesi },
    saluto: '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00' }
  if (modelli) for (const tipo of nomi) {
    const { exe, args } = modelli[tipo]
    assert(isAbsolute(exe) && isAbsolute(args[1]))
    const extra = tipo === 'C' ? [] : tipo === 'H' ? ['--heuristic'] : ['--allocate', args[3]]
    assert.deepEqual(args, ['--weights', args[1], ...extra])
    assert.equal(hash(exe), contesto.eseguibili[tipo])
    assert.equal(hash(args[1]), pesi)
    if (tipo === 'A') {
      assert(isAbsolute(args[3]))
      assert.equal(hash(args[3]), modello)
    }
  }
  assert.equal(calendario.length, 192)
  const radici = new Set(), famiglie = new Set()
  for (const [i,r] of calendario.entries()) {
    const prima = calendario[i - i % 4]
    const avversario = i % 4 < 2 ? 'C' : 'H'
    assert.equal(r.id, i + 1)
    assert.equal(r.apertura, Math.floor(i / 4) + 1)
    assert.equal(r.coppia, Math.floor(i / 2) + 1)
    assert.equal(r.avversario, avversario)
    assert.deepEqual([r.bianco, r.nero], i % 2 ? [avversario,'A'] : ['A',avversario])
    assert(typeof r.famiglia === 'string' && r.famiglia.length)
    assert.equal(r.famiglia, prima.famiglia)
    assert.equal(r.fen, prima.fen)
    assert.deepEqual(r.mosse, prima.mosse)
    if (i % 4 === 0) radici.add(keys(r.fen).orbit)
    famiglie.add(r.famiglia)
  }
  assert.equal(radici.size, 48)
  assert(famiglie.size >= 12)
  return contesto
}

export function recupero(dir, piano, contesto, fermo, regole) {
  const partite = new Map(), riprese = new Map()
  const salvato = existsSync(stato(dir)) ? recupera(stato(dir)) : { contesto, eventi: [] }
  assert.deepEqual(salvato.contesto, contesto, 'Motori, pesi, piano o calendario diversi alla ripresa')
  for (const r of piano) {
    if (fermo()) return null
    const path = partita(dir, r.id)
    if (!existsSync(path)) continue
    const g = recupera(path)
    assert.equal(g.id, r.id)
    if (!g.result) riprese.set(g.id, ricostruisci(g, r, contesto, regole))
    partite.set(r.id, g)
  }
  // Il digest della chiusura lega ogni partita già terminata al registro.
  const x = ripercorri(piano, salvato.eventi, partite)
  for (const g of partite.values()) {
    if (g.result && !x.complete.has(g.id)) {
      // Interruzione dopo il salvataggio terminale ma prima della chiusura.
      ricostruisci(g, piano[g.id - 1], contesto, regole)
      x.registra(g, true, true)
    }
  }
  return { x, partite, riprese }
}

async function campagna({ dir, piano, modelli, regole, contesto, fermo, mostra }, { x, partite, riprese }) {
  const base = hrtime.bigint()
  const timer = () => Number(hrtime.bigint() - base)
  const salvaStato = () => {
    salva(stato(dir), { contesto, eventi: x.eventi })
    mostra({ fase: 'partite', concluse: x.concluse(), totali: piano.length, attive: x.attive.size })
  }
  const richieste = Array.from({ length: limiti.flussi }, () => nomi.map(v => apri(modelli[v], timer))).flat()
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
        eseguibili: contesto.eseguibili, pesi: contesto.pesi, modello: contesto.modello,
        go, options: limiti.options, replies: [], tempi: [] }
      assert.equal(g.flusso, i)
      assert(!g.result)
      const partitaAttiva = riprese.get(id) ?? ricostruisci(g, r, contesto, regole)
      return esegui(g, partitaAttiva, flussi[i - 1], x.sessione(), timer, aggiornato => {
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

// Le verifiche di scacchiera sono già eseguite mossa per mossa in partita.
// In campagna si ricontrollano i digest, le finestre UCI e l'integrità dei lotti.
export function verifica(dir, piano, contesto, eventi, partite, offline, regole, fermo = () => false, integrale = offline) {
  const dati = piano.map(r => partite.get(r.id))
  const riepilogo = simultaneita(piano, eventi, partite, contesto)
  assert.deepEqual(riepilogo.confronti, { C: 96, H: 96 })
  for (let i = 0; i < piano.length; i += 32) {
    if (fermo()) return null
    const lotto = dati.slice(i, i + 32)
    invariato(archivio(dir, lotto[0].id), jsonl(lotto), offline)
    if (integrale) for (const [j, g] of lotto.entries()) {
      if (fermo()) return null
      ricostruisci(g, piano[i + j], contesto, regole)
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

function regoleDiGioco(out, model) {
  assert.deepEqual(model, leggiModello(join(out, 'modello.txt')))
  return { model, valuta }
}

export function rileggi(parametri) {
  return leggiArchivio(parametri, true, regoleDiGioco(parametri.out, parametri.model))
}

function leggiArchivio({ calendario, out, impronta, fermo = () => false }, integrale, regole) {
  const dir = join(out, 'partite')
  const piano = calendario, contesto = prepara(calendario, impronta, out)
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
  return verifica(dir, piano, contesto, eventi, partite, true, regole, fermo, integrale)
}

export async function gioca({ calendario, modelli, model, area, out, impronta, fermo = () => false, mostra = () => {} }) {
  const dir = join(area, 'partite'), uscita = join(out, 'partite')
  assert(modelli && model)
  const regole = regoleDiGioco(out, model)
  const piano = calendario, contesto = prepara(calendario, impronta, out, modelli)
  mkdirSync(dir, { recursive: true })
  assert(!existsSync(diagnosi(dir)), 'Incidente tecnico da esaminare nel banco')
  if (fermo()) return null
  if (existsSync(join(uscita, 'simultaneita.json'))) return leggiArchivio({ calendario, out, impronta, fermo }, false, regole)
  try {
    ripristina(dir, uscita, contesto)
    assert(!existsSync(join(uscita, 'uci')) || existsSync(stato(dir)),
      'Archivio di fase parziale senza stato associato')
    const dati = recupero(dir, piano, contesto, fermo, regole)
    if (!dati || fermo()) return null
    if (dati.x.concluse() !== piano.length) {
      await campagna({ dir, piano, modelli, regole, contesto, fermo, mostra }, dati)
      assert.deepEqual(prepara(calendario, impronta, out, modelli), contesto)
      if (dati.x.concluse() < piano.length) return null
    } else salva(stato(dir), { contesto, eventi: dati.x.eventi })
    if (fermo()) return null
    return verifica(uscita, piano, contesto, dati.x.eventi, dati.partite, false, regole, fermo)
  } catch (e) {
    salva(diagnosi(dir), { utc: ora(), stack: e.stack, partita: e.partita,
      richiesta: e.richiesta, scambio: e.exchange })
    throw e
  }
}
