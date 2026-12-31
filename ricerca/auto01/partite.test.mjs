import assert from 'node:assert/strict'
import { mkdtempDisposableSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { startBoard } from '../banco/partite.mjs'
import { recupera, salva } from '../pilota/archivio.mjs'
import { rigioca } from '../pilota/partite.mjs'
import { coda, digest, distribuisci, faseDi, ripercorri, simultaneita, versioni } from './coda.mjs'
import { apri, esegui, identita, limiti, recupero, ricostruisci, rileggi, verifica } from './partite.mjs'
import { eseguibili, pesi } from '../sel/processi.mjs'

// Soli calendari e risposte artificiali. Non richiede alcun motore.
test('due processi simulati con verifica di saluto, PID e percorso Windows',
  { skip: process.platform !== 'win32' }, async () => {
    const saluto = [
      'id name Ricerca 0.1', 'id author Progetto Ricerca',
      'option name SearchMode type combo default AlphaBeta var AlphaBeta var PVS var Soglia var SogliaU3 var SogliaConferma',
      'option name TraceQuestions type check default false',
      'option name ReuseDefense type check default false',
      'option name ProfileSearch type combo default Off var Off var Summary var Detail', 'uciok'
    ].join('\n')
    const codice = "require('node:readline').createInterface({input:process.stdin}).on('line',s=>{" +
      " if(s==='uci')console.log(" + JSON.stringify(saluto) + ");" +
      " if(s==='isready')console.log('readyok'); if(s==='quit')process.exit(0)})"
    const finto = { exe: process.execPath, args: ['-e', codice] }
    const a = await apri(finto)
    try {
      const b = await apri(finto)
      try {
        const [processi] = identita([{ C: a, G1: b }])
        assert.notEqual(processi.C.pid, processi.G1.pid)
        assert.throws(() => identita([{ C: a, G1: a }]))
      } finally { await b.close() }
    } finally { await a.close() }
  })

const carica = k => JSON.parse(readFileSync(new URL('../runs/AUTO-01/' + k + '.json', import.meta.url)))
const sviluppo = carica('sviluppo'), finali = carica('finali')
const prima = '2026-01-01T00:00:00.000Z', dopo = '2026-01-01T00:00:00.100Z'
const processi = fase => Array.from({ length: 12 }, (_, i) =>
  Object.fromEntries(versioni(fase).map((v, j) => [v, { pid: 10 * i + j + 1, avvioUTC: prima }])))
const attivo = () => false
const nulla = () => {}

test('calendari, flussi, versione e risorse del banco', () => {
  assert.equal(faseDi(sviluppo), 1)
  assert.equal(faseDi(finali), 2)
  assert.equal(limiti.flussi, 12)
  assert.equal(limiti.nodes, 262144)
  assert.equal(limiti.ttMiB, 120)
  assert.equal(limiti.threads, 1)
  assert.equal(limiti.mode, 'PVS')
  assert.equal(limiti.ponder, false)
  for (const altera of [r => r.id++, r => r.bianco = r.nero, r => r.fen += 'x', r => r.avversario = 'C']) {
    const rotto = structuredClone(finali)
    altera(rotto[0])
    assert.throws(() => faseDi(rotto))
  }
  const p = processi(1)
  p[11].G1 = p[0].G1
  assert.throws(() => coda(sviluppo).avvia(p))
})

function campione(r, flusso, sessione = 1, tempo = 1) {
  return { ...r, flusso, inizio: prima, fine: dopo, result: '0-1',
    tempi: [[sessione, tempo, tempo + 5]], replies: [{ engine: r.bianco, ns: 4 }] }
}

test('la tredicesima partita parte alla prima chiusura, anche se le altre undici aspettano', async () => {
  const x = coda(sviluppo), dati = new Map(), attese = new Map()
  x.avvia(processi(1), prima)
  let t = 0
  function simula(i, id) {
    assert(!dati.has(id) && !attese.has(id))
    const g = campione(sviluppo[id - 1], i, 1, t)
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
    if (x.concluse() <= 116) assert.equal(attese.size, 12)
    attese.values().next().value()
    await setImmediate()
  }
  await serie
  assert.equal(x.concluse(), 128)
  const bilan = simultaneita(sviluppo, x.eventi, dati, {})
  assert.equal(bilan.ricambi, 116)
  assert.equal(bilan.massimoPartite, 12)
  assert.equal(bilan.massimoRicerche, 12)
  assert.equal(bilan.nsDodici, 3)
  const rotto = structuredClone(x.eventi)
  rotto[1].nuova++
  assert.throws(() => ripercorri(sviluppo, rotto, dati))
  dati.get(1).result = '1-0'
  assert.throws(() => ripercorri(sviluppo, x.eventi, dati))
})

test('una coda di 384 giochi, riepilogo invariato a prescindere dall’ordine di arrivo', () => {
  const x = coda(finali), dati = new Map()
  x.avvia(processi(2), prima)
  let t = 5
  while (x.attive.size) {
    for (const [flusso, id] of [...x.attive].reverse()) {
      const g = campione(finali[id - 129], flusso, 1, t)
      dati.set(id, g)
      x.registra(g, false)
    }
    t += 10
  }
  const a = simultaneita(finali, x.eventi, dati, {})
  const b = simultaneita(finali, x.eventi, new Map([...dati].sort(([i], [j]) => i - j)), {})
  assert.equal(JSON.stringify(a), JSON.stringify(b))
  assert.equal(a.ricambi, 372)
  assert.deepEqual(a.confronti, { G1: 128, C: 128, R: 128 })
  assert.equal(a.massimoRicerche, 12)
})

test('nessuna simultaneità dichiarata se le ricerche sono tutte seriali', () => {
  const x = coda(sviluppo), dati = new Map()
  x.avvia(processi(1), prima)
  let t = 0
  while (x.attive.size) {
    const [flusso, id] = x.attive.entries().next().value
    const g = campione(sviluppo[id - 1], flusso, 1, t += 10)
    dati.set(id, g)
    x.registra(g, false)
  }
  assert.throws(() => simultaneita(sviluppo, x.eventi, dati, {}))
})

test('pausa e ripresa sugli stessi ID, senza alcuna chiusura duplicata', async () => {
  const x = coda(sviluppo), dati = new Map()
  x.avvia(processi(1), prima)
  const ciclo = y => distribuisci(y, async (i, id, stop) => {
    if (stop()) return null
    const g = campione(sviluppo[id - 1], i, y.sessione())
    assert(!dati.has(id))
    dati.set(id, g)
    return g
  }, nulla, () => dati.size === 12)
  await ciclo(x)
  assert.equal(x.concluse(), 12)
  x.pausa()
  const z = ripercorri(sviluppo, x.eventi, dati)
  z.avvia(processi(1))
  assert.equal(z.attive.get(1), 13)
  assert.equal(z.eventi.at(-1).modo, 'ripresa')
  const y = ripercorri(sviluppo, z.eventi, dati)
  y.avvia(processi(1))
  assert.equal(y.eventi.at(-1).modo, 'interruzione')
  assert.deepEqual(y.attive, z.attive)
  assert.throws(() => y.registra(dati.get(1), false))
})

test('un guasto sospende gli altri flussi senza esiti d’ufficio', async () => {
  const x = coda(sviluppo)
  x.avvia(processi(1), prima)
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

const contesto = { impronta: 'test', eseguibili: {}, pesi: {} }
const mosse = ['f2f3', 'e7e5']
const r = { ...sviluppo[0], mosse, fen: startBoard(mosse).fen() }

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

test('checkpoint a metà partita e ultimo salvataggio prima della chiusura di coda', async t => {
  const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto01-prova-'))
  t.after(() => tmp.remove())
  const dir = tmp.path
  const stato = join(dir, 'stato.json.gz'), path = join(dir, 'id', '0001.json.gz')
  const calendario = [r, ...sviluppo.slice(1)]
  const x = coda(calendario)
  x.avvia(processi(1), prima)
  const g = { ...r, ...contesto, go: 'go nodes 262144', options: limiti.options, flusso: 1,
    replies: [], tempi: [], inizio: dopo }
  const ref = ricostruisci(g, r, contesto)
  const visti = [], motori = { C: trasporto(visti), G1: trasporto(visti) }
  const persisti = g => salva(path, g)
  const stop = await esegui(g, ref, motori, 1, () => 10, persisti, () => visti.length === 1)
  assert.equal(stop, null)
  salva(stato, { contesto, eventi: x.eventi })
  const dati = recupero(dir, calendario, contesto)
  assert.equal(dati.partite.get(1).replies.length, 1)
  assert.equal(dati.x.attive.get(1), 1)
  const x2 = dati.x
  x2.avvia(processi(1))
  salva(stato, { contesto, eventi: x2.eventi })
  const finita = await esegui(dati.partite.get(1), dati.riprese.get(1), motori, 2, () => 10, persisti, attivo)
  assert.equal(finita.result, '0-1')
  assert.deepEqual(visti.map(q => q.ply), [3, 4])
  assert.equal(visti[1].position, 'position startpos moves f2f3 e7e5 g2g4')
  assert(rigioca(recupera(path), r, contesto, null, null).includes('0-1'))
  const ripresa = recupero(dir, calendario, contesto)
  assert.equal(ripresa.x.concluse(), 1)
  assert.equal(ripresa.x.eventi.at(-1).recupero, true)
  assert(!ripresa.x.attive.has(1))
  const rotto = recupera(path)
  rotto.replies[0].go = 'go nodes 4096'
  salva(path, rotto)
  assert.throws(() => recupero(dir, calendario, contesto))
})

// 64 varianti artificiali sul matto dell'imbecille per provare l'intera
// trasformazione checkpoint -> log -> PGN -> verifica senza eseguibili.
test('archiviazione e ricalcolo offline di una fase simulata', async t => {
  const radici = new Map(), b = startBoard(mosse)
  for (const a of b.moves({ verbose: true })) {
    if (a.from === 'g2') continue
    b.move(a.lan)
    for (const n of b.moves({ verbose: true })) {
      if (n.from === 'd8') continue
      b.move(n.lan)
      const fen = b.fen()
      if (b.moves().includes('g4')) {
        b.move('g4')
        if (b.moves().includes('Qh4#')) radici.set(fen, [...mosse, a.lan, n.lan])
        b.undo()
      }
      b.undo()
      if (radici.size === 64) break
    }
    b.undo()
    if (radici.size === 64) break
  }
  assert.equal(radici.size, 64)
  const calendario = sviluppo.map(r => {
    const [fen, mosse] = [...radici][r.coppia - 1]
    return { ...r, fen, mosse }
  })
  const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto01-archivio-'))
  t.after(() => tmp.remove())
  const out = tmp.path, impronta = digest('sintetico')
  const sintetico = { impronta, calendario: digest(calendario), limiti,
    eseguibili: { C: eseguibili.C, G1: digest('finto') }, pesi: { C: pesi, G1: digest('prova') },
    saluto: '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00' }
  const x = coda(calendario), partite = new Map()
  x.avvia(processi(1), prima)
  let t0 = 10
  while (x.attive.size) {
    for (const [flusso, id] of [...x.attive].reverse()) {
      const r = calendario[id - 1]
      const g = { ...r, ...sintetico, flusso, go: 'go nodes 262144', options: limiti.options,
        replies: [], tempi: [], inizio: dopo }
      const ref = ricostruisci(g, r, sintetico)
      const m = { C: trasporto([]), G1: trasporto([]) }
      let n = 0
      for (const p of Object.values(m)) p.invio = () => t0 + n * 10
      await esegui(g, ref, m, 1, () => t0 + (++n) * 10 + 5, nulla, attivo)
      partite.set(id, g)
      x.registra(g, false)
    }
    t0 += 50
  }
  const archivio = verifica(join(out, 'sviluppo'), calendario, sintetico, x.eventi, partite, false)
  assert.deepEqual(rileggi({ calendario, out, impronta }), archivio)
  assert.throws(() => rileggi({ calendario, out, impronta: digest('altro') }))
})
