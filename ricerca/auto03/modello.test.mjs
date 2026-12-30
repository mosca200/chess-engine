import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { addestra, leggiModello, predici, scegli, valida } from './modello.mjs'

const T = 262144, Q = 8192, S = Q * Q
const x = k => [k, ...Array(19).fill(0)]
const unita = [0, Q, ...Array(19).fill(0), 0, Q, 0, 0, 0, 0]
const modello = { prezzo: 8, righe: [unita, ...Array.from({ length: 15 }, () => Array(27).fill(0))],
  finale: [0, 0, 0, 0, S / 2, S] }
const riga = (partita, ply, k, validazione = true) => ({
  partita, ply, id: 100 * partita + ply, validazione,
  x: k === null ? null : x(k), costi: k === null ? [T,T,T] : [T/2,T,2*T],
  benefici: [0,0,k === null ? 0 : Math.sign(k)], completa: [0,0,Number(k !== null)]
})

function cartella(t) {
  const radice = join(tmpdir(), 'Andrea-AUTO-03-sintetico-')
  const dir = mkdtempSync(radice)
  t.after(() => {
    assert(dir.startsWith(radice) && dir.length === radice.length + 6)
    rmSync(dir, { recursive: true })
  })
  return dir
}

test('AUTO-03 · compatibilità del credito e limiti del selettore', () => {
  assert.equal(scegli(modello, null, T), 1)
  assert.equal(scegli(modello, x(-1), T), 0)
  assert.equal(scegli(modello, x(1), T - 1), 0)
  assert.equal(scegli(modello, x(1), T), 2)
  assert.equal(scegli(modello, x(1), T + 1), 2)
  assert.throws(() => scegli(modello, x(1), -1))
  assert.throws(() => scegli(modello, x(129), T))
  assert.throws(() => scegli(modello, x(0), T / 3))
  const m = { ...modello, finale: [0, 0, S/2, S/2, S/2, S/2] }
  assert.equal(scegli(m, x(0), T-1), 0) // 8 × 0,5 = prezzo × 0,5
  assert.equal(scegli(m, x(0), T), 1) // parità positiva e prezzo dimezzato
  assert.equal(scegli(m, x(0), 10*T), 1)
})

test('AUTO-03 · isolamento per giocatore, ordine dei turni, nessuna quota per mosse mancanti', () => {
  const dati = [riga(1,1,0),riga(1,2,0),riga(1,3,1),riga(1,7,1),riga(1,9,null),riga(1,11,1),
    riga(2,1,1),riga(2,5,0),riga(2,7,-1),riga(3,1,1,false)]
  const eventi = []
  const a = valida([...dati].reverse(), modello, eventi)
  assert.deepEqual(a, valida(dati, modello))
  assert.equal(a.prezzo, 1)
  assert.equal(a.validazione.n, 9)
  assert.equal(a.validazione.saldo, 1)
  assert.deepEqual(a.validazione.azioni, [7, 1, 1])
  assert.equal(a.validazione.senzaPunto, 1)
  assert.deepEqual(eventi.map(e => e.creditoPrima), [0,0,T/2,T,0,0,0,T/2,T])
  assert.deepEqual(eventi.map(e => e.azione), [0,0,0,2,1,0,0,0,0])
  assert.equal(a.validazione.spesi + a.validazione.credito, T*9)
  // Una perturbazione del futuro lascia invariate le decisioni precedenti.
  const verifica = []
  valida([...dati, riga(3,3,1,false), riga(4,1,-1)], modello, verifica)
  assert.deepEqual(verifica.slice(0,9), eventi)
})

test('AUTO-03 · scelta validazione sul saldo a parità di pesi, risparmio senza bonus retrospettivo', () => {
  const rete = { ...modello, finale: [0,0,S/2,0,S/2,S] }
  const dati = [1,2].map(p => ({ ...riga(p,1,0), completa: [0,1,1], benefici: [0,-1,0] }))
  const a = valida(dati, rete)
  assert.equal(a.prezzo, 8)
  assert.equal(a.griglia[0].saldo, -2)
  assert.equal(a.validazione.saldo, 0)
  const b = valida(dati.map(r => ({ ...r, benefici: [0,0,0] })), rete)
  assert.equal(b.prezzo, 1)
  assert.equal(b.validazione.livelli, 2)
  assert.equal(b.validazione.saldo, 0)
})

test('AUTO-03 · sei uscite intere e rifiuto dei formati non conformi', t => {
  const path = join(cartella(t), 'estremi.txt')
  const lim = Q * (1 + 20*128)
  const linea = [lim, ...Array(26).fill(Q)].join(' ') + '\n'
  const raw = 'ANDREA03 20 16 6 8\n' + linea.repeat(16) + Array(6).fill(S).join(' ') + '\n'
  writeFileSync(path, raw)
  const m = leggiModello(path)
  const y = predici(m, Array(20).fill(128))
  const atteso = BigInt(S) + 16n * BigInt(Q) * BigInt(lim + 20*128*Q)
  assert.deepEqual(y.map(v => BigInt(v)), Array(6).fill(atteso))
  assert(atteso < 2n ** 43n)
  for (const z of [raw.replace(String(lim), String(lim+1)), raw + '1\n', raw.replace('20 ', '21 '),
    raw.replace(' 6 8\n', ' 6 9\n'), raw.replace(' 8192', ' 8193')]) {
    writeFileSync(path, z)
    assert.throws(() => leggiModello(path))
  }
})

test('AUTO-03 · separazione e assenza di doppio accredito prima dell’accesso CUDA', t => {
  const dir = cartella(t)
  const prova = righe => assert.throws(() => addestra({ righe, out: dir, area: dir }))
  prova([riga(1,1,1,false),riga(1,2,1)])
  prova([riga(1,1,1,false),riga(2,3,1),riga(2,3,1)])
  prova([riga(1,1,1,false),{...riga(2,1,1), costi:[T/2,T,2*T+1]}])
  prova([riga(1,1,1,false),{...riga(2,1,null), benefici:[0,0,1]}])
  assert.deepEqual(readdirSync(dir), [])
})

const python = process.env.ANDREA_AUTO03_PROVA_CUDA
const cpp = process.env.ANDREA_AUTO03_PROVA_CPP
test('AUTO-03 · CUDA sintetica, esportazione, ripresa e verifica offline', { skip: !python }, t => {
  const dir = cartella(t)
  const righe = Array.from({ length: 7680 }, (_, i) => {
    const k = (37 * i) % 255 - 127
    const j = (17 * i) % 101 - 50
    const r = riga(Math.floor(i/16)+1, i%16+1, i%23 ? k : null, i >= 6144)
    if (r.x) {
      r.x[1] = j
      r.costi[0] += 512*j
      r.completa[1] = Number(j > 0)
      r.benefici[1] = j > 30 ? 1 : 0
    }
    return r
  })
  const args = { righe, out: dir, area: dir }
  const a = addestra({ ...args, python })
  const m = leggiModello(join(dir, 'modello.txt'))
  assert.deepEqual(m, a.modello)
  assert.equal(a.parita.n, righe.filter(r => r.x).length)
  assert(predici(m, x(100))[1] > predici(m, x(-100))[1])
  assert(a.validazione.migliori > 0 && a.validazione.azioni[2] > 0)
  if (cpp) {
    const prove = righe.filter(r => r.x).map(({x}, i) => ({x, c:[0,T-1,T,T+1,3*T,8*T][i%6]}))
    const input = prove.map(({x,c}) => [c,...x].join(' ')).join('\n') + '\n'
    const raw = execFileSync(cpp, ['--forecast', join(dir, 'modello.txt')],
      { input, encoding:'utf8', windowsHide:true, maxBuffer:4*1024**2 })
    const attese = prove.map(({x,c}) => [...predici(m,x),scegli(m,x,c)])
    assert.deepEqual(raw.trim().split(/\r?\n/).map(s => s.trim().split(/\s+/).map(Number)), attese)
    console.log('Parità C++', prove.length, 'prefissi sintetici')
  }
  assert.deepEqual(addestra(args), a)
  assert.deepEqual(addestra({ righe, out: dir, offline: true }), a)
  const f = join(dir, 'modello', 'cuda.json')
  const originale = readFileSync(f)
  rmSync(f)
  rmSync(join(dir, 'training.json'))
  assert.deepEqual(addestra({ ...args, python }), a)
  assert.deepEqual(readFileSync(f), originale)
  console.log('Sintetico', a.gpu.ambiente.gpu, a.gpu.ns, a.parita.n, a.sha256)
})
