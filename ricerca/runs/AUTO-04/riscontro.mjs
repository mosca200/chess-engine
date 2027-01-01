// Ricalcolo separato sui file pubblicati. Nessun motore, modulo del progetto
// o parametro in ingresso. Il JSON su stdout è emesso solo dopo i controlli.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'

const file = nome => join(import.meta.dirname, nome)
const leggi = nome => readFileSync(file(nome))
const sha = x => createHash('sha256').update(x).digest('hex')
const digest = x => sha(JSON.stringify(x))
const testo = nome => gunzipSync(leggi(nome)).toString()
const json = nome => JSON.parse(nome.endsWith('.gz') ? testo(nome) : leggi(nome))
const righe = nome => testo(nome).trimEnd().split('\n').map(r => JSON.parse(r))
function registro(nome) {
  const t = testo(nome)
  assert.equal(t.slice(0, 65), sha(t.slice(65)) + '\n')
  return JSON.parse(t.slice(65))
}
const quota = 262144
const fondo = 2097152
const piano = json('piano.json'), impronta = sha(leggi('piano.json'))
const { eseguibili } = piano
assert.deepEqual([piano.quota, piano.figlio, piano.flussi, piano.costo, piano.semi.bootstrap, piano.repliche],
  [quota, fondo, 12, 60, 14081, 10000])
assert.equal(eseguibili.pesi, sha(leggi('../P03-01/C.pesi')))
const serie = ['G2-C', 'G1-C', 'G2-G1', 'G1-R1', 'G2-R2']
const firme = { C: eseguibili.pesi }
const fasi = {}, generazioni = [], radici = new Set(), famiglie = new Map(), studi = new Map()
const calendarioBase = json('aperture.json').fasi

// Dalla riga del totale si contano tutte le visite, anche quelle che non
// hanno prodotto una decisione. La traccia a nodi pari ignora i tempi.
function uci(q, storia, limite) {
  assert.equal(q.go, 'go nodes ' + limite)
  assert.equal(q.position, 'position startpos' + (storia.length ? ' moves ' + storia.join(' ') : ''))
  assert(Number.isSafeInteger(q.ns) && q.ns > 0)
  const { lines } = q
  const contatori = lines.at(-2).split(' ')
  assert.deepEqual(contatori.slice(0, 4), ['info', 'string', 'total', 'nodes'])
  const campo = k => contatori[contatori.indexOf(k) + 1]
  assert.equal(campo('mode'), 'PVS')
  assert.equal(+campo('ttbytes'), 120 * 1024 * 1024)
  const nodi = +campo('nodes')
  const livelli = []
  let precedente = 0
  for (const r of lines) {
    if (!r.startsWith('info depth ')) continue
    const a = r.split(' '), n = +a[a.indexOf('nodes') + 1]
    assert.equal(+a[2], livelli.length + 1)
    assert(n > precedente && n <= nodi)
    precedente = n
    const v = +a[5]
    assert.equal(a[3], 'score')
    const cp = a[4] === 'mate' ? (v > 0 ? 30001 : -30000) - 2 * v : v
    livelli.push([a.at(-1), cp, n])
  }
  assert.equal(livelli.length, +campo('decisions'))
  assert(nodi === limite || (nodi > 0 && nodi < limite && livelli.length === 128))
  const mossa = lines.at(-1).match(/^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)$/)[1]
  if (livelli.length) assert.equal(mossa, livelli.at(-1)[0])
  return { mossa, nodi, livelli }
}

// Controllo dell'allineamento del testo PGN con il libro e le mosse UCI.
// La verifica scacchistica integrale è separata e usa l'arbitro del progetto.
function pgn(s, r, mosse) {
  const tag = Object.fromEntries([...s.matchAll(/^\[(\w+) "([^"]+)"\]$/gm)].map(m => [m[1], m[2]]))
  assert.deepEqual([+tag.Round, tag.White, tag.Black, tag.Event],
    [r.id, r.bianco, r.nero, 'PVS go nodes 262144'])
  const san = s.slice(s.indexOf('\n\n')).replace(/\d+\./g, '').trim().split(/\s+/)
  assert.equal(san.pop(), tag.Result)
  assert(['1-0', '0-1', '1/2-1/2'].includes(tag.Result))
  assert.equal(tag.Result !== '1/2-1/2', tag.Termination === 'matto')
  assert.equal(san.length, mosse.length)
  for (const [j, m] of mosse.entries()) {
    const t = san[j].replace(/[+#]$/, '')
    if (t === 'O-O' || t === 'O-O-O') {
      const n = j % 2 ? '8' : '1'
      assert.equal(m, 'e' + n + (t === 'O-O' ? 'g' : 'c') + n)
    } else assert(t.endsWith(m.slice(2, 4) + (m[4] ? '=' + m[4].toUpperCase() : '')))
  }
  return tag
}

function bilancio(giochi) {
  const [vinte, patte, perse] = [2, 1, 0].map(p => giochi.filter(g => g.p === p).length)
  const n = giochi.length, punti = vinte + patte / 2
  assert.equal(vinte + patte + perse, n)
  return { n, vinte, patte, perse, punti, percentuale: 100 * punti / n }
}
function fase(nome, n, confronti) {
  const d = nome + '/', dati = json(d + 'calendario.json'), { calendario } = dati
  const sim = json(d + 'simultaneita.json')
  assert.deepEqual([calendario.length, sim.partite, sim.anomalie, dati.intersezioni], [n, n, 0, 0])
  assert.equal(sim.contesto.impronta, impronta)
  assert.equal(sim.contesto.calendario, digest(calendario))
  const { mode, threads, nodes, ttMiB, ponder } = sim.contesto.limiti
  assert.deepEqual([mode, threads, nodes, ttMiB, ponder], ['PVS', 1, quota, 120, false])
  const pgns = testo(d + 'partite.pgn.gz').trim().split(/\n\n(?=\[Event )/)
  assert.equal(pgns.length, n)
  const prenotati = new Map(), chiusi = new Map(), estremi = new Map()
  let picco = 0, ricambi = 0
  for (const e of righe(d + 'eventi.jsonl.gz')) {
    if (e.tipo === 'avvio') {
      const pid = e.processi.flatMap(v => Object.values(v).map(p => p.pid))
      assert.equal(new Set(pid).size, pid.length)
      assert.equal(pid.length, n === 48 ? 24 : 60)
      for (const [k, id] of Object.entries(e.attive)) {
        if (prenotati.has(+k)) assert.equal(prenotati.get(+k), id)
        prenotati.set(+k, id)
      }
      picco = Math.max(picco, prenotati.size)
    } else if (e.tipo === 'chiusura') {
      assert(!chiusi.has(e.id))
      assert.equal(prenotati.get(e.flusso), e.id)
      chiusi.set(e.id, e.digest)
      prenotati.delete(e.flusso)
      if (e.nuova != null) {
        prenotati.set(e.flusso, e.nuova)
        ricambi++
      }
      if (!e.stop) assert.equal(prenotati.size, Math.min(12, n - chiusi.size))
    } else assert.equal(e.tipo, 'pausa')
  }
  assert.deepEqual([chiusi.size, prenotati.size, picco, ricambi], [n, 0, 12, sim.ricambi])
  const giochi = [], linee = new Map(), esiti = {}, limiti = []
  let turni = 0, nodi = 0
  for (const f of readdirSync(file(d + 'uci')).filter(x => x.endsWith('.jsonl.gz')).sort()) {
    for (const g of righe(d + 'uci/' + f)) {
      const r = calendario[giochi.length]
      assert.equal(g.id, giochi.length + 1)
      assert.equal(digest(g), chiusi.get(g.id))
      for (const [k, v] of Object.entries(r)) assert.deepEqual(g[k], v)
      for (const k of [r.bianco, r.nero]) {
        assert.equal(g.eseguibili[k], k === 'C' ? eseguibili.C : eseguibili.politica)
        assert.equal(g.pesi[k], firme[k])
      }
      assert.equal(g.impronta, impronta)
      assert.equal(g.pgn, pgns[g.id - 1])
      assert.equal(g.tempi.length, g.replies.length)
      const mosse = [...r.mosse]
      for (const [j, q] of g.replies.entries()) {
        const [sessione, a, b] = g.tempi[j]
        assert.equal(q.engine, mosse.length % 2 ? r.nero : r.bianco)
        assert.equal(q.ply, mosse.length + 1)
        const v = uci(q, mosse, quota)
        assert.equal(q.move, v.mossa)
        if (v.nodi < quota) limiti.push({ id: g.id, ply: q.ply, nodi: v.nodi })
        mosse.push(q.move)
        nodi += v.nodi
        turni++
        assert(b - a >= q.ns)
        if (!estremi.has(sessione)) estremi.set(sessione, [])
        if (b - q.ns < a + q.ns) estremi.get(sessione).push([b - q.ns, g.flusso], [a + q.ns, -g.flusso])
      }
      if (nome.startsWith('studio')) studi.set(g.id, mosse)
      const { Result: risultato, Termination: fine } = pgn(g.pgn, r, mosse)
      assert.equal(g.result, risultato)
      assert.equal(g.reason, fine)
      esiti[fine] = 1 + (esiti[fine] ?? 0)
      const { apertura, famiglia, confronto } = r
      const [a, b] = confronto.split('-')
      assert(confronti.includes(confronto))
      assert.deepEqual([a, b].sort(), [r.bianco, r.nero].sort())
      const p = risultato === '1/2-1/2' ? 1 : Number((risultato === '1-0') === (a === r.bianco)) * 2
      giochi.push({ famiglia, confronto, p })
      if (!linee.has(apertura)) {
        const pref = calendarioBase[nome], prima = pref.righe[apertura - 1]
        const cambio = dati.sostituzioni.find(t => t.apertura === apertura)
        const linea = cambio ? pref.riserve[cambio.riserva - 1] : prima
        assert.equal(prima.famiglia, famiglia)
        assert.deepEqual(linea.mosse, r.mosse)
        assert.equal(linea.chiave, r.chiave)
        assert(!radici.has(r.chiave))
        radici.add(r.chiave)
        linee.set(apertura, { chiave: r.chiave, colori: new Set() })
      }
      const l = linee.get(apertura)
      assert.equal(l.chiave, r.chiave)
      l.colori.add(r.bianco + '-' + r.nero)
    }
  }
  assert.equal(giochi.length, n)
  assert.equal(linee.size, n === 96 ? 12 : 48)
  for (const l of linee.values()) for (const k of confronti) {
    assert(l.colori.has(k) && l.colori.has(k.split('-').reverse().join('-')))
  }
  let nsDodici = 0, massimo = 0
  for (const punti of estremi.values()) {
    const attivi = new Set()
    let prec = 0
    for (const [t, k] of punti.sort((a,b) => a[0] - b[0] || a[1] - b[1])) {
      if (attivi.size === 12) nsDodici += t - prec
      prec = t
      if (k > 0) { assert(!attivi.has(k)); attivi.add(k) }
      else assert(attivi.delete(-k))
      massimo = Math.max(massimo, attivi.size)
    }
    assert.equal(attivi.size, 0)
  }
  assert(nsDodici > 0 && massimo === 12)
  assert.deepEqual([turni, picco, massimo, nsDodici], [sim.turni, sim.massimoPartite, sim.massimoRicerche, sim.nsDodici])
  const punteggi = {}
  for (const k of confronti) {
    const tag = nome.startsWith('studio') ? 'Bianco' : k
    const rr = giochi.filter(g => g.confronto === k)
    punteggi[tag] = bilancio(rr)
    if (nome === 'finale') for (const [fam, gruppo] of Map.groupBy(rr, g => g.famiglia)) {
      assert.equal(gruppo.length, 8)
      if (!famiglie.has(fam)) famiglie.set(fam, {})
      famiglie.get(fam)[k] = bilancio(gruppo)
    }
  }
  fasi[nome] = { partite: n, turni, nodi, limiti, ricambi, picco, massimo, nsDodici, esiti, punteggi }
  return punteggi
}

// Raccoglie i conti di addestramento dai dialoghi dei figli. Le proposte
// possono richiedere la stessa storia, ma la sua rianalisi fisica è unica.
const genealogia = json('genealogia.json'), costoProgramma = json('storie-costo.json')
function storia(id) {
  const [partita, ply] = id.split('/').map(Number)
  const mosse = studi.get(partita)
  assert(ply >= 1 && ply <= mosse.length)
  return [mosse.slice(0, ply - 1), mosse[ply - 1]]
}
for (const i of [1, 2]) {
  const d = 'gen' + i + '/', padre = i === 1 ? 'C' : 'G1'
  fase('studio' + i, 48, [padre + '-' + padre])
  if (i === 1) for (const t of costoProgramma) assert.deepEqual(t.storia, storia(t.id)[0])
  const h = json(d + 'ipotesi.json'), rad = json(d + 'radici.json.gz')
  const dialoghi = registro(d + 'dialoghi.gz'), analisi = json(d + 'confronti.json.gz')
  const richieste = new Map(), nomi = []
  assert.equal(h.genitore, padre)
  assert.equal(h.proposte.length, 4)
  for (const x of h.proposte) {
    const k = x.nome
    nomi.push(k)
    const rete = leggi(k + '/rete.bin'), training = json(k + '/training.json')
    firme[k] = sha(rete)
    assert.equal(firme[k], training.sha256)
    assert.equal(training.genitore, i === 1 ? null : firme[padre])
    assert.deepEqual([training.n, training.passi, training.seme], [h.n + 192, 320, x.semeTraining])
    assert.equal(training.parita.erroreMassimoCp, 0)
    assert(training.parita.rispettoGenitore > 0 && training.parita.cambi > 0)
    assert.match(training.ambiente.gpu, /RTX 3090/)
    assert.equal(rete.length, 8 + 2 * (783 * 8 + 9))
    assert.equal(rete.subarray(0, 8).toString(), 'ANDNET01')
    assert.equal(x.scelte.length, 96)
    assert.equal(new Set(x.scelte).size, 96)
    for (const id of x.scelte) {
      if (!richieste.has(id)) richieste.set(id, [])
      richieste.get(id).push(k)
    }
  }
  assert.equal(new Set(nomi.map(k => firme[k])).size, 4)
  for (const j of [1, 2]) {
    const semi = h.proposte.filter(x => x.nome.endsWith(String(j))).map(x => x.semeTraining)
    assert.deepEqual(semi, [14040 + 100 * i + j - 1, 14040 + 100 * i + j - 1])
  }
  assert.deepEqual([rad.length, analisi.length, dialoghi.length], Array(3).fill(richieste.size))
  const chiave = digest([impronta, rad]), viste = new Set()
  let nodi = 0, terminali = 0, addebitati = 0, figli = 0
  for (const [j, r] of rad.entries()) {
    const q = dialoghi[j], a = analisi[j]
    assert.equal(q.chiave, chiave)
    assert.deepEqual([q.indice, a.id, q.risposte.length, r.mosse.length], [j, r.id, 2, 2])
    assert(!viste.has(r.id))
    viste.add(r.id)
    assert.deepEqual(r.richieste, richieste.get(r.id))
    assert.notEqual(r.mosse[0], r.mosse[1])
    assert.deepEqual([r.storia, r.mosse[0]], storia(r.id))
    for (const [l, raw] of q.risposte.entries()) {
      const f = a.figli[l]
      figli += r.richieste.length
      if (raw === null) {
        assert(f.prova && f.nodi === 0)
        terminali++
      } else {
        const v = uci(raw, [...r.storia, r.mosse[l]], fondo)
        assert.deepEqual([v.nodi, v.mossa], [f.nodi, f.risposta])
        nodi += v.nodi
        addebitati += v.nodi * r.richieste.length
      }
    }
  }
  assert.equal(figli, 768)
  const punteggi = fase('verifica' + i, 96, nomi.map(k => k + '-' + padre))
  const sel = json(d + 'selezione.json'), albero = genealogia[i - 1]
  assert.deepEqual([albero.genitore, albero.base], [padre, firme[padre]])
  const punti = k => punteggi[k + '-' + padre].punti
  const errore = k => sel.prove.find(p => p.nome === k).errore.media
  for (const k of nomi) {
    const p = sel.prove.find(r => r.nome === k)
    for (const [x, v] of Object.entries(punteggi[k + '-' + padre])) assert.equal(p[x], v)
  }
  // Lo spareggio usa l'errore comune archiviato. Il ricalcolo completo
  // della rete su quelle posizioni è nel comando di verifica del ciclo.
  for (const [gruppo, sigla, atteso] of [['A','G',sel.autonomo], ['R','R',sel.casuale]]) {
    const k = sigla + i
    const [prima, seconda] = nomi.filter(n => n.startsWith(gruppo)).sort()
    const vince = punti(prima) > punti(seconda) ||
      (punti(prima) === punti(seconda) && errore(prima) <= errore(seconda))
    const vincitore = vince ? prima : seconda
    assert.equal(vincitore, atteso)
    firme[k] = firme[vincitore]
    assert.deepEqual(albero.discendenti[k], { da: vincitore, sha256: firme[k] })
  }
  assert.equal(sel.regressione, punti(sel.autonomo) < 12)
  generazioni.push({ padre, esempiPerRete: h.n + 192, storie: rad.length, figli: rad.length * 2,
    terminali, nodi, figliAddebitati: figli, nodiAddebitati: addebitati,
    autonomo: sel.autonomo, casuale: sel.casuale, regressione: sel.regressione })
}

// Ogni modello incontra la stessa storia una volta. Si verificano anche
// l'assenza di sovrapposizioni e la distribuzione dei posti nell'ordine.
const versioni = ['C', 'G1', 'G2', 'R1', 'R2']
const costo = {}, tempi = registro('costo.gz'), tracce = new Map()
const elenco = costoProgramma.flatMap(r => r.ordine.map(tipo => ({ tipo, id: r.id, storia: r.storia })))
assert.equal(new Set(costoProgramma.map(t => t.id)).size, 60)
assert.equal(tempi.impronta, impronta)
for (const k of versioni) {
  costo[k] = { turni: 0, nodi: 0, ns: 0, differenti: 0 }
  assert.equal(tempi.firme[k], firme[k])
  for (let j = 0; j < 5; j++) assert.equal(costoProgramma.filter(t => t.ordine[j] === k).length, 12)
}
let indice = 0
for (const s of tempi.sessioni) {
  let fine = 0
  for (const [j, t] of s.turni.entries()) {
    assert(t.da >= fine && t.a - t.da >= t.raw.ns)
    fine = t.a
    const r = j < 5 ? { id: null, tipo: versioni[j], storia: [] } : elenco[indice++]
    assert.equal(t.id, r.id)
    assert.equal(t.tipo, r.tipo)
    const v = uci(t.raw, r.storia, quota)
    if (t.id === null) continue
    const m = costo[t.tipo]
    m.turni++
    m.ns += t.raw.ns
    m.nodi += v.nodi
    tracce.set(t.id + '-' + t.tipo, digest(v.livelli))
  }
}
assert.deepEqual([indice, tracce.size], [300, 300])
for (const k of versioni) {
  const m = costo[k]
  m.rapporto = m.ns / costo.C.ns
  assert.deepEqual([m.turni, m.nodi], [60, 60 * quota])
  for (const { id } of costoProgramma) if (tracce.get(id + '-' + k) !== tracce.get(id + '-C')) m.differenti++
  assert(k === 'C' || m.differenti > 0)
}
assert.deepEqual({ n: 300, sessioni: tempi.sessioni.length, misure: costo }, json('costo.json'))

// Estrazioni Mulberry32 calcolate con interi senza segno a 32 bit.
// Istogrammi in mezzi punti. Ogni estrazione conserva la famiglia intera
// e produce simultaneamente i cinque risultati e la media sui due controlli.
const risultati = fase('finale', 480, serie)
assert.equal(radici.size, 168)
assert.equal(famiglie.size, 12)
const blocchi = [...famiglie.keys()].sort().map(f => serie.map(k => 2 * famiglie.get(f)[k].punti))
const istogrammi = Array.from({ length: 6 }, (_, j) => Array(j === 5 ? 385 : 193).fill(0))
let stato = 14081n
const u32 = n => BigInt.asUintN(32, n)
function estrazione() {
  stato = u32(stato + 0x6d2b79f5n)
  let x = u32((stato | 1n) * (stato ^ (stato >> 15n)))
  x = u32(x ^ (x + (x | 61n) * (x ^ (x >> 7n))))
  return Number(((x ^ (x >> 14n)) * 12n) >> 32n)
}
for (let i = 0; i < 10000; i++) {
  const somma = Array(5).fill(0)
  for (let j = 0; j < 12; j++) {
    const punti = blocchi[estrazione()]
    for (let k = 0; k < 5; k++) somma[k] += punti[k]
  }
  somma.push(somma[3] + somma[4])
  somma.forEach((v, k) => istogrammi[k][v]++)
}
function intervallo(j) {
  const frequenze = istogrammi[j]
  assert.equal(frequenze.reduce((a,b) => a + b), 10000)
  const ic = [250, 9750].map(r => frequenze.findIndex(n => (r -= n) <= 0) * 100 / (frequenze.length - 1))
  return { ic, pareggio: ic[0] <= 50 && ic[1] >= 50, nonDegenere: ic[0] < ic[1] }
}
for (const [j, k] of serie.entries()) Object.assign(risultati[k], intervallo(j))
const media = { percentuale: 100 * (risultati['G1-R1'].punti + risultati['G2-R2'].punti) / 192, ...intervallo(5) }
const condizioni = Object.fromEntries(serie.map(k => [k, risultati[k].vinte > risultati[k].perse]))
const costoAmmesso = costo.G2.ns * 10 <= costo.C.ns * 11
const candidato = costoAmmesso && condizioni['G2-C'] && condizioni['G1-C'] && condizioni['G2-G1']
const autonomia = condizioni['G1-R1'] && condizioni['G2-R2'] && media.nonDegenere && media.ic[0] > 50
const esito = json('esito.json')
assert.deepEqual(esito.prove, risultati)
assert.deepEqual(esito.gruppi, Object.fromEntries(famiglie))
assert.deepEqual(esito.media, media)
assert.deepEqual(esito.condizioni, condizioni)
assert.deepEqual([esito.impronta, esito.seme, esito.repliche, esito.controlli, esito.rapporto],
  [impronta, 14081, 10000, true, costo.G2.rapporto])
assert.deepEqual([esito.candidato, esito.autonomia, esito.costoAmmesso], [candidato, autonomia, costoAmmesso])
const verdetto = candidato ? 'G2 candidato da confermare' : 'Fermare la linea e conservare C'
const sulCaso = autonomia ? 'Criterio di autonomia superato' : 'Vantaggio sul caso da dimostrare'
assert.deepEqual([esito.verdetto, esito.sulCaso], [verdetto, sulCaso])
const totale = k => Object.values(fasi).reduce((s, f) => s + f[k], 0)
assert.equal(totale('partite'), 768)
console.log(JSON.stringify({ partite: totale('partite'), radici: radici.size, turni: totale('turni'),
  nodi: totale('nodi'), fasi, generazioni, costo, media, condizioni, costoAmmesso, candidato, autonomia,
  verdetto, sulCaso }, null, 2))
