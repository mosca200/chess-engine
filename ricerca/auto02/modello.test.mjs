import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { addestra, leggiModello, predici, scegli, valida } from './modello.mjs'

const azione = (a, x = 0, y = 0) => ({
  a, x: [x, ...Array(20).fill(0), ...[1, 2, 3].map(i => i === a ? 128 : 0)], y
})
const rete = { righe: Array.from({ length: 12 }, () => [0, 1, ...Array(23).fill(0), 8192]),
  finale: 0, soglia: 12 * 8192 }

function provaTemp(t) {
  const dir = mkdtempSync(join(import.meta.dirname, 'modello-test-'))
  t.after(() => {
    assert(dir.startsWith(join(import.meta.dirname, 'modello-test-')))
    rmSync(dir, { recursive: true })
  })
  return dir
}

test('Modello · massimo strettamente oltre soglia, parità, assenza e ReLU', () => {
  assert.equal(scegli(rete, []), 0)
  assert.equal(scegli(rete, [azione(1, -3), azione(2, 1)]), 0)
  assert.equal(scegli(rete, [azione(3, 2), azione(2, 2)]), 2)
  assert.equal(scegli(rete, [azione(1, 2), azione(3, 3)]), 3)
  assert.equal(predici(rete, azione(1, -5).x), 0)
  assert.throws(() => predici(rete, azione(1, 129).x))
})

test('Modello · il limite dei prodotti è esatto anche con coefficienti estremi', t => {
  const dir = provaTemp(t), path = join(dir, 'estremo.txt')
  const s = [25174016, ...Array(25).fill(8192)].join(' ') + '\n'
  const raw = 'ANDREA02 24 12 0\n' + s.repeat(12) + '67108864\n'
  writeFileSync(path, raw)
  const m = leggiModello(path)
  const atteso = 67108864n + 12n * 8192n * (25174016n + 24n * 128n * 8192n)
  assert.equal(BigInt(predici(m, Array(24).fill(128))), atteso)
  assert(atteso < 2n ** 43n)
  for (const z of [raw.replace('25174016', '25174017'), raw + '1\n', raw.replace('24', '23')]) {
    writeFileSync(path, z)
    assert.throws(() => leggiModello(path))
  }
})

test('Modello · astensioni, zeri e danni in validazione, ripiego su PVS', () => {
  const righe = [
    { validazione: false, azioni: [azione(1, 64, 1)] },
    { validazione: true, azioni: [azione(2, 64, 1)] },
    { validazione: true, azioni: [azione(1, 1, -1)] },
    { validazione: true, azioni: [azione(3, 32, 0)] },
    { validazione: true, azioni: [] }
  ]
  const v = valida(righe, rete)
  assert.equal(v.controllo, 2)
  assert.equal(v.soglia, 2 ** 22)
  assert.deepEqual(v.griglia.find(z => z.soglia === v.soglia), {
    soglia: v.soglia, n: 4, applicazioni: 1, migliori: 1, peggiori: 0, zeri: 3, saldo: 1, saldo100: 25
  })
  assert.equal(v.griglia[0].saldo, 0)
  assert.equal(v.griglia[0].peggiori, 1)
  assert.equal(v.controlli[2].applicazioni, 1)
  const astieni = valida(righe.slice(2), rete)
  assert.equal(astieni.soglia, 2 ** 43)
  assert.equal(astieni.controllo, 0)
})

test('Modello · il margine è richiesto prima di accedere alla GPU, solo su apprendimento', t => {
  const dir = provaTemp(t)
  const righe = [
    { validazione: false, azioni: [azione(2, 64, 1)] },
    { validazione: true, azioni: [azione(1, 64, 1)] }
  ]
  assert.throws(() => addestra({ righe, out: dir, area: dir }), /Margine/)
  assert.deepEqual(readdirSync(dir), [])
})

const python = process.env.ANDREA_AUTO02_PROVA_CUDA
test('Modello · CUDA, esportazione, ripresa e verifica offline su soli dati sintetici',
  { skip: !python }, t => {
    const dir = provaTemp(t)
    const righe = Array.from({ length: 3840 }, (_, i) => {
      const k = (37 * i) % 255 - 127
      return { validazione: i >= 3072,
        azioni: i % 23 === 0 ? [] : [azione(1, k, Math.sign(k)), azione(2, -k, -Math.sign(k)), azione(3)] }
    })
    const args = { righe, out: dir, area: dir }
    const a = addestra({ ...args, python })
    const r = leggiModello(join(dir, 'modello.txt'))
    assert.deepEqual(r, a.modello)
    const xs = righe.flatMap(r => r.azioni.map(z => z.x))
    const cpp = execFileSync(join(import.meta.dirname, '../build/motore.exe'),
      ['--predict', join(dir, 'modello.txt')],
      { input: xs.map(x => x.join(' ')).join('\n') + '\n', encoding: 'utf8', windowsHide: true })
    assert.deepEqual(cpp.trim().split(/\r?\n/).map(Number), xs.map(x => predici(r, x)))
    assert.equal(scegli(r, [azione(1, 110), azione(2, -110)]), 1)
    assert.equal(scegli(r, [azione(1, -110), azione(2, 110)]), 2)
    assert.deepEqual(addestra(args), a)
    assert.deepEqual(addestra({ righe, out: dir, offline: true }), a)
    assert(a.griglia.some(z => z.saldo > 500))
    const b = join(dir, 'modello', 'cuda.json')
    const originale = readFileSync(b)
    rmSync(b)
    rmSync(join(dir, 'training.json'))
    assert.deepEqual(addestra({ ...args, python }), a)
    assert.deepEqual(readFileSync(b), originale)
    console.log('Sintetico', a.gpu.ambiente.gpu, a.gpu.ns, a.parita.n, a.sha256)
  })
