import assert from 'node:assert/strict'
import { mkdtempDisposableSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { startBoard } from '../banco/partite.mjs'
import { leggi, recupera, salva } from '../pilota/archivio.mjs'
import { peso } from '../auto01/comune.mjs'
import { ricostruisci } from '../auto01/partite.mjs'
import { digest, distribuisci } from '../auto01/coda.mjs'
import { coda, processiPerFlusso, ripercorri, simultaneita } from './coda.mjs'
import { esegui, esportaPausa, leggiPartite, limiti, prepara, recupero, ripristina, torneo, verifica } from './partite.mjs'

const prima = '2026-01-01T00:00:00.000Z', dopo = '2026-01-01T00:00:00.100Z'
const processi = (nomi = processiPerFlusso(piano)) => Array.from({ length: 12 }, (_, i) =>
  Object.fromEntries(nomi.map((v, j) => [v, { pid: 10 * i + j + 1, avvioUTC: prima }])))
const attivo = () => false
const nulla = () => {}
const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto05-piano-'))
after(() => tmp.remove())

const impronta = digest('Piano di prova')
function modelliPer(elenco) {
  return Object.fromEntries([...new Set(elenco.flatMap(r => [r.bianco, r.nero]))].map(v => {
    const exe = join(tmp.path, 'inesistente.exe')
    const rete = join(tmp.path, 'rete-' + v + '.bin')
    const args = ['--weights', peso]
    if (v !== 'C') {
      writeFileSync(rete, v)
      args.push('--net', rete)
    }
    return [v, { exe, args }]
  }))
}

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
      if (radici.size === 50) break
    }
    b.undo()
    if (radici.size === 50) break
  }
  assert.equal(radici.size, 50)
  return [...radici].map(([fen, mosse], i) => ({ apertura: i + 1, mosse, fen, famiglia: 'gruppo' + i % 12 }))
}

const basi = inventa()
function genera(radici, coppie) {
  const partite = []
  for (const [a,b] of coppie) for (const r of radici) {
    for (const [bianco,nero] of a === b ? [[a,b]] : [[a,b],[b,a]]) {
      partite.push({ ...r, id: partite.length + 1, bianco, nero })
    }
  }
  return partite
}
function programma(fase,numero,n,coppie) {
  return genera(basi.slice(0,numero).map((r,i)=>({...r,fase,famiglia:'f'+i%n})),coppie)
}
const piano = programma('studio1',40,8,[['C','C']])
const doppio = programma('controllo2',12,4,[['D11','D11'],['C','C']])
const selezione = programma('sfida1',16,4,[['D11','C'],['R12','C']])
const finale = programma('finale',50,10,[['D11','C'],['D11','R12'],['R12','C']])
const modelli = modelliPer(piano)
const contesto = prepara(piano, impronta, modelli, true)

test('Radici, colori, pesi e processi delle fasi a percorsi coincidenti o divergenti', () => {
  assert.deepEqual([limiti.flussi, limiti.nodes, limiti.ttMiB, limiti.threads, limiti.mode, limiti.ponder],
    [12, 262144, 120, 1, 'PVS', false])
  assert.deepEqual(processiPerFlusso(piano), ['C', 'C:nero'])
  assert.deepEqual(processiPerFlusso(doppio), ['C','C:nero','D11','D11:nero'])
  for (const cal of [piano, doppio, selezione, finale]) {
    const m = modelliPer(cal)
    const ctx = prepara(cal, impronta, m, true)
    assert.equal(ctx.numero, cal.length)
    assert.equal(ctx.calendario, digest(cal))
    for (const altera of [r => r.id++, r => r.bianco = 'S', r => r.fen = cal.at(-1).fen]) {
      const rotto = structuredClone(cal)
      altera(rotto[0])
      assert.throws(() => prepara(rotto, impronta, m, true))
    }
    m.C.args.push('--heuristic')
    assert.throws(() => prepara(cal, impronta, m, true))
  }
  const p = processi()
  p[11]['C:nero'] = p[0].C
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
    if (x.concluse() <= 28) assert.equal(attese.size, 12)
    attese.values().next().value()
    await setImmediate()
  }
  await serie
  assert.equal(x.concluse(), 40)
  const bilan = simultaneita(piano, x.eventi, dati, {})
  assert.equal(bilan.ricambi, 28)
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

function trasporto(nome, attesi, nodi = 262144) {
  const sent = []
  return {
    sent, invio: () => 1,
    ready: options => sent.push([...options, 'isready'].join('\n')),
    search: q => {
      attesi.push({ ...q, nome })
      sent.push(q.position + '\nisready', q.go, 'isready')
      const move = q.ply % 2 ? 'g2g4' : 'd8h4'
      return { ns: 4, lines: [
        'info depth 1 score cp -31 nodes 32768 time 2 pv ' + move,
        'info depth 2 score cp -33 nodes 131072 time 3 pv ' + move,
        'info string total nodes ' + nodi
          + ' qnodes 0 time 4 tthits 0 ttbytes 125829120 peakbytes 0 mode PVS probes 0 researches 0 evaluations 1 decisions 2 open 0 questions 0 interrupted 0',
        'bestmove ' + move
      ] }
    }
  }
}

function nuova(r, flusso, ctx = contesto) {
  return { ...r, flusso, impronta, eseguibili: ctx.eseguibili, pesi: ctx.pesi,
    go: 'go nodes 262144', options: limiti.options, replies: [], tempi: [], inizio: dopo }
}
const motori = (visti, cal = piano, nodi) => Object.fromEntries(
  processiPerFlusso(cal).map(k => [k, trasporto(k, visti, nodi)]))

test('un nodo del budget mancante o di troppo blocca il turno senza salvataggio', async () => {
  for (const n of [262143, 262145]) {
    const g = nuova(piano[0], 1)
    const ref = ricostruisci(g, piano[0], contesto)
    await assert.rejects(esegui(g, ref, motori([], piano, n), 1, () => 10, nulla, attivo), /Arresto anticipato/)
    assert.equal(g.replies.length, 0)
  }
})

test('nei libri con numero dispari di semimosse il primo turno è del Nero', async () => {
  const mosse = [...piano[0].mosse, 'g2g4']
  const r = { ...piano[0], mosse, fen: startBoard(mosse).fen() }
  const g = nuova(r, 1)
  const ref = ricostruisci(g, r, contesto), visti = []
  await esegui(g, ref, motori(visti), 1, () => 10, nulla, attivo)
  assert.deepEqual(visti.map(q => q.nome), ['C:nero'])
  assert.equal(g.result, '0-1')
})

test('pausa a metà partita, ripresa portatile e interruzione dopo l’ultima mossa', async t => {
  const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto05-pausa-'))
  t.after(() => tmp.remove())
  const dir = tmp.path, out = join(dir, 'pubblico')
  const id = d => join(d, 'id', '0001.json.gz')
  const stato = d => join(d, 'stato.json.gz')
  assert.equal(esportaPausa({ area: dir, out }), null)
  const x = coda(piano)
  x.avvia(processi(), prima)
  const g = nuova(piano[0], 1)
  const ref = ricostruisci(g, piano[0], contesto), visti = []
  const stop = await esegui(g, ref, motori(visti), 1, () => 10, q => salva(id(dir), q), () => visti.length === 1)
  assert.equal(stop, null)
  x.pausa()
  salva(stato(dir), { contesto, eventi: x.eventi })
  assert.equal(recupero(dir, piano, contesto, () => true), null)
  assert.deepEqual(esportaPausa({ area: dir, out }), { concluse: 0, turni: 1 })
  const copia = join(dir, 'copia')
  assert.throws(() => ripristina(copia, out, { ...contesto, impronta: digest('diverso') }))
  ripristina(copia, out, contesto)
  assert.deepEqual(recupera(id(copia)), recupera(id(dir)))
  const dati = recupero(copia, piano, contesto, attivo)
  assert.equal(dati.partite.get(1).replies.length, 1)
  assert.equal(dati.x.attive.get(1), 1)
  dati.x.avvia(processi())
  salva(stato(copia), { contesto, eventi: dati.x.eventi })
  const r = dati.riprese.get(1)
  const alterato = structuredClone(dati.partite.get(1))
  alterato.replies[0].move = 'a1a1'
  assert.throws(() => ricostruisci(alterato, piano[0], contesto))
  const finita = await esegui(dati.partite.get(1), r, motori(visti), 2, () => 10, q => {
    salva(id(copia), q)
  }, attivo)
  assert.equal(finita.result, '0-1')
  assert.deepEqual(visti.map(q => q.nome), ['C', 'C:nero'])
  assert.deepEqual(visti.map(q => q.ply), [5, 6])
  assert.equal(visti[1].position, 'position startpos moves ' + [...piano[0].mosse, 'g2g4'].join(' '))
  ripristina(copia, out, contesto)
  const ripresa = recupero(copia, piano, contesto, attivo)
  assert.equal(ripresa.x.concluse(), 1)
  assert.equal(ripresa.x.eventi.at(-1).recupero, true)
  const rotto = recupera(id(copia))
  rotto.replies[0].go = 'go nodes 4096'
  salva(id(copia), rotto)
  assert.throws(() => recupero(copia, piano, contesto, attivo))
})

for (const calendario of [piano, doppio, selezione, finale]) {
  test(calendario.length + ' partite sintetiche con ricalcolo offline, PGN e registri', async t => {
    const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto05-archivio-'))
    t.after(() => tmp.remove())
    const out = tmp.path, modelli = modelliPer(calendario)
    const ctx = prepara(calendario, impronta, modelli, true)
    const x = coda(calendario), partite = new Map(), ricerche = new Map()
    x.avvia(processi(processiPerFlusso(calendario)), prima)
    let t0 = 10
    while (x.attive.size) {
      for (const [flusso, id] of [...x.attive].reverse()) {
        const r = calendario[id - 1], g = nuova(r, flusso, ctx)
        const ref = ricostruisci(g, r, ctx), m = motori([], calendario)
        let n = 0
        for (const p of Object.values(m)) p.invio = () => t0 + n * 10
        await esegui(g, ref, m, 1, () => t0 + (++n) * 10 + 5, nulla, attivo, ricerche)
        partite.set(id, g)
        x.registra(g, false)
      }
      t0 += 50
    }
    let n = 0
    assert.equal(verifica(out, calendario, ctx, x.eventi, partite, false, () => ++n === 2), null)
    const archivio = verifica(out, calendario, ctx, x.eventi, partite, false)
    assert.equal(archivio.length, calendario.length)
    assert.equal(archivio.at(-1).id, calendario.length)
    assert.deepEqual(archivio.at(-1).replies.map(q=>q.move), ['g2g4', 'd8h4'])
    const log = leggi(join(out, 'simultaneita.json'))
    assert.equal(log.massimoRicerche, 12)
    assert.equal(log.turni, 2 * calendario.length)
    assert.equal(log.riusi, calendario === finale ? 300 : calendario === selezione ? 32 : 0)
    assert.equal(log.ricambi, calendario.length - 12)
    const opzioni = { calendario, out, impronta, modelli, offline: true }
    assert.deepEqual(leggiPartite(out), archivio)
    assert.deepEqual(await torneo(opzioni), archivio)
    await assert.rejects(torneo({ ...opzioni, impronta: digest('altro') }))
    writeFileSync(join(out, 'uci', '0001.jsonl.gz'), 'log troncato')
    await assert.rejects(torneo(opzioni))
  })
}
