import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { invariato, json, leggi, sha } from '../pilota/archivio.mjs'

const D = 24, H = 12, Q = 8192, S = Q * Q, nessuna = 2 ** 43
const soglie = [0, S / 256, S / 128, S / 64, S / 32, S / 16, S / 8, nessuna]
const intero = (x, max) => Number.isSafeInteger(x) && Math.abs(x) <= max
const vettore = x => Array.isArray(x) && x.length === D && x.every(i => intero(i, 128))

function verifica({ righe, finale, soglia }) {
  assert(intero(soglia, nessuna) && soglia >= 0)
  assert(intero(finale, S))
  assert.equal(righe.length, H)
  for (const r of righe) {
    assert.equal(r.length, D + 2)
    assert(intero(r[0], Q * (1 + D * 128)))
    assert(r.slice(1).every(i => intero(i, Q)))
  }
}

function testo(m) {
  verifica(m)
  return ['ANDREA02 ' + D + ' ' + H + ' ' + m.soglia,
    ...m.righe.map(r => r.join(' ')), m.finale].join('\n') + '\n'
}

export function leggiModello(path) {
  const raw = readFileSync(path, 'utf8')
  const rows = raw.trimEnd().split('\n')
  const soglia = Number(rows[0].split(' ')[3])
  const m = { soglia, righe: rows.slice(1, -1).map(r => r.split(' ').map(Number)),
    finale: Number(rows.at(-1)) }
  assert.equal(raw, testo(m))
  return m
}

export function predici(m, x) {
  assert(vettore(x))
  let s = m.finale
  for (const r of m.righe) {
    let h = r[0]
    for (let j = 0; j < D; ++j) h += x[j] * r[1 + j]
    s += Math.max(0, h) * r[D + 1]
  }
  assert(intero(s, nessuna - 1))
  return s
}

function priorita(azioni, soglia) {
  let a = 0, massimo = soglia
  for (const z of azioni) {
    if (z.s > massimo || (z.s === massimo && z.a < a)) {
      massimo = z.s
      a = z.a
    }
  }
  return a
}

export function scegli(m, azioni) {
  return priorita(azioni.map(({ a, x }) => ({ a, s: predici(m, x) })), m.soglia)
}

// L'azione 0 è PVS. Un'azione fissa assente equivale all'astensione.
function saldo(righe, seleziona) {
  let migliori = 0, peggiori = 0, applicazioni = 0
  for (const r of righe) {
    const a = seleziona(r.azioni)
    const scelta = r.azioni.find(z => z.a === a)
    if (!scelta) continue
    ++applicazioni
    if (scelta.y > 0) ++migliori
    if (scelta.y < 0) ++peggiori
  }
  const n = righe.length, netto = migliori - peggiori
  return { n, applicazioni, migliori, peggiori, zeri: n - migliori - peggiori,
    saldo: netto, saldo100: 100 * netto / n }
}

const fisse = righe => [0, 1, 2, 3].map(a => ({ a, ...saldo(righe, () => a) }))

// Il confronto intero include anche le decisioni prive di azioni.
function prepara(righe) {
  assert(righe.length > 0 && righe.length <= 3840)
  const dati = []
  for (const r of righe) {
    assert.equal(typeof r.validazione, 'boolean')
    const viste = new Set()
    for (const { a, x, y } of r.azioni) {
      assert([1, 2, 3].includes(a) && !viste.has(a))
      assert([-1, 0, 1].includes(y) && vettore(x))
      assert.deepEqual(x.slice(-3), [1, 2, 3].map(k => k === a ? 128 : 0))
      viste.add(a)
      dati.push([x, r.validazione ? null : y, r.azioni.length])
    }
  }
  const train = righe.filter(r => !r.validazione)
  assert(train.length && train.length < righe.length)
  const oracolo = train.filter(r => r.azioni.some(z => z.y === 1)).length
  const fisso = Math.max(...fisse(train).map(z => z.saldo))
  assert((oracolo - fisso) * 100 >= train.length, 'Margine di apprendimento insufficiente')
  return JSON.stringify(dati)
}

export function valida(righe, m) {
  const validazione = righe.filter(r => r.validazione).map(r => ({
    azioni: r.azioni.map(z => ({ a: z.a, y: z.y, s: predici(m, z.x) }))
  }))
  assert(validazione.length)
  const controlli = fisse(validazione)
  const griglia = soglie.map(soglia => ({ soglia,
    ...saldo(validazione, azioni => priorita(azioni, soglia)) }))
  const controllo = [...controlli].sort((a, b) => b.saldo - a.saldo || a.a - b.a)[0].a
  const soglia = [...griglia].sort((a, b) => b.saldo - a.saldo ||
    a.applicazioni - b.applicazioni || b.soglia - a.soglia)[0].soglia
  return { controllo, soglia, controlli, griglia }
}

// Scrive i risultati una sola volta. In verifica bastano i file del ramo.
export function addestra({ righe, python, out, area, offline = false }) {
  const input = prepara(righe)
  const file = join(out, 'modello.txt'), log = join(out, 'training.json')
  let dati, rete
  if (offline || existsSync(log)) {
    const { gpu } = leggi(log)
    dati = gpu
    rete = leggiModello(file)
  } else {
    const dir = join(area, 'modello')
    invariato(join(dir, 'input.json'), input)
    if (!existsSync(join(dir, 'cuda.json'))) {
      execFileSync(python, ['-I', join(import.meta.dirname, 'modello.py'), dir],
        { windowsHide: true })
    }
    const cuda = leggi(join(dir, 'cuda.json'))
    dati = cuda.dati
    rete = cuda.rete
  }
  assert.equal(dati.ingresso, sha(input))
  assert.equal(dati.seed, 12021)
  assert.equal(dati.passi, 160)
  assert.equal(dati.lr, .01)
  assert.equal(dati.lambdaL2, .00005)
  assert.equal(dati.n, righe.reduce((n, r) => n + (r.validazione ? 0 : r.azioni.length), 0))
  assert.equal(dati.ambiente.device, 'cuda:0')
  assert.match(dati.ambiente.gpu, /RTX 3090/)
  assert(dati.ns > 0 && dati.picco > 0 && dati.ambiente.deterministico && !dati.ambiente.tf32)
  assert.deepEqual(dati.aggiornamenti.map(r => r.passo), [40, 80, 120, 160])
  assert(dati.inizio !== dati.aggiornamenti.at(-1).sha256)
  verifica({ ...rete, soglia: 0 })
  const coeff = JSON.stringify({ righe: rete.righe, finale: rete.finale })
  assert.equal(sha(coeff), dati.aggiornamenti.at(-1).sha256)
  const azioni = righe.flatMap(r => r.azioni)
  const b = Buffer.alloc(8 * azioni.length)
  azioni.forEach((z, i) => b.writeBigInt64LE(BigInt(predici(rete, z.x)), 8 * i))
  assert.deepEqual(dati.parita, { n: azioni.length, sha256: sha(b), tolleranza: 0 })
  const confronto = valida(righe, rete)
  const modello = { soglia: confronto.soglia, righe: rete.righe, finale: rete.finale }
  const bytes = testo(modello)
  const registro = { gpu: dati, parita: dati.parita, sha256: sha(bytes), ...confronto }
  invariato(file, bytes, offline)
  invariato(log, json(registro), offline)
  return { ...registro, modello }
}
