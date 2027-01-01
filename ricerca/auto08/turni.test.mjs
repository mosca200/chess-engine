import assert from 'node:assert/strict'
import { hrtime } from 'node:process'
import { setImmediate } from 'node:timers/promises'
import test from 'node:test'
import { startBoard } from '../banco/partite.mjs'
import { hash } from '../pilota/archivio.mjs'
import { digest } from '../auto01/coda.mjs'
import { apri } from '../auto01/partite.mjs'
import { leggiModello } from '../auto03/modello.mjs'
import { motore, segnali } from '../auto03/ricerca.mjs'
import { chiave, esegui, indicizza, nuovo, ricostruisci } from './turni.mjs'

const quota = 262144
const model = { prezzo: 1, righe: Array(16).fill(Array(27).fill(0)), finale: [0,1,0,0,0,0] }
const regole = { model, verifica, decidi: async (...args) => verifica(...args) }
const c = { impronta: digest('test'), calendario: digest('fase'), eseguibili: { C: digest('C'), A: digest('A') },
  pesi: digest('pesi'), modello: digest(model), strategie: {
    x: 'ASCAA', y: 'C', alias: 'C', s: 'S'
  } }
const nulla = () => {}
const attivo = () => false
const matto = ['g2g4','d8h4']

// La sola sequenza del test è indicizzata dal contatore di mosse nella FEN.
function verifica(albero, fen) {
  return albero[(Number(fen.split(' ').at(-1)) - 2) % albero.length]
}

function riga(id = 1, bianco = 'x', nero = 'y', mosse = ['f2f3','e7e5']) {
  return { id, bianco, nero, mosse, fen: startBoard(mosse).fen(), famiglia: 'test', apertura: 1 }
}

function sintetica(q, move) {
  const { tipo, creditoPrima: credito } = q
  const lines = [], soglia = tipo === 'S'
  const levels = [1,2].map(depth => ({ depth, move, lower: -31, nodes: depth * 65536 }))
  for (const { depth, nodes } of levels) {
    if (soglia) lines.push('info string interval depth ' + depth + ' lower -31 upper 0')
    lines.push('info depth ' + depth + ' score cp -31' + (soglia ? ' lowerbound' : '') +
      ' nodes ' + nodes + ' time 1 pv ' + move)
  }
  let costo = quota
  if (tipo === 'A') {
    const a = credito >= quota ? 2 : 0
    const t = { d: 1, n: 65536, credito, a, h: 1, consiglio: a, x: segnali(levels), s: model.finale }
    if (!a) lines.length = 1
    lines.push('info string auto03 ' + JSON.stringify(t))
    costo = a ? quota * 2 : 65536
  }
  const profondita = costo < quota ? 1 : 2
  lines.push('info string total nodes ' + costo + ' qnodes 0 time 5 tthits 0 ttbytes 125829120 peakbytes 0 mode ' +
    (soglia ? 'SogliaConferma' : 'PVS') + ' probes 0 researches 0 evaluations 1 decisions ' + profondita +
    ' open ' + (soglia ? 2 : 0) + ' questions 0 interrupted 0', 'bestmove ' + move)
  return { lines, ns: 4 }
}

function banco(linea = matto, modifica = nulla) {
  let tempo = 0
  const visti = [], timer = () => tempo += 10
  function istanza(nome) {
    const sent = []
    let invio
    return { sent, invio: () => invio, search: async q => {
      visti.push([nome, q])
      invio = timer()
      sent.push([...q.options, q.position, 'isready'].join('\n'), q.go, 'isready')
      const raw = sintetica(q, linea[q.ply - 3])
      modifica(raw, sent)
      return raw
    } }
  }
  return { timer, visti, motori: { A: istanza('A'), C: istanza('C') } }
}

test('saldo personale da zero, passaggi A S C A, reinvestimento dopo ripresa e nessun duplicato', async () => {
  const r = riga()
  let g = nuovo(r, 1, c)
  const { motori, timer, visti } = banco(['a2a3','b8c6','b2b3','a7a6','c2c3','b7b6','d2d3','g8f6','e2e3'])
  const stato = () => ricostruisci(g, r, c, regole)
  const fino = (n, sessione) => esegui(g, stato(), motori, sessione, timer, nulla, () => visti.length === n,
    indicizza(new Map([[g.id, g]])))
  assert.equal(await fino(8, 1), null)
  g = JSON.parse(JSON.stringify(g))
  assert.equal(stato().conti.x.credito, 393216)
  assert.equal(stato().conti.y.credito, 0)
  assert.equal(await fino(9, 2), null)
  assert.deepEqual(visti.map(([m,q]) => m + q.tipo), ['AA','CC','CS','CC','CC','CC','AA','CC','AA'])
  assert.deepEqual(visti.map(([,q]) => q.ply), [3,4,5,6,7,8,9,10,11])
  for (const [m,q] of visti) {
    assert.equal(q.go, 'go nodes 262144')
    assert.deepEqual(q.options, ['ucinewgame', 'setoption name SearchMode value ' +
      (q.tipo === 'S' ? 'SogliaConferma' : 'PVS'), 'setoption name TraceQuestions value false',
      'setoption name ReuseDefense value false', 'setoption name ProfileSearch value Off',
      ...(m === 'A' ? ['credito ' + q.creditoPrima] : [])])
  }
  assert.deepEqual(g.replies.filter(q => q.engine === 'x').map(q => q.creditoPrima), [0,196608,196608,196608,393216])
  assert.equal(g.replies.at(-1).nodi, 524288)
  assert.deepEqual(stato().conti.x, { credito: 131072, turni: 5, spese: 5 * quota - 131072 })
  assert.equal(ricostruisci(nuovo(r,1,c), r, c, regole).conti.x.credito, 0)
  g.replies[0].traccia.x[0]++
  assert.throws(stato)
})

test('salvataggio terminale, PGN e convalida offline senza selettore C++', async () => {
  const r = riga(), g = nuovo(r, 1, c)
  const { motori, timer } = banco()
  await esegui(g, ricostruisci(g,r,c,regole), motori, 1, timer, nulla, attivo)
  const replay = h => ricostruisci(h, r, c, { model, verifica })
  assert.equal(g.result, '0-1')
  assert.equal(g.reason, 'matto')
  assert.match(g.pgn, /Qh4# 0-1/)
  assert.equal(replay(g).ref.board.fen(), g.final)
  for (const altera of [
    h => h.replies[0].creditoDopo++, h => h.replies[1].creditoPrima++,
    h => h.replies[0].nodi++, h => h.replies[0].tipo = 'C',
    h => h.replies[0].lines[1] = h.replies[0].lines[1].replace('"credito":0','"credito":1'),
    h => h.replies[0].position += ' e2e4', h => h.replies[1].options.pop(),
    h => h.replies[1].lines[0] = h.replies[1].lines[0].replace('d8h4','e2e5'),
    h => h.pgn += ' *', h => h.final = r.fen, h => h.reason = 'stallo', h => delete h.result,
    h => { h.replies.push(h.replies[0]); h.tempi.push(h.tempi[0]) }
  ]) {
    const h = structuredClone(g)
    altera(h)
    assert.throws(() => replay(h))
  }
})

test('triplice ripetizione, storia del libro compresa', async () => {
  const r = riga(1, 's'), g = nuovo(r, 1, c)
  const giro = ['g1h3','g8f6','h3g1','f6g8']
  const { motori, timer } = banco([...giro, ...giro])
  await esegui(g, ricostruisci(g,r,c,regole), motori, 1, timer, nulla, attivo)
  assert.equal(g.reason, 'reclamo per triplice ripetizione')
  assert.equal(g.replies.length, 8)
  ricostruisci(g, r, c, regole)
})

test('riuso simultaneo solo con la stessa politica, verifica della fonte e ripresa', async () => {
  const partite = new Map(), indice = new Map(), { motori, timer, visti } = banco()
  async function partita(r, sessione = 1, cache = indice) {
    const g = nuovo(r, r.id, c)
    const b = r.id === 1 ? motori : {}
    await esegui(g, ricostruisci(g,r,c,regole), b, sessione, timer, nulla, attivo, cache)
    partite.set(g.id, g)
    return g
  }
  const [g,h] = await Promise.all([partita(riga(1)), partita(riga(2,'x','alias'))])
  const z = await partita(riga(3), 2, indicizza(partite))
  assert.equal(visti.length, 2)
  assert.equal(indicizza(partite).size, 2)
  for (const p of [h,z]) for (const t of p.tempi) {
    assert.equal(t[3], 1)
    assert.equal(t[1], t[2])
  }
  const q = g.replies[0], k = chiave(g,q)
  for (const campo of ['tipo','creditoPrima','position','fen','options','go','timeoutMs','politica'])
    assert.notEqual(chiave(g,{ ...q, [campo]: 'alterato' }), k)
  for (const campo of ['impronta','eseguibili','pesi','modello','calendario','contesto'])
    assert.notEqual(chiave({ ...g, [campo]: 'alterato' },q), k)
  for (const modifica of [
    p => p.tempi[0][3] = 3, p => p.tempi[0] = [1,1,1,1], p => p.tempi[0] = [1,1,20],
    p => p.replies[0].ns++, p => p.replies[0].lines.pop(), p => p.replies[0].creditoPrima++
  ]) {
    const copia = structuredClone(partite)
    modifica(copia.get(2))
    assert.throws(() => indicizza(copia))
  }
})

test('una fonte non salvata blocca anche i consumatori senza produrre un risultato', async () => {
  const cache = new Map(), { motori, timer, visti } = banco()
  const salvataggi = []
  async function salva(g) {
    await setImmediate()
    salvataggi.push(g.id)
    throw Error('guasto in scrittura')
  }
  const prove = [riga(1),riga(2)].map(r => {
    const g = nuovo(r, r.id, c)
    return esegui(g, ricostruisci(g,r,c,regole), motori, 1, timer, salva, attivo, cache)
  })
  for (const prova of await Promise.allSettled(prove)) {
    assert.equal(prova.status, 'rejected')
    assert.match(prova.reason.message, /guasto in scrittura/)
    assert.equal(prova.reason.partita.result, undefined)
  }
  assert.deepEqual(salvataggi, [1])
  assert.equal(visti.length, 1)
})

test('nessun go su scelta divergente, nessuna vittoria tecnica su protocollo errato o credito insufficiente', async () => {
  const r = riga()
  for (const modifica of [
    (raw, sent) => sent.push('go depth 4'),
    raw => raw.lines[1] = raw.lines[1].replace('"a":0','"a":2'),
    raw => raw.lines[2] = raw.lines[2].replace('mode PVS','mode SogliaConferma'),
    raw => raw.lines[2] = raw.lines[2].replace('nodes 65536','nodes 524288')
  ]) {
    const { motori, timer } = banco(matto, modifica), g = nuovo(r,1,c)
    await assert.rejects(esegui(g,ricostruisci(g,r,c,regole),motori,1,timer,nulla,attivo))
    assert.equal(g.result, undefined)
    assert.equal(g.replies.length, 0)
  }
  const { motori, timer, visti } = banco(), g = nuovo(r,1,c)
  const stato = ricostruisci(g,r,c,{ ...regole, decidi: async () => 'S' })
  await assert.rejects(esegui(g,stato,motori,1,timer,nulla,attivo), /Scelta diversa/)
  assert.equal(visti.length, 0)
})

// Prova funzionale facoltativa con i binari locali. Nessun calendario,
// partita di selezione, statistica o file generato dall'esperimento.
test('interprete C++ e due processi UCI reali su storia sintetica, passaggi S C S e A S A', {
  skip: process.env.ANDREA_AUTO08_UCI !== '1'
}, async t => {
  const alberi = await import('./alberi.mjs')
  const interprete = await alberi.apri()
  t.after(() => interprete.close())
  const mosse = ('h2h3 a7a6 a2a3 h7h6 b2b3 g7g6 g2g3 b7b6 c2c3 f7f6 f2f3 c7c6 d2d3 e7e6 e2e3 d7d6 ' +
    'g1e2 g8e7').split(' ')
  const r = riga(1, 'x', 'y', mosse)
  const strategie = { x: ['semimosse',20,'S','A'], y: ['semimosse',20,'C','S'] }
  const C = motore('C'), A = motore('A')
  const info = { ...c, strategie, eseguibili: { C: hash(C.exe), A: hash(A.exe) },
    pesi: hash(C.args[1]), modello: hash(A.args[3]) }
  const controlli = { verifica: alberi.decidi, decidi: interprete.decidi, model: leggiModello(A.args[3]) }
  const inizio = hrtime.bigint(), timer = () => Number(hrtime.bigint() - inizio)
  const motori = {}
  for (const [k,v] of Object.entries({ C,A })) {
    motori[k] = await apri(v, timer)
    t.after(() => motori[k].close())
  }
  const g = nuovo(r,1,info), stato = ricostruisci(g,r,info,controlli)
  await esegui(g,stato,motori,1,timer,nulla,() => g.replies.length === 7)
  assert.deepEqual(g.replies.map(q => q.tipo), ['S','C','S','S','A','S','A'])
  ricostruisci(JSON.parse(JSON.stringify(g)),r,info,controlli)
  assert.equal(indicizza(new Map([[g.id,g]])).size, 7)
})
