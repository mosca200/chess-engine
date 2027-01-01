import assert from 'node:assert/strict'
import { mkdtempDisposableSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { startBoard } from '../banco/partite.mjs'
import { leggi, recupera, salva, hash } from '../pilota/archivio.mjs'
import { esito } from './statistiche.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { segnali, valuta } from './ricerca.mjs'
import { leggiModello } from './modello.mjs'
import { ripristina } from '../auto02/partite.mjs'
import { esegui, nuovoConto, paga, ricostruisci } from './partite-turni.mjs'
import { digest, distribuisci } from '../auto01/coda.mjs'
import { coda, nomi, ripercorri, simultaneita } from './coda.mjs'
import { esportaPausa, limiti, prepara, recupero, rileggi, verifica } from './partite.mjs'

const prima = '2026-01-01T00:00:00.000Z', dopo = '2026-01-01T00:00:00.100Z'
const processi = () => Array.from({ length: 12 }, (_, i) =>
  Object.fromEntries(nomi.map((v, j) => [v, { pid: 10 * i + j + 1, avvioUTC: prima }])))
const attivo = () => false
const nulla = () => {}
const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto03-piano-'))
after(() => tmp.remove())

function ambiente(dir) {
  const file = join(dir, 'piano.json')
  writeFileSync(file, JSON.stringify({ eseguibili: { politica: digest('CPU sintetica') } }))
  const strato = Array(16).fill(Array(27).fill(0).join(' ')).join('\n')
  writeFileSync(join(dir, 'modello.txt'), 'ANDREA03 20 16 6 1\n' + strato + '\n0 0 0 0 0 0\n')
  return hash(file)
}
const impronta = ambiente(tmp.path)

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
      if (radici.size === 48) break
    }
    b.undo()
    if (radici.size === 48) break
  }
  assert.equal(radici.size, 48)
  const righe = []
  for (const [fen, mosse] of radici) {
    for (const avversario of ['C', 'H']) {
      for (const [bianco,nero] of [['A', avversario],[avversario,'A']]) {
        const i = righe.length, apertura = Math.floor(i / 4) + 1
        righe.push({ id: i + 1, apertura, coppia: Math.floor(i / 2) + 1, avversario, bianco, nero, mosse,
          fen, chiave: keys(fen).orbit, famiglia: 'gruppo' + apertura % 12 })
      }
    }
  }
  return righe
}
const calendario = inventa(), piano = calendario
const contesto = prepara(calendario, impronta, tmp.path)

test('48 radici, due coppie di partite a colori invertiti e tre motori distinti per flusso', () => {
  assert.deepEqual([limiti.flussi, limiti.nodes, limiti.ttMiB, limiti.threads, limiti.mode, limiti.ponder],
    [12, 262144, 120, 1, 'PVS', false])
  assert.equal(contesto.eseguibili.A, contesto.eseguibili.H)
  assert.equal(contesto.pesi.A, contesto.pesi.C)
  for (const altera of [r => r.id++, r => r.bianco = 'S', r => r.coppia++, r => r.fen = calendario[4].fen]) {
    const rotto = structuredClone(calendario)
    altera(rotto[0])
    assert.throws(() => prepara(rotto, impronta, tmp.path))
  }
  const p = processi()
  p[11].A = p[0].C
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

// Gli esempi non richiedono un modello addestrato. I livelli simulano due
// scelte uguali per arrestare la ricerca di H o diverse per estenderla.
const quota = 262144
function risposta(credito, a, nodes, stabile = false) {
  const prima = { depth: 1, nodes: 1000, move: 'a2a3' }
  const p = { depth: 2, nodes: Math.min(196608, nodes), move: stabile ? 'a2a3' : 'b2b3' }
  return { nodes, levels: [prima, p], traccia: {
    a, d: 2, n: p.nodes, credito, h: stabile ? 0 : credito >= quota ? 2 : 1
  } }
}

test('credito a zero, saldo esatto e limite massimo di visite anche su livello interrotto', () => {
  for (const tipo of ['A','H']) {
    const c = nuovoConto()
    assert.throws(() => paga(c, tipo, risposta(0, 2, 2 * quota)))
    paga(c, tipo, risposta(0, 0, quota / 2, true))
    paga(c, tipo, risposta(quota / 2, 0, quota / 2 + 1, true))
    assert.equal(c.credito, quota - 1)
    assert.throws(() => paga(c, tipo, risposta(quota - 1, 2, 2 * quota)))
    assert.throws(() => paga(c, tipo, risposta(quota, 2, 2 * quota)))
    paga(c, tipo, risposta(quota - 1, 1, quota))
    assert.equal(c.credito, quota - 1)
    const exact = nuovoConto()
    for (let i = 0; i < 2; i++) paga(exact, tipo, risposta(i * quota / 2, 0, quota / 2, true))
    assert.throws(() => paga(exact, tipo, risposta(quota, 2, 2 * quota + 1)))
    assert.throws(() => paga(exact, 'C', risposta(quota, 2, 2 * quota)))
    const v = paga(exact, tipo, risposta(quota, 2, 2 * quota))
    assert.equal(v.creditoPrima, quota)
    assert.equal(v.creditoDopo, 0)
    assert.equal(exact.spese, 3 * quota)
    assert.equal(exact.turni, 3)
    assert.throws(() => paga(exact, tipo, risposta(0, 1, quota - 1)))
  }
})

test('H usa il prefisso corretto, C non si ferma prima, nessuna estensione senza punto', () => {
  const c = nuovoConto()
  assert.throws(() => paga(c, 'H', risposta(0, 0, 65536, false)))
  assert.throws(() => paga(c, 'C', risposta(0, 0, 65536, true)))
  assert.throws(() => paga(c, 'A', risposta(0, 0, 65535, true)))
  paga(c, 'H', risposta(0, 0, 65536, true))
  const primo = { nodes: quota, levels: [{ depth: 1, nodes: 65536, move: 'a2a3' }],
    traccia: { d: 1, n: 65536, a: 1, h: 1, credito: c.credito } }
  paga(c, 'H', primo)
  assert.equal(c.credito, quota - 65536)
  const no = { nodes: quota, levels: [{ depth: 1, nodes: quota, move: 'a2a3' }],
    traccia: { d: 0, n: 0, a: 1, h: 1, credito: c.credito } }
  paga(c, 'H', no)
  assert.throws(() => paga(c, 'H', { ...no, traccia: { ...no.traccia, a: 0 } }))
})

const regole = { valuta, model: leggiModello(join(tmp.path,'modello.txt')) }
function trasporto(attesi, linea) {
  const sent = []
  return {
    sent, invio: () => 1,
    ready: options => sent.push([...options, 'isready'].join('\n')),
    search: q => {
      attesi.push(q)
      sent.push([...q.options, q.position, 'isready'].join('\n'), q.go, 'isready')
      const move = linea ? linea[q.ply - 3] : q.ply % 2 ? 'g2g4' : 'd8h4'
      const estendi = q.engine === 'H' && q.ply === 7
      const prima = estendi ? 'b1c3' : move
      const costo = q.engine === 'C' ? quota : estendi ? quota * 2 : quota / 2
      const extra = []
      if (q.engine !== 'C') {
        const credito = Number(q.options[0].split(' ')[1])
        const x = segnali([{ depth: 1, nodes: 32768, lower: -31, move: prima }, { depth: 2, nodes: quota / 2, lower: -33, move }])
        const s = q.engine === 'A' ? Array(6).fill(0) : null
        const a = estendi ? 2 : 0
        const t = { d: 2, n: quota / 2, credito, a, h: a, consiglio: a, x, s }
        extra.push('info string auto03 ' + JSON.stringify(t))
      }
      return { ns: 4, lines: [
        'info depth 1 score cp -31 nodes 32768 time 2 pv ' + prima,
        'info depth 2 score cp -33 nodes 131072 time 3 pv ' + move,
        ...extra,
        'info string total nodes ' + costo
          + ' qnodes 0 time 4 tthits 0 ttbytes 125829120 peakbytes 0 mode PVS probes 0 researches 0 evaluations 1 decisions 2 open 0 questions 0 interrupted 0',
        'bestmove ' + move
      ] }
    }
  }
}

function nuova(r, flusso) {
  return { ...r, flusso, impronta, eseguibili: contesto.eseguibili, pesi: contesto.pesi, modello: contesto.modello,
    go: 'go nodes 262144', options: limiti.options, replies: [], tempi: [], inizio: dopo }
}
const motori = (visti, linea) => Object.fromEntries(nomi.map(k => [k, trasporto(visti, linea)]))

test('due risparmi finanziano una sola estensione dopo la ripresa, saldo separato e reset', async () => {
  const mosse = ['e2e4', 'e7e5'], linea = ['g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3']
  const r = { ...piano[3], mosse, fen: startBoard(mosse).fen() }
  const g = nuova(r, 1), visti = []
  const stato = () => ricostruisci(g, r, contesto, regole)
  const eseguiFino = (n, sessione) => esegui(g, stato(), motori(visti, linea), sessione,
    () => 10, nulla, () => visti.length === n)
  await eseguiFino(4, 1)
  assert.equal(stato().conti.H.credito, quota)
  assert.equal(stato().conti.A.credito, quota)
  await eseguiFino(5, 2)
  assert.deepEqual(visti.map(q => q.options[0]),
    ['credito 0','credito 0','credito 131072','credito 131072','credito 262144'])
  assert.deepEqual(stato().conti.H, { turni: 3, spese: 3 * quota, credito: 0 })
  assert.equal(stato().conti.A.credito, quota)
  assert.equal(ricostruisci(nuova(r, 1), r, contesto, regole).conti.A.credito, 0)
  assert.equal(g.replies.at(-1).nodi, 2 * quota)
  assert.equal(g.replies.at(-1).traccia.a, 2)
  g.replies.at(-1).creditoPrima--
  assert.throws(stato)
})

test('pausa a metà partita, ripresa portatile e interruzione dopo l’ultima mossa', async t => {
  const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto03-pausa-'))
  t.after(() => tmp.remove())
  const area = tmp.path, out = join(area, 'pubblico')
  const dir = join(area, 'partite'), id = d => join(d, 'id', '0001.json.gz')
  const stato = d => join(d, 'stato.json.gz')
  assert.equal(esportaPausa({ area, out }), null)
  const x = coda(piano)
  x.avvia(processi(), prima)
  const g = nuova(piano[0], 1)
  const ref = ricostruisci(g, piano[0], contesto, regole), visti = []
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
  const dati = recupero(copia, piano, contesto, attivo, regole)
  assert.equal(dati.partite.get(1).replies.length, 1)
  assert.equal(dati.x.attive.get(1), 1)
  dati.x.avvia(processi())
  salva(stato(copia), { contesto, eventi: dati.x.eventi })
  const r = dati.riprese.get(1)
  assert.equal(r.conti.A.credito, quota / 2)
  assert.equal(r.conti.C.credito, 0)
  assert.deepEqual(visti[0].options, ['credito 0'])
  const alterato = structuredClone(dati.partite.get(1))
  alterato.replies[0].creditoDopo++
  assert.throws(() => ricostruisci(alterato, piano[0], contesto, regole))
  const finita = await esegui(dati.partite.get(1), r, motori(visti), 2, () => 10, q => {
    salva(id(copia), q)
  }, attivo)
  assert.equal(finita.result, '0-1')
  assert.deepEqual(visti[1].options, [])
  assert.equal(r.conti.A.credito, quota / 2)
  assert.equal(r.conti.C.credito, 0)
  assert.deepEqual(visti.map(q => q.ply), [5, 6])
  assert.equal(visti[1].position, 'position startpos moves ' + [...piano[0].mosse, 'g2g4'].join(' '))
  ripristina(copia, join(out, 'partite'), contesto)
  const ripresa = recupero(copia, piano, contesto, attivo, regole)
  assert.equal(ripresa.x.concluse(), 1)
  assert.equal(ripresa.x.eventi.at(-1).recupero, true)
  const rotto = recupera(id(copia))
  rotto.replies[0].go = 'go nodes 4096'
  salva(id(copia), rotto)
  assert.throws(() => recupero(copia, piano, contesto, attivo, regole))
})

test('sei lotti simulati, arresto in verifica, archivio, PGN e controllo offline', async t => {
  const tmp = mkdtempDisposableSync(join(tmpdir(), 'auto03-archivio-'))
  t.after(() => tmp.remove())
  const out = tmp.path, dir = join(out, 'partite')
  assert.equal(ambiente(out), impronta)
  const x = coda(piano), partite = new Map()
  x.avvia(processi(), prima)
  let t0 = 10
  while (x.attive.size) {
    for (const [flusso, id] of [...x.attive].reverse()) {
      const r = piano[id - 1], g = nuova(r, flusso)
      const ref = ricostruisci(g, r, contesto, regole), m = motori([])
      let n = 0
      for (const p of Object.values(m)) p.invio = () => t0 + n * 10
      await esegui(g, ref, m, 1, () => t0 + (++n) * 10 + 5, nulla, attivo)
      partite.set(id, g)
      x.registra(g, false)
    }
    t0 += 50
  }
  let n = 0
  assert.equal(verifica(dir, piano, contesto, x.eventi, partite, false, regole, () => ++n === 3), null)
  const archivio = verifica(dir, piano, contesto, x.eventi, partite, false, regole)
  assert.equal(archivio.length, 192)
  assert.equal(archivio[191].id, 192)
  assert.deepEqual(archivio[191].replies.map(q=>q.move), ['g2g4', 'd8h4'])
  const log = leggi(join(dir, 'simultaneita.json'))
  assert.equal(log.massimoRicerche, 12)
  assert.equal(log.turni, 384)
  assert.equal(log.ricambi, 180)
  const verificaOffline = rileggi({ calendario, out, impronta, model: regole.model })
  assert.deepEqual(verificaOffline, archivio)
  const esiti = esito(verificaOffline)
  assert.equal(esiti.C.punti, 48)
  assert.equal(esiti.H.punti, 48)
  assert.equal(esiti.candidato, false)
  assert.equal(esiti.uso.A.arresti, 192)
  assert.equal(esiti.uso.A.creditoInutilizzato, 192 * quota / 2)
  assert.equal(esiti.uso.H.creditoInutilizzato, 96 * quota / 2)
  assert.equal(esiti.uso.C.creditoInutilizzato, 0)
  assert.throws(() => rileggi({ calendario, out, impronta: digest('altro'), model: regole.model }))
  writeFileSync(join(dir, 'uci', '0001.jsonl.gz'), 'log troncato')
  assert.throws(() => rileggi({ calendario, out, impronta, model: regole.model }))
})
