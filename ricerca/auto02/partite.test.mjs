import assert from 'node:assert/strict'
import { mkdtempDisposableSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { startBoard } from '../banco/partite.mjs'
import { leggi, recupera, salva } from '../pilota/archivio.mjs'
import { esegui, ricostruisci } from '../auto01/partite.mjs'
import { digest, distribuisci } from '../auto01/coda.mjs'
import { coda, colori, ripercorri, simultaneita } from './coda.mjs'
import { esportaPausa, limiti, pgn, prepara, recupero, rileggi, ripristina, verifica } from './partite.mjs'

const prima = '2026-01-01T00:00:00.000Z', dopo = '2026-01-01T00:00:00.100Z'
const processi = () => Array.from({ length: 12 }, (_, i) =>
  Object.fromEntries(colori.map((v, j) => [v, { pid: 10 * i + j + 1, avvioUTC: prima }])))
const attivo = () => false
const nulla = () => {}
const impronta = digest('sintetico')

// Nessuna apertura del catalogo, istanza di C o risposta reale.
const base = ['f2f3', 'e7e5']
function inventa() {
  const radici = new Map(), b = startBoard(base)
  for (const a of b.moves({ verbose: true })) {
    if (a.from === 'g2') continue
    b.move(a.lan)
    for (const n of b.moves({ verbose: true })) {
      if (n.from === 'd8') continue
      b.move(n.lan)
      const fen = b.fen()
      if (b.moves().includes('g4')) {
        b.move('g4')
        if (b.moves().includes('Qh4#')) radici.set(fen, [...base, a.lan, n.lan])
        b.undo()
      }
      b.undo()
      if (radici.size === 192) break
    }
    b.undo()
    if (radici.size === 192) break
  }
  assert.equal(radici.size, 192)
  return [...radici].map(([fen, mosse], i) => ({ id: i + 1, mosse, fen, famiglia: 'gruppo' + i % 16 }))
}
const calendario = inventa()
const { piano, contesto } = prepara(calendario, impronta)

test('192 radici indipendenti e due istanze distinte di C per partita', () => {
  assert.equal(limiti.flussi, 12)
  assert.equal(limiti.nodes, 262144)
  assert.equal(limiti.ttMiB, 120)
  assert.equal(limiti.threads, 1)
  assert.equal(limiti.mode, 'PVS')
  assert.equal(limiti.ponder, false)
  assert.equal(contesto.eseguibili['C-B'], contesto.eseguibili['C-N'])
  assert.equal(contesto.pesi['C-B'], contesto.pesi['C-N'])
  for (const altera of [r => r.id++, r => r.bianco = 'S', r => r.fen = calendario[1].fen]) {
    const rotto = structuredClone(calendario)
    altera(rotto[0])
    assert.throws(() => prepara(rotto, impronta))
  }
  const p = processi()
  p[11]['C-N'] = p[0]['C-B']
  assert.throws(() => coda(piano).avvia(p))
})

function campione(r, flusso, sessione = 1, tempo = 1) {
  return { ...r, flusso, inizio: prima, fine: dopo, result: '0-1',
    tempi: [[sessione, tempo, tempo + 5]], replies: [{ engine: r.bianco, ns: 4 }] }
}

test('la tredicesima partita parte alla prima chiusura, anche se le altre undici aspettano', async () => {
  const x = coda(piano), dati = new Map(), attese = new Map()
  x.avvia(processi(), prima)
  let t = 0
  function simula(i, id) {
    assert(!dati.has(id) && !attese.has(id))
    const g = campione(piano[id - 1], i, 1, t)
    attese.set(id, null)
    return new Promise(ok => attese.set(id, () => {
      t += 10
      dati.set(id, g)
      attese.delete(id)
      ok(g)
    }))
  }
  const serie = distribuisci(x, simula, nulla, attivo)
  assert.equal(attese.size, 12)
  attese.get(9)()
  await setImmediate()
  assert.equal(attese.size, 12)
  assert.equal(x.attive.get(9), 13)
  assert(attese.has(13) && attese.has(1))
  while (attese.size) {
    if (x.concluse() <= 180) assert.equal(attese.size, 12)
    attese.values().next().value()
    await setImmediate()
  }
  await serie
  assert.equal(x.concluse(), 192)
  const bilan = simultaneita(piano, x.eventi, dati, {})
  assert.equal(bilan.ricambi, 180)
  assert.equal(bilan.massimoPartite, 12)
  assert.equal(bilan.massimoRicerche, 12)
  assert.equal(bilan.nsDodici, 3)
  const rotto = structuredClone(x.eventi)
  rotto[1].nuova++
  assert.throws(() => ripercorri(piano, rotto, dati))
  dati.get(1).result = '1-0'
  assert.throws(() => ripercorri(piano, x.eventi, dati))
})

test('nessuna simultaneità dichiarata se le ricerche sono tutte seriali', () => {
  const x = coda(piano), dati = new Map()
  x.avvia(processi(), prima)
  let t = 0
  while (x.attive.size) {
    const [flusso, id] = x.attive.entries().next().value
    const g = campione(piano[id - 1], flusso, 1, t += 10)
    dati.set(id, g)
    x.registra(g, false)
  }
  assert.throws(() => simultaneita(piano, x.eventi, dati, {}))
})

test('pausa e ripresa sugli stessi ID, senza alcuna chiusura duplicata', async () => {
  const x = coda(piano), dati = new Map()
  x.avvia(processi(), prima)
  const ciclo = y => distribuisci(y, async (i, id, stop) => {
    if (stop()) return null
    const g = campione(piano[id - 1], i, y.sessione())
    assert(!dati.has(id))
    dati.set(id, g)
    return g
  }, nulla, () => dati.size === 12)
  await ciclo(x)
  assert.equal(x.concluse(), 12)
  x.pausa()
  const z = ripercorri(piano, x.eventi, dati)
  z.avvia(processi())
  assert.equal(z.attive.get(1), 13)
  assert.equal(z.eventi.at(-1).modo, 'ripresa')
  const y = ripercorri(piano, z.eventi, dati)
  y.avvia(processi())
  assert.equal(y.eventi.at(-1).modo, 'interruzione')
  assert.deepEqual(y.attive, z.attive)
  assert.throws(() => y.registra(dati.get(1), false))
})

test('un guasto sospende gli altri flussi senza esiti d’ufficio', async () => {
  const x = coda(piano)
  x.avvia(processi(), prima)
  let fermi = 0
  await assert.rejects(distribuisci(x, async (i, id, stop) => {
    if (i === 6) throw Error('guasto sintetico')
    await setImmediate()
    if (stop()) fermi++
    return null
  }, nulla, attivo), /guasto sintetico/)
  assert.equal(fermi, 11)
  assert.equal(x.attive.size, 12)
  assert.equal(x.concluse(), 0)
})

function trasporto(attesi) {
  const sent = []
  return {
    sent, invio: () => 1,
    ready: options => sent.push([...options, 'isready'].join('\n')),
    search: q => {
      attesi.push(q)
      sent.push(q.position + '\nisready', q.go, 'isready')
      const move = q.ply % 2 ? 'g2g4' : 'd8h4'
      return { ns: 4, lines: [
        'info depth 1 score cp -31 nodes 32768 time 2 pv ' + move,
        'info string total nodes 262144 qnodes 0 time 4 tthits 0 ttbytes 125829120 peakbytes 0 mode PVS probes 0 researches 0 evaluations 1 decisions 1 open 0 questions 0 interrupted 1',
        'bestmove ' + move
      ] }
    }
  }
}

function nuova(r, flusso) {
  return { ...r, flusso, impronta, eseguibili: contesto.eseguibili, pesi: contesto.pesi,
    go: 'go nodes 262144', options: limiti.options, replies: [], tempi: [], inizio: dopo }
}
const motori = visti => Object.fromEntries(colori.map(k => [k, trasporto(visti)]))

test('pausa a metà partita, ripresa portatile e interruzione dopo l’ultima mossa', async t => {
  const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto02-pausa-'))
  t.after(() => tmp.remove())
  const area = tmp.path, out = join(area, 'pubblico')
  const dir = join(area, 'partite'), id = d => join(d, 'id', '0001.json.gz')
  const stato = d => join(d, 'stato.json.gz')
  assert.equal(esportaPausa({ area, out }), null)
  const x = coda(piano)
  x.avvia(processi(), prima)
  const g = nuova(piano[0], 1)
  const ref = ricostruisci(g, piano[0], contesto), visti = []
  const stop = await esegui(g, ref, motori(visti), 1, () => 10, q => salva(id(dir), q), () => visti.length === 1)
  assert.equal(stop, null)
  x.pausa()
  salva(stato(dir), { contesto, eventi: x.eventi })
  assert.equal(recupero(dir, piano, contesto, () => true), null)
  assert.deepEqual(esportaPausa({ area, out }), { concluse: 0, turni: 1 })
  const copia = join(area, 'copia')
  assert.throws(() => ripristina(copia, join(out, 'partite'), { ...contesto, impronta: digest('diverso') }))
  ripristina(copia, join(out, 'partite'), contesto)
  assert.deepEqual(recupera(id(copia)), recupera(id(dir)))
  const dati = recupero(copia, piano, contesto, attivo)
  assert.equal(dati.partite.get(1).replies.length, 1)
  assert.equal(dati.x.attive.get(1), 1)
  dati.x.avvia(processi())
  salva(stato(copia), { contesto, eventi: dati.x.eventi })
  const r = dati.riprese.get(1)
  const finita = await esegui(dati.partite.get(1), r, motori(visti), 2, () => 10, q => {
    q.pgn = pgn(q, r)
    salva(id(copia), q)
  }, attivo)
  assert.equal(finita.result, '0-1')
  assert.deepEqual(visti.map(q => q.ply), [5, 6])
  assert.equal(visti[1].position, 'position startpos moves ' + [...piano[0].mosse, 'g2g4'].join(' '))
  ripristina(copia, join(out, 'partite'), contesto)
  const ripresa = recupero(copia, piano, contesto, attivo)
  assert.equal(ripresa.x.concluse(), 1)
  assert.equal(ripresa.x.eventi.at(-1).recupero, true)
  const rotto = recupera(id(copia))
  rotto.replies[0].go = 'go nodes 4096'
  salva(id(copia), rotto)
  assert.throws(() => recupero(copia, piano, contesto, attivo))
})

test('sei lotti simulati, arresto in verifica, archivio, PGN e controllo offline', async t => {
  const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto02-archivio-'))
  t.after(() => tmp.remove())
  const out = tmp.path, dir = join(out, 'partite')
  const x = coda(piano), partite = new Map()
  x.avvia(processi(), prima)
  let t0 = 10
  while (x.attive.size) {
    for (const [flusso, id] of [...x.attive].reverse()) {
      const r = piano[id - 1], g = nuova(r, flusso)
      const ref = ricostruisci(g, r, contesto), m = motori([])
      let n = 0
      for (const p of Object.values(m)) p.invio = () => t0 + n * 10
      await esegui(g, ref, m, 1, () => t0 + (++n) * 10 + 5, q => {
        if (q.result) q.pgn = pgn(q, ref)
      }, attivo)
      partite.set(id, g)
      x.registra(g, false)
    }
    t0 += 50
  }
  let n = 0
  assert.equal(verifica(dir, piano, contesto, x.eventi, partite, false, () => ++n === 3), null)
  const archivio = verifica(dir, piano, contesto, x.eventi, partite, false)
  assert.equal(archivio.length, 192)
  assert.deepEqual(archivio[191], { id: 192, famiglia: piano[191].famiglia, libro: 4,
    mosse: [...piano[191].mosse, 'g2g4', 'd8h4'] })
  const log = leggi(join(dir, 'simultaneita.json'))
  assert.equal(log.massimoRicerche, 12)
  assert.equal(log.turni, 384)
  assert.equal(log.ricambi, 180)
  assert.deepEqual(rileggi({ calendario, out, impronta }), archivio)
  assert.throws(() => rileggi({ calendario, out, impronta: digest('altro') }))
  writeFileSync(join(dir, 'uci', '0001.jsonl.gz'), 'log troncato')
  assert.throws(() => rileggi({ calendario, out, impronta }))
})
