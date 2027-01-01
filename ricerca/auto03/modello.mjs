import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { bytes } from '../auto01/comune.mjs'
import { invariato, json, leggi, sha } from '../pilota/archivio.mjs'

const D = 20, H = 16, K = 6, Q = 8192, S = Q * Q, T = 262144
const prezzi = [1, 2, 4, 8, 16, 32, 64]
const intero = (x, max) => Number.isSafeInteger(x) && Math.abs(x) <= max
const vettore = (x, n, max) => Array.isArray(x) && x.length === n && x.every(i => intero(i, max))
const clip = (x, min, max) => Math.min(max, Math.max(min, x))

function verifica({ righe, finale, prezzo }) {
  assert(prezzi.includes(prezzo))
  assert(vettore(finale, K, S))
  assert.equal(righe.length, H)
  for (const r of righe) {
    assert.equal(r.length, 1 + D + K)
    assert(intero(r[0], Q * (1 + D * 128)))
    assert(vettore(r.slice(1), D + K, Q))
  }
}

function testo(m) {
  verifica(m)
  return ['ANDREA03 ' + D + ' ' + H + ' ' + K + ' ' + m.prezzo,
    ...m.righe.map(r => r.join(' ')), m.finale.join(' ')].join('\n') + '\n'
}

export function leggiModello(path) {
  const raw = readFileSync(path, 'utf8')
  const rows = raw.trimEnd().split('\n')
  const prezzo = Number(rows[0].split(' ')[4])
  const m = { prezzo, righe: rows.slice(1, -1).map(r => r.split(' ').map(Number)),
    finale: rows.at(-1).split(' ').map(Number) }
  assert.equal(raw, testo(m))
  return m
}

export function predici(m, x) {
  assert(vettore(x, D, 128))
  const s = [...m.finale]
  for (const r of m.righe) {
    let h = r[0]
    for (let k = 0; k < D; ++k) h += x[k] * r[1 + k]
    if (h > 0) for (let j = 0; j < K; ++j) s[j] += h * r[1 + D + j]
  }
  assert(vettore(s, K, 2 ** 43 - 1))
  return s
}

// 0 ferma alla prima soglia utile, 1 mantiene il tetto, 2 lo raddoppia.
// Il credito è il saldo prima di aggiungere la quota del turno attuale.
function politica(s, prezzo, credito) {
  assert(Number.isSafeInteger(credito) && credito >= 0)
  if (s === null) return 1
  const p = Math.max(1, prezzo >> Math.min(3, Math.floor(credito / T)))
  let migliore = 0, massimo = 0
  for (let j = 0; j < (credito >= T ? 2 : 1); ++j) {
    const u = 1024 * clip(s[j], -S, S) + 8 * clip(s[j+2], 0, S) - p * clip(s[j+4], 0, 2*S)
    if (u > massimo) {
      migliore = j + 1
      massimo = u
    }
  }
  return migliore
}

export function scegli(m, x, credito) {
  return politica(x === null ? null : predici(m, x), m.prezzo, credito)
}

// Una riga per decisione, inclusi i casi in cui il calcolo ulteriore
// peggiora la mossa o non produce effetto. L'arresto è lo zero dei benefici.
function prepara(righe) {
  assert(righe.length > 0 && righe.length <= 7680)
  const dati = [], id = new Set(), partite = new Map(), viste = new Set()
  for (const r of righe) {
    const { partita, ply, validazione, x, benefici, completa, costi } = r
    assert(Number.isSafeInteger(r.id) && !id.has(r.id))
    id.add(r.id)
    assert(Number.isSafeInteger(partita) && Number.isSafeInteger(ply) && ply > 0)
    const chiave = partita + '/' + ply
    assert(!viste.has(chiave))
    viste.add(chiave)
    assert.equal(typeof validazione, 'boolean')
    const g = partite.get(partita) ?? { validazione, turni: 0 }
    assert(g.validazione === validazione && ++g.turni <= 16)
    partite.set(partita, g)
    assert(vettore(benefici, 3, 1) && benefici[0] === 0)
    assert(vettore(completa, 3, 1) && completa[0] === 0 && completa[1] >= 0 && completa[2] >= completa[1])
    assert(vettore(costi, 3, T*2) && costi[0] > 0 && costi[0] <= costi[1] &&
      costi[1] <= T && costi[1] <= costi[2])
    if (x === null) {
      assert(costi.every(c => c === costi[1]) && benefici.every(y => !y) && completa.every(v => !v))
      continue
    }
    assert(vettore(x, D, 128))
    assert(costi[0] >= 65536 && costi[0] < T)
    for (let a = 1; a <= 2; ++a) assert(completa[a] || benefici[a] === 0)
    const y = [benefici[1], benefici[2], completa[1], completa[2],
      (costi[1] - costi[0]) / T, (costi[2] - costi[0]) / T]
    dati.push([x, validazione ? null : y])
  }
  assert(dati.some(t => t[1]) && dati.some(t => !t[1]))
  return JSON.stringify(dati)
}

// L'ordinamento interessa solo il simulatore. Una scelta riceve il
// prefisso corrente e il credito del suo colore, poi ne viene calcolato l'esito.
function simulazione(serie, prezzo, eventi) {
  const saldi = new Map(), azioni = [0, 0, 0]
  let senzaPunto = 0, migliori = 0, peggiori = 0, livelli = 0, spesi = 0
  for (const { r, s } of serie) {
    const k = r.partita + '/' + (r.ply % 2)
    const g = saldi.get(k) ?? { credito: 0, spesi: 0, turni: 0 }
    const prima = g.credito
    const a = politica(s, prezzo, prima)
    assert(a !== 2 || prima >= T)
    const nodi = r.costi[a]
    assert(nodi <= (a === 2 ? 2*T : T))
    g.credito += T - nodi
    g.spesi += nodi
    ++g.turni
    assert(g.credito >= 0 && g.credito === T * g.turni - g.spesi)
    saldi.set(k, g)
    azioni[a]++
    senzaPunto += Number(s === null)
    migliori += Number(r.benefici[a] > 0)
    peggiori += Number(r.benefici[a] < 0)
    livelli += r.completa[a]
    spesi += nodi
    if (eventi) eventi.push({ id: r.id, partita: r.partita, ply: r.ply, creditoPrima: prima,
      azione: a, nodi, creditoDopo: g.credito, beneficio: r.benefici[a], completa: r.completa[a] })
  }
  const n = serie.length, saldo = migliori - peggiori
  const credito = [...saldi.values()].reduce((s, g) => s + g.credito, 0)
  assert.equal(spesi + credito, T*n)
  return { prezzo, n, senzaPunto, azioni, migliori, peggiori, zeri: n - migliori - peggiori,
    saldo, saldo100: 100 * saldo / n, livelli, spesi, credito }
}

export function valida(righe, m, eventi) {
  const serie = righe.filter(r => r.validazione)
    .sort((a, b) => a.partita - b.partita || a.ply - b.ply)
    .map(r => ({ r, s: r.x === null ? null : predici(m, r.x) }))
  assert(serie.length)
  const griglia = prezzi.map(p => simulazione(serie, p))
  const scelta = [...griglia].sort((a, b) => b.saldo - a.saldo || b.livelli - a.livelli ||
    a.spesi - b.spesi || a.prezzo - b.prezzo)[0]
  if (eventi) assert.deepEqual(simulazione(serie, scelta.prezzo, eventi), scelta)
  return { griglia, prezzo: scelta.prezzo, validazione: scelta }
}

export function addestra({ righe, python, out, area, offline = false }) {
  const input = prepara(righe)
  const file = join(out, 'modello.txt'), log = join(out, 'training.json')
  let dati, rete
  if (offline || existsSync(log)) {
    dati = leggi(log).gpu
    rete = leggiModello(file)
  } else {
    const dir = join(area, 'modello')
    invariato(join(dir, 'input.json'), input)
    if (!existsSync(join(dir, 'cuda.json'))) {
      execFileSync(python, ['-I', join(import.meta.dirname, 'modello.py'), dir],
        { windowsHide: true, timeout: 120000 })
    }
    const cuda = leggi(join(dir, 'cuda.json'))
    dati = cuda.dati
    rete = cuda.rete
  }
  assert.equal(dati.ingresso, sha(input))
  assert.equal(dati.seed, 13021)
  assert.equal(dati.passi, 240)
  assert.equal(dati.lr, .01)
  assert.equal(dati.lambdaL2, .00005)
  assert.deepEqual(dati.pesi, [1, 1, .125, .125, .125, .125])
  assert.equal(dati.limiteNs, 120000000000)
  const punti = righe.filter(r => r.x !== null)
  assert.equal(dati.n, punti.filter(r => !r.validazione).length)
  assert.equal(dati.ambiente.device, 'cuda:0')
  assert.match(dati.ambiente.gpu, /RTX 3090/)
  assert(dati.ns > 0 && dati.ns <= dati.limiteNs && dati.picco > 0)
  assert(dati.ambiente.deterministico && !dati.ambiente.tf32)
  assert.deepEqual(dati.aggiornamenti.map(r => r.passo), [40, 80, 120, 160, 200, 240])
  assert(dati.inizio !== dati.aggiornamenti.at(-1).sha256)
  verifica({ ...rete, prezzo: 1 })
  const coeff = JSON.stringify({ righe: rete.righe, finale: rete.finale })
  assert.equal(sha(coeff), dati.aggiornamenti.at(-1).sha256)
  const b = Buffer.alloc(8 * K * punti.length)
  punti.forEach((r, i) => predici(rete, r.x).forEach((s, j) => b.writeBigInt64LE(BigInt(s), 8*(i*K+j))))
  assert.deepEqual(dati.parita, { n: punti.length, sha256: sha(b), tolleranza: 0 })
  const eventi = [], scelta = valida(righe, rete, eventi)
  const modello = { prezzo: scelta.prezzo, righe: rete.righe, finale: rete.finale }
  const raw = testo(modello), simulati = bytes(eventi)
  const registro = { gpu: dati, parita: dati.parita, sha256: sha(raw), ...scelta, eventi: sha(simulati) }
  invariato(file, raw, offline)
  invariato(join(out, 'simulazione.json.gz'), simulati, offline)
  invariato(log, json(registro), offline)
  return { ...registro, modello }
}
