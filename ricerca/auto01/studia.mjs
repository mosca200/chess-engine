import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { salva, recupera } from '../pilota/archivio.mjs'
import { chiave, ricostruisci } from './scelte.mjs'
import { apri, cerca, controlla, C, p, area, out, dati, conserva, rete, predittore,
  go, aggiorna, hash, sha } from './comune.mjs'

const limite = 7 * go
const fasi = ['giocata','rivale']

// Una sola attribuzione per lavoro completato. Gli ID in comune riusano
// fisicamente le stesse ricerche, anche dopo un'interruzione.
async function esegui(nome, lista, keys, offline, fermo) {
  const archivio = nome === 'G1' ? 'rianalisi' : 'decisioni-G2'
  const file = join(out, archivio + '.json.gz')
  if (offline || existsSync(file)) return dati(file)
  const piano = sha(JSON.stringify([hash(rete(nome)), lista, keys]))
  const lavori = lista.flatMap(r => keys.map(k => ({
    r, k, path: join(area, archivio, [r.id, r.ply, k].join('-') + '.gz')
  })))
  const todo = lavori.filter(j => !existsSync(j.path))
  let indice = 0, errore, n = lavori.length - todo.length
  async function worker() {
    let uci
    try {
      uci = await apri(nome)
      while (!errore && !fermo() && indice < todo.length) {
        const { r, k, path } = todo[indice++]
        const storia = k === 'radice' ? r.storia : [...r.storia, r[k]]
        const ref = ricostruisci(storia)
        const fine = ref.end() ?? null, nodes = k === 'radice' ? go : limite
        const risposta = fine ? null : await cerca(uci, storia, nodes)
        if (!fine) controlla(risposta, ref, nodes)
        salva(path, { piano, id:r.id, ply:r.ply, k, fine, risposta })
        n++
        if (!(n % 20) || n === lavori.length) {
          aggiorna('progresso.json', { fase:archivio, concluse:n, totali:lavori.length })
          console.log(archivio, n, '/', lavori.length)
        }
      }
    } catch (e) { errore ??= e }
    finally { if (uci) await uci.close().catch(e => { errore ??= e }) }
  }
  await Promise.all(Array.from({length:Math.min(12,todo.length)}, worker))
  if (errore) throw errore
  if (n !== lavori.length) return null
  const risultati = lavori.map(j => {
    const { piano: firma, ...r } = recupera(j.path)
    assert.equal(firma, piano)
    return r
  })
  conserva(archivio + '.json.gz', risultati)
  return risultati
}

function leggi(r, raw, k, n) {
  assert.deepEqual([raw.id, raw.ply, raw.k], [r.id, r.ply, k])
  const ref = ricostruisci(r.storia)
  assert.equal(ref.board.fen(), r.fen)
  if (k !== 'radice') ref.play(r[k])
  const fen = ref.board.fen(), segno = ref.board.turn() === 'w' ? 1 : -1
  const end = ref.end() ?? null
  assert.deepEqual(raw.fine, end)
  if (end) {
    assert.equal(raw.risposta, null)
    const valore = { '1-0':30000, '0-1':-30000, '1/2-1/2':0 }[end.result]
    return { fen, valore, prova:end.reason, nodi:0, depth:0, stabile:true }
  }
  const risposta = controlla(raw.risposta, ref, n)
  const { move, levels, nodes } = risposta
  const ultimo = levels.at(-1), valore = segno * ultimo.lower
  ref.play(move)
  const fine = ref.end()
  // Un matto eseguibile subito è una prova. Le altre stime di matto
  // della ricerca rimangono stime. Una patta su una sola linea non basta.
  const prova = fine?.reason === 'matto' ? 'matto in una' : null
  const stabile = levels.length >= 2 && Math.abs(ultimo.lower - levels.at(-2).lower) <= 45
  return { fen, mossa:move, valore, prova, nodi:nodes, depth:ultimo.depth, stabile, seguito:ref.board.fen() }
}

export function confronto(a, b, segno) {
  const vantaggio = segno * (b.valore - a.valore)
  const classe = a.prova && b.prova ? 'provato' :
    (a.stabile && b.stabile && Math.abs(vantaggio) >= 40 ? 'stima' : 'incerto')
  return { vantaggio, classe }
}

export async function studia(selezione, offline, fermo) {
  const { scelte, radici } = selezione
  const raw = await esegui('G1', radici, fasi, offline, fermo)
  if (!raw) return null
  assert.equal(raw.length, 2 * radici.length)
  const delta = predittore(readFileSync(rete('G1')))
  const tutte = new Map(), posizioni = new Set()
  for (const [i,r] of radici.entries()) {
    const [giocata, rivale] = fasi.map((k,j) => leggi(r, raw[2*i+j], k, limite))
    for (const fen of [r.fen, giocata.fen, rivale.fen, giocata.seguito, rivale.seguito])
      if (fen) posizioni.add(fen)
    const nodi = giocata.nodi + rivale.nodi
    assert(nodi + go <= 4194304)
    tutte.set(chiave(r), { id:r.id, ply:r.ply, giocata, rivale, nodi,
      ...confronto(giocata, rivale, r.segno) })
  }
  conserva('confronti.json', [...tutte.values()], offline)
  const figli = {}
  for (const nome of ['G2', 'R']) {
    figli[nome] = scelte[nome].flatMap(r => {
      const pair = tutte.get(chiave(r))
      return fasi.map(k => {
        const { fen, valore, prova } = pair[k]
        const base = C(fen), G1 = base + delta(fen)
        const peso = prova ? 1 : pair.classe === 'incerto' ? .35 : .80
        const target = peso * p(valore) + (1 - peso) * p(G1)
        return { id:r.id, ply:r.ply, k, fen, C:base, G1, valore, peso, target }
      })
    })
    assert.equal(figli[nome].length, 512)
    conserva(nome + '-figli.json.gz', figli[nome], offline)
  }
  return { tutte, posizioni, figli }
}

// Osservazione separata dopo il congelamento dei tre modelli, senza feedback.
export async function dopo(selezione, studio, offline, fermo) {
  const ids = new Set(selezione.scelte.G2.map(chiave))
  const radici = selezione.radici.filter(r => ids.has(chiave(r)))
  const raw = await esegui('G2', radici, ['radice'], offline, fermo)
  if (!raw) return null
  assert.equal(raw.length, 256)
  const esiti = radici.map((r,i) => {
    const b = leggi(r, raw[i], 'radice', go)
    const pair = studio.tutte.get(chiave(r))
    const nodi = pair.nodi + b.nodi
    assert(nodi <= 4194304 && b.mossa)
    studio.posizioni.add(b.seguito)
    return { id:r.id, ply:r.ply, G1:r.giocata, rivale:r.rivale, G2:b.mossa,
      esito:b.mossa === r.giocata ? 'conferma' : b.mossa === r.rivale ? 'rivale' : 'altra',
      vantaggio:pair.vantaggio, classe:pair.classe, nodi, stimaG2:b.valore * r.segno }
  })
  conserva('cambi.json', esiti, offline)
  return esiti
}