import assert from 'node:assert/strict'
import { channel } from 'node:diagnostics_channel'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { hrtime } from 'node:process'
import { position, startBoard } from '../banco/partite.mjs'
import { compare } from '../banco/risposta.mjs'
import { hash, invariato, json, ora, recupera, salva, sha } from '../pilota/archivio.mjs'
import { eseguibili, pesi } from '../sel/processi.mjs'
import { cerca, controlloPersonale, go, opzioni, rng } from '../auto01/comune.mjs'

const nomi = ['C', 'attivo', 'ignora']
const seme = 12002
const mappa = f => Object.fromEntries(nomi.map(v => [v, f(v)]))
const archivio = out => join(out, 'costo', 'registro.gz')
const caldo = { id: 0, storia: [], fen: startBoard().fen() }
const saluto = '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00'

// Tutte le permutazioni, senza versioni adiacenti uguali anche a cavallo di due terne.
export function ordine(indice) {
  const ciclo = ['012', '120', '201', '210', '102', '021']
  return [...ciclo[(indice - 1) % 6]].map(n => nomi[n])
}

// Fisher-Yates su copie, sempre da liste ordinate. Le quote differiscono di
// un solo elemento quando 120 non è divisibile per il numero di famiglie.
export function seleziona(righe) {
  const next = rng(seme)
  function mescola(lista) {
    const a = [...lista]
    for (let i = a.length - 1; i > 0; --i) {
      const j = next(i + 1)
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  assert(righe.length >= 120 && righe.length <= 1920)
  assert.equal(new Set(righe.map(r => r.id)).size, righe.length)
  const gruppi = Map.groupBy([...righe].sort((a, b) => a.id - b.id), r => r.famiglia)
  const famiglie = [...gruppi.keys()].sort()
  assert(famiglie.length >= 8 && famiglie.length <= 16)
  const code = new Map(famiglie.map(f => [f, mescola(gruppi.get(f))]))
  const scelte = []
  while (scelte.length < 120) {
    for (const f of mescola(famiglie)) {
      const r = code.get(f).pop()
      assert(r && Number.isSafeInteger(r.id) && r.id > 0, 'Famiglia insufficiente in misura isolata')
      const { id, famiglia, storia, fen } = r
      scelte.push({ id, famiglia, storia, fen, ordine: ordine(scelte.length + 1) })
      if (scelte.length === 120) break
    }
  }
  assert.equal(new Set(scelte.map(r => r.fen)).size, 120)
  return scelte
}

function convalida(r, prova, tipo, dopo, valuta, model) {
  assert.equal(r.id, prova.id)
  assert.equal(r.tipo, tipo)
  const { raw, daNs, aNs } = r
  assert(Number.isSafeInteger(daNs) && Number.isSafeInteger(aNs))
  assert(Number.isSafeInteger(raw.ns) && raw.ns > 0)
  assert(daNs >= dopo && aNs - daNs >= raw.ns, 'Misure sovrapposte o intervallo incoerente')
  assert.equal(raw.position, position(prova.storia))
  assert.equal(raw.timeoutMs, 120000)
  assert.equal(raw.go, 'go nodes 262144')
  const x = valuta(raw, prova, tipo, model)
  assert(x.nodes === go || (x.nodes > 0 && x.nodes < go && x.decisions === 128))
  return { id: r.id, tipo, ns: raw.ns, nodi: x.nodes, profondita: x.decisions, canoniche: x.canoniche,
    traccia: x.traccia }
}

function confronta(terna) {
  const c = terna.find(t => t.tipo === 'C'), i = terna.find(t => t.tipo === 'ignora')
  compare(c.canoniche, i.canoniche, c.id)
  const a = terna.find(t => t.tipo === 'attivo')
  for (const k of ['n', 'd', 'rami', 'proposte', 'consiglio'])
    assert.deepEqual(i.traccia[k], a.traccia[k], 'Consiglio diverso fra calcolo attivo e ignorato')
}

// Un prefisso può interrompersi anche a metà di una terna. L'ordine della
// terna resta quello del campione, indipendentemente da eventuali riprese.
export function rileggiCosto(sessioni, prove, valuta, model) {
  const turni = [], riscaldamento = []
  let fine = ''
  for (const s of sessioni) {
    assert(Number.isFinite(Date.parse(s.inizio)) && Number.isFinite(Date.parse(s.fine)))
    assert(fine <= s.inizio && s.inizio <= s.fine)
    fine = s.fine
    assert.deepEqual(Object.keys(s.processi), nomi)
    const pid = Object.values(s.processi).map(d => d.pid)
    assert(new Set(pid).size === 3 && pid.every(n => Number.isSafeInteger(n) && n > 0))
    assert.equal(s.processi.C.binario, eseguibili.C)
    assert.equal(s.processi.C.saluto, saluto)
    assert.equal(s.processi.attivo.binario, s.processi.ignora.binario)
    for (const v of nomi) {
      const p = s.processi[v]
      assert.equal(p.pesi, pesi)
      assert.match(p.binario, /^[a-f0-9]{64}$/)
      assert.match(p.saluto, /^[a-f0-9]{64}$/)
      const primo = sessioni[0].processi[v]
      assert.equal(p.binario, primo.binario)
      assert.equal(p.saluto, primo.saluto)
    }
    assert(s.risposte.length && turni.length < 360)
    let dopo = 0
    for (const [k, r] of s.risposte.entries()) {
      assert(turni.length < 360)
      const prova = k < 3 ? caldo : prove[Math.floor(turni.length / 3)]
      const tipo = k < 3 ? nomi[k] : prova.ordine[turni.length % 3]
      const t = convalida(r, prova, tipo, dopo, valuta, model)
      dopo = r.aNs
      const lista = k < 3 ? riscaldamento : turni
      lista.push(t)
      if (k === 2 || (k >= 3 && !(turni.length % 3))) confronta(lista.slice(-3))
    }
  }
  return { turni, riscaldamento }
}

export function sintesiCosto({ turni, riscaldamento }) {
  assert.equal(turni.length, 360)
  const ids = turni.filter(r => r.tipo === 'C').map(r => r.id)
  assert.equal(new Set(ids).size, 120)
  const costo = mappa(v => {
    const dati = turni.filter(r => r.tipo === v)
    assert.deepEqual(dati.map(r => r.id), ids)
    const tempi = dati.map(r => r.ns).sort((a, b) => a - b)
    const ns = tempi.reduce((a, b) => a + b, 0)
    assert(Number.isSafeInteger(ns) && ns > 0)
    const nodi = dati.reduce((s, r) => s + r.nodi, 0)
    return { ricerche: dati.length, ns, nodi, nps: Math.round(nodi * 1e9 / ns),
      tempiNsP10P50P90: [tempi[11], tempi[59], tempi[107]],
      anticipi: dati.filter(r => r.nodi < go).map(({ id, nodi }) => ({ id, nodi })) }
  })
  const ns = mappa(v => costo[v].ns)
  return { ids, ...costo, ns, rapporto: ns.attivo / ns.C, relativo: mappa(v => ns[v] / ns.C - 1),
    entroSoglia: 10n * BigInt(ns.attivo) <= 11n * BigInt(ns.C), anomalie: 0,
    verificheIgnora: ids.length, riscaldamentiEsclusi: riscaldamento.length }
}

// Il canale riceve il processo al momento dello spawn sincrono di apri.
// Gli argomenti sono verificati localmente e si archiviano solo impronte.
async function motore(apri, tipo, modello) {
  const canale = channel('child_process'), processi = []
  const osserva = e => processi.push(e.process)
  let attesa
  canale.subscribe(osserva)
  try { attesa = apri(tipo) } finally { canale.unsubscribe(osserva) }
  const uci = await attesa
  try {
    assert.equal(processi.length, 1)
    const [{ pid, spawnfile, spawnargs }] = processi
    assert.deepEqual(spawnargs.slice(0, 2), [spawnfile, '--weights'])
    assert.equal(spawnargs.length, tipo === 'C' ? 3 : 5)
    if (tipo !== 'C') {
      assert.equal(spawnargs[3], tipo === 'attivo' ? '--selector' : '--ignore')
      assert.equal(hash(spawnargs[4]), modello)
    }
    const meta = { pid, binario: hash(spawnfile), pesi: hash(spawnargs[2]), saluto: sha(uci.greeting.join('\n')) }
    assert.equal(meta.pesi, pesi)
    if (tipo === 'C') assert.equal(meta.binario, eseguibili.C)
    return { uci, meta }
  } catch (e) {
    await uci.close().catch(() => {})
    throw e
  }
}

async function prosegui(registro, prove, turni, ctx) {
  const { model, out, fermo, mostra, apri, valuta } = ctx
  const motori = {}
  let errore
  try {
    for (const v of nomi) motori[v] = await motore(apri, v, registro.modello)
    const s = { processi: mappa(v => motori[v].meta), inizio: ora(), risposte: [] }
    registro.sessioni.push(s)
    const zero = hrtime.bigint()
    const adesso = () => Number(hrtime.bigint() - zero)
    async function turno(prova, tipo, lista) {
      const daNs = adesso()
      const raw = await cerca(motori[tipo].uci, prova.storia, go)
      const r = { id: prova.id, tipo, daNs, aNs: adesso(), raw }
      s.risposte.push(r)
      s.fine = ora()
      lista.push(convalida(r, prova, tipo, s.risposte.at(-2)?.aNs ?? 0, valuta, model))
      if (!(lista.length % 3)) confronta(lista.slice(-3))
      salva(archivio(out), registro)
    }
    const riscaldamento = []
    for (const v of nomi) {
      if (fermo()) break
      await turno(caldo, v, riscaldamento)
    }
    while (riscaldamento.length === 3 && turni.length < 360 && !fermo()) {
      const prova = prove[Math.floor(turni.length / 3)]
      await turno(prova, prova.ordine[turni.length % 3], turni)
      if (!(turni.length % 3)) mostra({ fase: 'costo', concluse: turni.length, totali: 360, attive: 1 })
    }
  } catch (e) { errore = e } finally {
    const fine = await Promise.allSettled(Object.values(motori).map(m => m.uci.close()))
    for (const r of fine) if (r.status === 'rejected') errore ??= r.reason
  }
  if (errore) throw errore
}

// Le ricerche di costo sono utilizzabili direttamente per il confronto
// appaiato. Evita una seconda misura della decisione C o della scelta attiva.
export function risposteCosto(out) {
  const risposte = new Map()
  for (const s of recupera(archivio(out)).sessioni) {
    for (const { id, tipo, raw } of s.risposte) {
      if (!id) continue
      if (!risposte.has(id)) risposte.set(id, {})
      const r = risposte.get(id)
      assert(nomi.includes(tipo) && !r[tipo])
      r[tipo] = raw
    }
  }
  assert.equal(risposte.size, 120)
  for (const r of risposte.values()) assert.deepEqual(Object.keys(r).sort(), nomi)
  return risposte
}

export async function misura({ righe, model, area, out, fermo = () => false, mostra = () => {}, offline = false, impronta }) {
  const { apri, valuta } = await import('./ricerca.mjs')
  const prove = seleziona(righe)
  const campione = json({ seme, impronta, go, opzioni, prove })
  invariato(join(out, 'costo', 'campione.json'), campione, offline)
  const modello = hash(join(out, 'modello.txt'))
  const path = archivio(out)
  const registro = offline || existsSync(path) ? recupera(path) :
    { campione: sha(campione), modello, sessioni: [] }
  assert.equal(registro.campione, sha(campione))
  assert.equal(registro.modello, modello)
  const diagnosi = !offline && join(area, 'errore-costo.gz')
  if (!offline) assert(!existsSync(diagnosi), 'Anomalia di costo da esaminare')
  let dati = rileggiCosto(registro.sessioni, prove, valuta, model)
  if (!offline && dati.turni.length < 360) {
    if (fermo()) return null
    controlloPersonale()
    if (fermo()) return null
    try {
      await prosegui(registro, prove, dati.turni, { model, out, fermo, mostra, apri, valuta })
      if (dati.turni.length < 360 || fermo()) return null
      dati = rileggiCosto(recupera(path).sessioni, prove, valuta, model)
    } catch (e) {
      salva(diagnosi, { messaggio: e.message, scambio: e.exchange, differenza: e.difference, registro })
      throw e
    }
  }
  const costo = sintesiCosto(dati)
  invariato(join(out, 'costo.json'), json(costo), offline)
  return costo
}
