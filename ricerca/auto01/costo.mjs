import assert from 'node:assert/strict'
import { channel } from 'node:diagnostics_channel'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { hrtime } from 'node:process'
import { open } from '../banco/sessione.mjs'
import { compare } from '../banco/risposta.mjs'
import { recupera, salva } from '../pilota/archivio.mjs'
import { estrai } from '../sel/costo.mjs'
import { eseguibili, pesi } from '../sel/processi.mjs'
import { area, campione, cerca, conserva, controlla, controlloPersonale, dati, gameFromStart, go,
  hash, leggi, modello, opzioni, ora, out, peso, rete, root, sha } from './comune.mjs'

const nomi = ['C', 'G1', 'G2', 'R']
const archivio = join(out, 'costo.json.gz'), stato = join(area, 'costo.gz')
const diagnosi = join(area, 'errore-costo.gz')
const storico = join(root, 'runs/P03-01-SEL/costo.json.gz')
const campioneSHA = 'ed81312436ad9f116d857486156d14e7deed57ca5e573dbed837339b07833365'
const storicoSHA = '01c955e99475b3ba2f9b5471f9143d387a36e1efad722e09865368da34c61c8c'
const saluto = '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00'
const mappa = f => Object.fromEntries(nomi.map(v => [v, f(v)]))

// Quadrato di Williams. Ogni versione occupa ciascun posto una volta su
// quattro. Ogni coppia ordinata compare una volta all'interno delle righe.
export function ordine(indice) {
  return [0, 1, 3, 2].map(n => nomi[(indice - 1 + n) % 4])
}
function prepara() {
  assert.equal(hash(campione), campioneSHA)
  assert.equal(hash(storico), storicoSHA)
  const storie = leggi(campione)
  assert.deepEqual(storie, estrai())
  assert.equal(storie.length, 100)
  assert.equal(new Set(storie.map(r => r.fen)).size, 100)
  const prima = dati(storico)
  assert.equal(prima.campione, campioneSHA)
  const storiche = prima.risposte.filter(r => r.versione === 'C')
  assert.equal(storiche.length, 202)
  return [{ indice: 0, mosse: [] }, ...storie].map(({ indice, fen, mosse }, i) => {
    assert.equal(indice, i)
    const game = gameFromStart(mosse)
    if (i) assert.equal(game.board.fen(), fen)
    assert(!game.end())
    const [a, b] = storiche.filter(r => r.indice === i)
    compare(a.lines, b.lines, i)
    return { game, riferimento: a.lines }
  })
}

function firma(offline) {
  const file = join(out, 'piano.json'), piano = leggi(file)
  assert.equal(piano.eseguibili.C, eseguibili.C)
  assert.equal(piano.pesi, pesi)
  assert.equal(hash(peso), pesi)
  const modelli = mappa(v => {
    const { exe, args } = modello(v)
    const binario = v === 'C' ? eseguibili.C : piano.eseguibili.rete
    assert.match(binario, /^[0-9a-f]{64}$/)
    if (!offline) assert.equal(hash(exe), binario)
    assert.deepEqual(args, v === 'C' ? ['--weights', peso] : ['--weights', peso, '--net', rete(v)])
    return { binario, pesi, rete: v === 'C' ? null : hash(rete(v)) }
  })
  return { piano: hash(file), campione: campioneSHA, riferimento: storicoSHA, modelli, saluto, opzioni, go }
}

function valida(r, indice, v, prova, dopo) {
  assert.equal(r.indice, indice)
  assert.equal(r.versione, v)
  assert(Number.isSafeInteger(r.daNs) && Number.isSafeInteger(r.aNs))
  assert(r.daNs >= dopo && r.aNs - r.daNs >= r.ns, 'Ricerche sovrapposte o intervallo incoerente')
  assert.deepEqual(r.comandi, [[...opzioni, 'isready'].join('\n'), r.position + '\nisready',
    'go nodes 262144', 'isready'])
  const x = controlla(r, prova.game, go)
  if (v === 'C') compare(prova.riferimento, r.lines, indice)
  return { indice, versione: v, ns: r.ns, nodi: x.nodes, profondita: x.decisions }
}

// Accetta solo un prefisso senza lacune. I tempi monotoni ricominciano
// a ogni riapertura, con nuovi PID e quattro riscaldamenti esclusi.
export function rileggiCosto(sessioni, prove) {
  const turni = [], riscaldamento = []
  let fine = ''
  for (const s of sessioni) {
    assert(Number.isFinite(Date.parse(s.inizio)) && Number.isFinite(Date.parse(s.fine)))
    assert(fine <= s.inizio && s.inizio <= s.fine)
    fine = s.fine
    assert.deepEqual(Object.keys(s.pid), nomi)
    assert(new Set(Object.values(s.pid)).size === 4 && Object.values(s.pid).every(n => Number.isSafeInteger(n) && n > 0))
    assert(s.risposte.length >= 4 && turni.length < 400)
    let dopo = 0
    for (const [k, r] of s.risposte.entries()) {
      const i = k < 4 ? 0 : 1 + Math.floor(turni.length / 4)
      assert(i <= 100)
      const v = k < 4 ? nomi[k] : ordine(i)[turni.length % 4]
      const t = valida(r, i, v, prove[i], dopo)
      dopo = r.aNs
      if (i) turni.push(t)
      else riscaldamento.push(t)
    }
  }
  return { turni, riscaldamento }
}

export function sintesiCosto({ turni, riscaldamento }) {
  assert.equal(turni.length, 400)
  const costo = mappa(v => {
    const dati = turni.filter(r => r.versione === v)
    assert.equal(dati.length, 100)
    const tempi = dati.map(r => r.ns).sort((a, b) => a - b)
    const ns = tempi.reduce((a, b) => a + b, 0)
    assert(Number.isSafeInteger(ns) && ns > 0)
    const nodi = dati.reduce((s, r) => s + r.nodi, 0)
    return { ricerche: dati.length, ns, nodi, nps: Math.round(nodi * 1e9 / ns),
      tempiNsP10P50P90: [tempi[9], tempi[49], tempi[89]], anticipi: dati.filter(r => r.nodi < go) }
  })
  const ns = mappa(v => costo[v].ns)
  return { ...costo, ns, relativo: mappa(v => ns[v] / ns.C - 1),
    entroSogliaG2: 10n * BigInt(ns.G2) <= 11n * BigInt(ns.C), riscaldamento }
}

async function motore(v) {
  const { exe, args } = modello(v)
  const canale = channel('child_process'), processi = [], comandi = []
  const osserva = e => processi.push(e.process)
  let attesa
  canale.subscribe(osserva)
  try {
    attesa = open(exe, { args, timeoutMs: 120000, onSend: r => comandi.push(r) })
  } finally { canale.unsubscribe(osserva) }
  const uci = await attesa
  try {
    assert.equal(processi.length, 1)
    const [figlio] = processi
    assert.equal(figlio.spawnfile, exe)
    assert.deepEqual(figlio.spawnargs, [exe, ...args])
    assert.equal(sha(uci.greeting.join('\n')), saluto)
    assert.deepEqual(comandi.splice(0), ['uci', 'ucinewgame\nisready'])
    return { ...uci, comandi, pid: figlio.pid }
  } catch (e) {
    await uci.close().catch(() => {})
    throw e
  }
}

async function prosegui(registro, prove, n, fermo) {
  controlloPersonale()
  const motori = {}
  let errore
  try {
    for (const v of nomi) motori[v] = await motore(v)
    const s = { pid: mappa(v => motori[v].pid), inizio: ora(), risposte: [] }
    registro.sessioni.push(s)
    const zero = hrtime.bigint()
    const adesso = () => Number(hrtime.bigint() - zero)
    async function turno(indice, versione) {
      const m = motori[versione], prova = prove[indice]
      const daNs = adesso()
      const raw = await cerca(m, prova.game.moves, go)
      const r = { indice, versione, daNs, aNs: adesso(), comandi: m.comandi.splice(0), ...raw }
      s.risposte.push(r)
      s.fine = ora()
      valida(r, indice, versione, prova, s.risposte.at(-2)?.aNs ?? 0)
    }
    for (const v of nomi) await turno(0, v)
    salva(stato, registro)
    while (n < 400 && !fermo()) {
      const indice = 1 + Math.floor(n / 4)
      await turno(indice, ordine(indice)[n % 4])
      salva(stato, registro)
      if (++n % 100 === 0) console.log('Costo isolato', n, '/ 400')
    }
  } catch (e) { errore = e } finally {
    const fine = await Promise.allSettled(Object.values(motori).map(m => m.close()))
    for (const r of fine) if (r.status === 'rejected') errore ??= r.reason
  }
  if (errore) {
    salva(diagnosi, { messaggio: errore.message, scambio: errore.exchange, registro })
    throw errore
  }
}

export async function misura(offline, fermo) {
  const prove = prepara(), meta = firma(offline)
  const completo = offline || existsSync(archivio)
  if (!completo) assert(!existsSync(diagnosi), 'Anomalia di costo conservata, riesame necessario')
  const registro = completo ? dati(archivio) : existsSync(stato) ? recupera(stato) : { meta, sessioni: [] }
  assert.deepEqual(registro.meta, meta)
  let sequenza = rileggiCosto(registro.sessioni, prove)
  if (!completo && sequenza.turni.length < 400) {
    if (fermo()) return null
    await prosegui(registro, prove, sequenza.turni.length, fermo)
    assert.deepEqual(firma(false), meta)
    sequenza = rileggiCosto(registro.sessioni, prove)
    if (sequenza.turni.length < 400) return null
  }
  const costo = sintesiCosto(sequenza)
  conserva('costo.json.gz', registro, offline)
  conserva('costo.json', costo, offline)
  return costo.ns
}
