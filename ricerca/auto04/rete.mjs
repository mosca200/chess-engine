import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { C, batch, hash, invariato, json, leggi, modello, predittore, root, sha } from '../auto01/comune.mjs'

const impronta = /^[a-f0-9]{64}$/

function ingresso(esempi, genitore, seme) {
  assert(Number.isSafeInteger(seme) && seme > 0)
  assert(esempi.length && esempi.some(r => r.peso > 0))
  const righe = esempi.map(({fen, obiettivo, peso}) => {
    assert(Number.isFinite(obiettivo) && obiettivo >= 0 && obiettivo <= 1)
    assert(Number.isFinite(peso) && peso >= 0)
    assert.equal(fen.split(' ').length, 6)
    return [fen, C(fen), obiettivo, peso]
  })
  return { seme, genitore: genitore ? hash(genitore) : null, righe }
}

async function cuda(python, area, fermo) {
  // Ogni invocazione ha un segnale proprio. Un segnale precedente non
  // interrompe una ripresa. Il processo Python lo legge fra due blocchi.
  const segnale = join(area, 'pausa-' + randomUUID())
  const child = spawn(python, ['-I', '-B', join(import.meta.dirname, 'rete.py'), area, segnale],
    { windowsHide: true, timeout: 90000, stdio: ['ignore', 'ignore', 'pipe'] })
  let errore = '', sospendi = false, guasto
  child.stderr.setEncoding('utf8').on('data', s => { errore += s })
  const timer = setInterval(() => {
    if (sospendi || guasto) return
    try {
      if (fermo()) {
        invariato(segnale, 'pausa')
        sospendi = true
      }
    } catch (e) { guasto = e }
  }, 50)
  try {
    await new Promise((ok, ko) => {
      child.once('error', ko)
      child.once('close', (status, signal) =>
        status === 0 ? ok() : ko(Error('CUDA ' + (signal ?? status) + ' ' + errore)))
    })
  } finally { clearInterval(timer) }
  if (guasto) throw guasto
  return !sospendi
}

function controlla(d, input, rete) {
  assert.equal(d.ingresso, sha(JSON.stringify(input)))
  assert.equal(d.seme, input.seme)
  assert.equal(d.n, input.righe.length)
  assert.equal(d.genitore, input.genitore)
  assert.match(d.partenza, impronta)
  if (input.genitore) assert.equal(d.partenza, input.genitore)
  assert.equal(d.sha256, sha(rete))
  assert.notEqual(d.sha256, d.partenza)
  assert.match(d.ambiente.gpu, /RTX 3090/)
  assert(d.ambiente.deterministico && !d.ambiente.tf32)
  assert(d.ns > 0 && d.picco > 0)
  assert.deepEqual([d.passi, d.lr, d.regolarizzazione, d.scala], [320, .0015, .02, 180])
  assert.equal(d.aggiornamenti.length, 8)
  for (const [i, a] of d.aggiornamenti.entries()) {
    assert.equal(a.passo, 40 * (i+1))
    assert(Number.isFinite(a.perdita) && a.perdita >= 0)
    assert.match(a.sha256, impronta)
  }
  assert.equal(d.aggiornamenti.at(-1).sha256, d.sha256)
  for (let i=8; i<rete.length; i+=2) {
    const limite = i<8+2*783*8 ? 768 : i<rete.length-2 ? 256 : 128
    assert(Math.abs(rete.readInt16LE(i)) <= limite)
  }
}

function parita(righe, bin, genitore, fileCpp) {
  const figlio = predittore(bin)
  const padre = genitore ? predittore(readFileSync(genitore)) : () => 0
  const delta = Buffer.alloc(2 * righe.length)
  const release = [], valutazioni = []
  let cambi = 0, rispettoGenitore = 0, massimo = 0
  for (const [i, [fen, c]] of righe.entries()) {
    const d = figlio(fen)
    delta.writeInt16LE(d, 2 * i)
    release.push(c)
    valutazioni.push(c + d)
    if (d) ++cambi
    if (d !== padre(fen)) ++rispettoGenitore
    massimo = Math.max(massimo, Math.abs(d))
  }
  assert(cambi && rispettoGenitore)
  const piano = leggi(join(root, 'runs/AUTO-03/piano.json')).eseguibili
  if (fileCpp) {
    const C = modello('C'), cpp = modello('spento')
    assert.equal(hash(C.exe), piano.C)
    assert.equal(hash(cpp.exe), piano.politica)
    cpp.args.push('--net', fileCpp)
    const fens = righe.map(r => r[0])
    assert.deepEqual(batch(C, fens), release)
    assert.deepEqual(batch(cpp, fens), valutazioni)
  }
  return { n: righe.length, cambi, rispettoGenitore, massimo, erroreMassimoCp: 0,
    C: piano.C, cpp: piano.politica, sha256: sha(delta),
    base: sha(JSON.stringify(release)), valutazioni: sha(JSON.stringify(valutazioni)) }
}

export async function addestra({ out, area, offline = false, fermo, python, genitore, esempi, seme }) {
  const input = ingresso(esempi, genitore, seme)
  const file = join(out, 'rete.bin'), log = join(out, 'training.json')
  const completo = offline || existsSync(log)
  if (!completo) {
    if (fermo()) return null
    invariato(join(area, 'ingresso.json'), JSON.stringify(input))
    if (genitore) invariato(join(area, 'genitore.bin'), readFileSync(genitore))
    if (!existsSync(join(area, 'cuda.json')) && !await cuda(python, area, fermo)) return null
    if (fermo()) return null
    invariato(file, readFileSync(join(area, 'rete.bin')))
  }
  const registro = leggi(completo ? log : join(area, 'cuda.json'))
  const rete = readFileSync(file)
  controlla(registro, input, rete)
  const test = parita(input.righe, rete, genitore, completo ? null : file)
  assert.equal(test.sha256, registro.correzioni)
  if (completo) assert.deepEqual(test, registro.parita)
  const risultato = { ...registro, parita: test }
  invariato(log, json(risultato), offline)
  return risultato
}
