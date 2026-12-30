// Riscontro documentale separato. Legge soltanto i file della campagna.
// Nessun motore, interprete Python, modulo del progetto o pacchetto npm.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'

const sha = x => createHash('sha256').update(x).digest('hex')
const digest = x => sha(JSON.stringify(x))
const quota = 262144, fondo = 2097152
const opzioni = ['ucinewgame', 'setoption name SearchMode value PVS', 'setoption name TraceQuestions value false',
  'setoption name ReuseDefense value false', 'setoption name ProfileSearch value Off']
const limiti = {mode:'PVS', nodes:quota, timeoutMs:120000, threads:1, ttMiB:120, flussi:12, options:opzioni, ponder:false}
const terminazioni = ['matto','stallo','materiale insufficiente','materiale insufficiente dopo ogni mossa',
  'reclamo per triplice ripetizione','reclamo per 50 mosse']
const somma = (righe, k) => righe.reduce((s,r) => s + r[k], 0)
const totali = (righe, campi) => Object.fromEntries(campi.map(k => [k, somma(righe, k)]))

function uci(q, storia, limite) {
  assert.equal(q.go, 'go nodes ' + limite)
  assert.equal(q.position, 'position startpos moves ' + storia.join(' '))
  assert.equal(q.timeoutMs, 120000)
  assert(Number.isSafeInteger(q.ns) && q.ns > 0)
  const {lines} = q, finale = lines.at(-2).split(' ')
  assert.deepEqual(finale.slice(0,4), ['info','string','total','nodes'])
  const campo = k => finale[finale.indexOf(k) + 1]
  assert.equal(campo('mode'), 'PVS')
  assert.equal(+campo('ttbytes'), 120 * 1024 ** 2)
  const nodi = +campo('nodes'), livelli = []
  let precedente = 0, mossa
  for (const r of lines.slice(0,-2)) {
    if (!r.startsWith('info depth ')) {
      assert.match(r, /^info string (pvs interrupted (probe|research)$|draw claim available |interval depth )/)
      continue
    }
    const a = r.split(' '), n = Number(a[a.indexOf('nodes')+1])
    assert.equal(+a[2], livelli.length + 1)
    assert(n > precedente && n <= nodi)
    precedente = n
    mossa = a.at(-1)
    const v = +a[5]
    livelli.push(a[3] !== 'score' ? null : a[4] === 'mate' ? (v > 0 ? 30001 : -30000) - 2*v : v)
  }
  assert.equal(livelli.length, +campo('decisions'))
  assert(nodi === limite || (nodi > 0 && nodi < limite && livelli.length === 128))
  assert.match(lines.at(-1), /^bestmove [a-h][1-8][a-h][1-8][qrbn]?$/)
  const risposta = lines.at(-1).slice(9)
  if (livelli.length) assert.equal(risposta, mossa)
  return {risposta, nodi, livelli}
}

// Controllo di coerenza SAN/UCI con ricostruzione dell'occupazione.
// L'arbitro del ricalcolo integrale verifica anche legalità, scacchi e reclami.
const iniziale = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'
const caselle = fen => [...fen.split(' ')[0].replaceAll('/','').replace(/\d/g, x => '.'.repeat(+x))]
const indice = s => (8 - +s[1])*8 + s.charCodeAt(0) - 97
function gioca(b, m, bianco, san) {
  assert.match(m, /^[a-h][1-8][a-h][1-8][qrbn]?$/)
  const da = indice(m), a = indice(m.slice(2)), pezzo = b[da]
  const colore = x => bianco ? x.toUpperCase() : x.toLowerCase()
  assert(pezzo !== '.' && colore(pezzo) === pezzo)
  assert(b[a] === '.' || b[a] !== colore(b[a]))
  const tipo = pezzo.toUpperCase()
  const t = san?.replace(/[+#]$/, '')
  if (tipo === 'K' && Math.abs(da-a) === 2) {
    const corto = da < a, torre = da + (corto ? 3 : -4)
    if (san) assert.equal(t, corto ? 'O-O' : 'O-O-O')
    assert.equal(b[torre], colore('R'))
    b[(da+a)/2] = b[torre]
    b[torre] = '.'
  } else {
    const ep = tipo === 'P' && m[0] !== m[2] && b[a] === '.'
    if (ep) {
      const presa = a + (bianco ? 8 : -8)
      assert.equal(b[presa], bianco ? 'p' : 'P')
      b[presa] = '.'
    }
    if (san) {
      const [,p,c,r,x,arrivo,promozione] = t.match(/^([KQRBN]?)([a-h]?)([1-8]?)(x?)([a-h][1-8])(?:=([QRBN]))?$/)
      assert.equal(p || 'P', tipo)
      if (c) assert.equal(c, m[0])
      if (r) assert.equal(r, m[1])
      assert.equal(Boolean(x), b[a] !== '.' || ep)
      assert.equal(arrivo, m.slice(2,4))
      assert.equal(promozione?.toLowerCase(), m[4])
    }
  }
  b[da] = '.'
  b[a] = colore(m[4] ?? pezzo)
}

function pgn(g, mosse) {
  const [intestazione, testo] = g.pgn.split('\n\n')
  const tag = Object.fromEntries([...intestazione.matchAll(/^\[(\w+) "([^"]+)"\]$/gm)].map(m => [m[1],m[2]]))
  assert.deepEqual(tag, {Event:'PVS go nodes 262144', Site:'Locale', Date:'????.??.??', Round:String(g.id),
    White:g.bianco, Black:g.nero, Result:g.result, Termination:g.reason})
  assert(terminazioni.includes(g.reason))
  const san = testo.replace(/\d+\./g, '').trim().split(/\s+/)
  assert.equal(san.pop(), g.result)
  assert.equal(san.length, mosse.length)
  assert.equal(san.at(-1).endsWith('#'), g.reason === 'matto')
  assert.equal(g.result, g.reason !== 'matto' ? '1/2-1/2' : mosse.length%2 ? '1-0' : '0-1')
  const b = caselle(iniziale)
  for (const [j,m] of mosse.entries()) {
    if (j === g.mosse.length) assert.deepEqual(b, caselle(g.fen))
    gioca(b, m, j%2 === 0, san[j])
  }
  assert.deepEqual(b, caselle(g.final))
}

// Per ciascuna chiusura si controllano la prenotazione precedente, il digest
// e l'assegnazione immediata del successore in ordine crescente di ID.
function cronologia(eventi, partite) {
  const n = partite.length, attive = {}, chiuse = new Set(), posti = new Map(), finestre = new Map()
  const attesi = new Set(partite.flatMap(g => [g.bianco, g.nero === g.bianco ? g.nero + ':nero' : g.nero]))
  let ultimo = '', sessioni = 0, ricambi = 0, id = 0, pause = 0, recuperi = 0, ripreseBrusche = 0
  let fermata = false, tipo
  for (const e of eventi) {
    assert(Number.isFinite(Date.parse(e.utc)) && e.utc >= ultimo)
    ultimo = e.utc
    if (e.tipo === 'avvio') {
      assert.equal(e.modo, !sessioni ? 'inizio' : tipo === 'pausa' ? 'ripresa' : 'interruzione')
      if (e.modo === 'interruzione') ripreseBrusche++
      sessioni++
      fermata = false
      assert.equal(e.processi.length, 12)
      const pid = new Set()
      for (let k=1; k<=12; k++) {
        const gruppo = e.processi[k-1]
        assert.deepEqual(new Set(Object.keys(gruppo)), attesi)
        for (const p of Object.values(gruppo)) {
          assert(Number.isSafeInteger(p.pid) && p.pid > 0 && !pid.has(p.pid))
          assert(Date.parse(p.avvioUTC) <= Date.parse(e.utc))
          pid.add(p.pid)
        }
        if (!attive[k] && id < n) attive[k] = ++id
        if (attive[k]) {
          assert.equal(partite[attive[k]-1].flusso, k)
          posti.set(sessioni + '/' + attive[k], 0)
        }
      }
      assert.equal(pid.size, attesi.size * 12)
      assert.deepEqual(e.attive, attive)
      finestre.set(sessioni, {estremi:[], minimo:Infinity, massimo:0})
    } else if (e.tipo === 'pausa') {
      assert.deepEqual(e.attive, attive)
      fermata = true
      pause++
    } else {
      assert.equal(e.tipo, 'chiusura')
      const g = partite[e.id-1]
      assert.equal(attive[e.flusso], e.id)
      assert.equal(g.flusso, e.flusso)
      assert(!chiuse.has(g.id) && g.inizio <= g.fine && g.fine <= e.utc)
      assert.equal(digest(g), e.digest)
      chiuse.add(g.id)
      delete attive[g.flusso]
      assert(!fermata || e.stop)
      fermata = e.stop
      if (e.recupero) { assert(e.stop); recuperi++ }
      const nuova = !e.stop && id < n ? ++id : null
      assert.equal(e.nuova, nuova)
      if (nuova) {
        const [s,,fine] = g.tempi.at(-1)
        assert.equal(s, e.sessione)
        attive[g.flusso] = nuova
        assert.equal(partite[nuova-1].flusso, g.flusso)
        posti.set(s + '/' + nuova, fine)
        ricambi++
      }
    }
    if (!fermata) assert.equal(Object.keys(attive).length, Math.min(12,n-chiuse.size))
    assert.equal(e.sessione, sessioni)
    tipo = e.tipo
  }
  assert.deepEqual([chiuse.size, id, attive], [n,n,{}])
  assert.equal(Object.keys(eventi[0].attive).length, 12)
  return {posti, finestre, conti:{sessioni, pause, ripreseBrusche, recuperi, ricambi, massimoPartite:12}}
}

function simultanee(finestre) {
  let massimoRicerche = 0, nsDodici = 0, nsFinestra = 0
  for (const {estremi, minimo, massimo} of finestre.values()) {
    if (massimo) nsFinestra += massimo - minimo
    const inCorso = new Set()
    let prec = 0
    for (const [t,k] of estremi.sort((a,b) => a[0]-b[0] || a[1]-b[1])) {
      if (inCorso.size === 12) nsDodici += t - prec
      prec = t
      if (k > 0) { assert(!inCorso.has(k)); inCorso.add(k) }
      else assert(inCorso.delete(-k))
      massimoRicerche = Math.max(massimoRicerche, inCorso.size)
    }
    assert.equal(inCorso.size, 0)
  }
  assert(nsDodici > 0 && massimoRicerche === 12)
  return {massimoRicerche, nsDodici, nsFinestra}
}

// La singola ricerca può comparire in più partite. Solo la risposta
// originale contribuisce a nodi fisici, concorrenza e numero di ricerche.
function esaminaPartite(partite, testi, sim, tempo, pesiLogici, studio) {
  const {posti, finestre, conti} = tempo, {contesto} = sim
  const fonti = new Set(), confronti = {}, attese = [], storie = new Map()
  let nodi = 0, nodiAddebitati = 0, turni = 0, turniAddebitati = 0, riusi = 0, protezioni = 0, finestreNulle = 0
  for (const g of partite) {
    for (const k of ['impronta','eseguibili','pesi']) assert.deepEqual(g[k], contesto[k])
    assert.equal(g.go, 'go nodes ' + quota)
    assert.deepEqual(g.options, opzioni)
    assert.equal(g.pgn, testi[g.id-1])
    assert(g.replies.length && g.replies.length === g.tempi.length)
    const coppia = [g.bianco,g.nero].sort().join(' / ')
    confronti[coppia] = 1 + (confronti[coppia] ?? 0)
    const mosse = [...g.mosse]
    const peso = pesiLogici[g.id-1]
    assert([1,2].includes(peso))
    let ultimo = 0, ultimaSessione = 0
    for (const [j,q] of g.replies.entries()) {
      const [s,a,b,da] = g.tempi[j]
      const inizio = posti.get(s + '/' + g.id)
      assert([a,b].every(Number.isSafeInteger) && a >= inizio && b >= a)
      assert(s > ultimaSessione || (s === ultimaSessione && a >= ultimo))
      if (j === 0 && inizio) attese.push(a-inizio)
      ultimaSessione = s
      ultimo = b
      assert.equal(q.engine, mosse.length%2 ? g.nero : g.bianco)
      assert.equal(q.ply, mosse.length+1)
      const v = uci(q, mosse, quota)
      assert.equal(q.move, v.risposta)
      mosse.push(q.move)
      nodiAddebitati += v.nodi * peso
      turniAddebitati += peso
      turni++
      if (da) {
        const fonte = partite[da-1], orig = fonte.replies[j]
        assert(da !== g.id && a === b && !fonte.tempi[j][3])
        assert.equal(g.pesi[q.engine], fonte.pesi[orig.engine])
        for (const k of ['ns','lines','position','go','ply','move']) assert.deepEqual(q[k], orig[k])
        riusi++
        continue
      }
      const chiave = g.pesi[q.engine] + q.position
      assert(!fonti.has(chiave))
      fonti.add(chiave)
      nodi += v.nodi
      if (v.nodi < quota) protezioni++
      // Si usa la sola intersezione certa di tutte le collocazioni
      // dell'intervallo di durata q.ns tra invio e barriera.
      assert(b - a >= q.ns)
      const f = finestre.get(s)
      f.minimo = Math.min(f.minimo,a)
      f.massimo = Math.max(f.massimo,b)
      if (b-q.ns < a+q.ns) f.estremi.push([b-q.ns,g.flusso],[a+q.ns,-g.flusso])
      else finestreNulle++
    }
    pgn(g, mosse)
    if (studio) storie.set(g.id, {mosse,esito:{'1-0':1,'0-1':0,'1/2-1/2':.5}[g.result]})
  }
  attese.sort((a,b) => a-b)
  const intervalloFineInizioNs = {osservazioni:attese.length, mediana:attese[Math.floor(attese.length/2)] ?? null,
    massimo:attese.at(-1) ?? null}
  const dati = {...conti, ...simultanee(finestre), finestreNulle, turni, riusi, ricerche:fonti.size}
  assert.equal(turni, dati.ricerche + riusi)
  assert.deepEqual(sim, {contesto, flussi:12, partite:partite.length, anomalie:0, confronti, intervalloFineInizioNs, ...dati})
  return {storie, audit:{...dati, turniAddebitati, nodi, nodiAddebitati, protezioni}}
}

function verificaCalendario(nome, dati, base, firme, coppie, usate) {
  const {calendario, partite, ruoli, sostituzioni} = dati
  const [numero, gruppi, ripetizioni] = nome.startsWith('studio') ? [40,8,1] :
    nome.startsWith('controllo') ? [12,4,1] : nome.startsWith('sfida') ? [16,4,2] : [50,10,2]
  assert.equal(calendario.length, numero)
  assert.equal(dati.intersezioni, 0)
  assert.equal(new Set(sostituzioni.map(r => r.apertura)).size, sostituzioni.length)
  const famiglie = Map.groupBy(calendario, r => r.famiglia)
  assert.equal(famiglie.size, gruppi)
  for (const rr of famiglie.values()) assert.equal(rr.length, numero/gruppi)
  const radici = new Set()
  for (const [j,r] of calendario.entries()) {
    const prima = base.righe[j], cambio = sostituzioni.find(t => t.apertura === j+1)
    const linea = cambio ? base.riserve[cambio.riserva-1] : prima
    assert.deepEqual(r, {...linea, fase:nome, apertura:j+1})
    assert.equal(r.famiglia, prima.famiglia)
    if (cambio) assert.deepEqual([cambio.famiglia,cambio.prima,cambio.dopo],[r.famiglia,prima.chiave,r.chiave])
    assert(!usate.has(r.chiave))
    usate.add(r.chiave)
    radici.add(r.chiave)
  }
  assert.deepEqual(dati.radici, {numero,sha256:digest([...radici].sort())})
  const assegnate = new Map(), pesiLogici = Array(partite.length).fill(0)
  assert.deepEqual(Object.keys(ruoli), Object.keys(coppie))
  const lunghezza = numero * ripetizioni
  for (const [ruolo,[a,b]] of Object.entries(coppie)) {
    assert(firme[a] && firme[b])
    assert.equal(firme[a] === firme[b], ripetizioni === 1)
    const k = [firme[a],firme[b]].sort().join('/')
    if (!assegnate.has(k)) {
      assegnate.set(k, {inizio:assegnate.size*lunghezza,fonte:ruolo,primo:a})
    }
    const {inizio,fonte,primo} = assegnate.get(k)
    const inversa = firme[primo] !== firme[a]
    assert.deepEqual(ruoli[ruolo], {a,b,inizio,fine:inizio+lunghezza,fonte,inversa})
    for (let j=0; j<lunghezza; j++) {
      const i = inizio+j, g = partite[i], r = calendario[Math.floor(j/ripetizioni)]
      const [bianco,nero] = Boolean(j%2) === inversa ? [a,b] : [b,a]
      assert.deepEqual([firme[g.bianco],firme[g.nero]], [firme[bianco],firme[nero]])
      if (ruolo === fonte) assert.deepEqual(g, {...r,id:i+1,bianco,nero})
      pesiLogici[i]++
    }
  }
  assert.equal(partite.length, assegnate.size*lunghezza)
  return pesiLogici
}

function verificaFiglio(raw, r, f, i) {
  const b = caselle(r.fen), bianco = r.segno === 1
  gioca(b, r.mosse[i], bianco)
  assert.deepEqual(b, caselle(f.fen))
  assert.equal(f.fen.split(' ')[1], bianco ? 'b' : 'w')
  if (raw === null) {
    assert(terminazioni.includes(f.prova))
    const cp = f.prova === 'matto' ? 30000 : 0
    assert.deepEqual(f, {fen:f.fen, cp, precedente:cp, prova:f.prova, stabile:true, nodi:0, d:0})
    return
  }
  const {risposta, nodi, livelli} = uci(raw, [...r.storia,r.mosse[i]], fondo)
  assert(livelli.length && livelli.every(Number.isFinite))
  gioca(b, risposta, !bianco)
  assert.deepEqual(b, caselle(f.seguito))
  assert.equal(f.seguito.split(' ')[1], bianco ? 'w' : 'b')
  assert(f.prova === null || f.prova === 'matto in una')
  const cp = f.prova ? -30000 : (-livelli.at(-1) || 0)
  const precedente = livelli.length > 1 ? (-livelli.at(-2) || 0) : cp
  const stabile = Boolean(f.prova || (livelli.length > 1 && Math.abs(cp-precedente) <= 45))
  assert.deepEqual([f.cp, f.precedente, f.nodi, f.d, f.risposta, f.stabile],
    [cp, precedente, nodi, livelli.length, risposta, stabile])
}

function giudizio([a,b]) {
  const vantaggio = b.cp - a.cp, prima = b.precedente - a.precedente
  const classe = a.prova && b.prova ? 'dimostrata' : !a.stabile || !b.stabile ? 'incerta' :
    Math.abs(vantaggio) >= 40 ? 'stima' : 'neutra'
  const fascia = v => v < -39 ? -1 : v > 39 ? 1 : 0
  const y = ['dimostrata','stima'].includes(classe) ? Math.sign(vantaggio) : 0
  return {classe, vantaggio, prima, cambio:fascia(prima) !== fascia(vantaggio), inversione:prima*vantaggio < 0, y}
}

function sintetizza(righe) {
  const figli = righe.flatMap(r => r.figli)
  const storie = righe.length, classe = {stima:0, dimostrata:0, incerta:0, neutra:0}
  let inversioni = 0, cambi = 0, miglioreRivale = 0, miglioreGiocata = 0
  for (const r of righe) {
    const v = giudizio(r.figli)
    assert.deepEqual(r.confronto, v)
    classe[v.classe]++
    inversioni += Number(v.inversione)
    cambi += Number(v.cambio)
    miglioreRivale += Number(v.y > 0)
    miglioreGiocata += Number(v.y < 0)
  }
  return {storie, figli:figli.length, terminali:figli.filter(f=>!f.nodi).length, prove:figli.filter(f=>f.prova).length,
    nodi:somma(figli,'nodi'), miglioreRivale, regressioniGiocata:miglioreRivale, inversioni, cambi, miglioreGiocata, classi:classe}
}

function rianalizza({json, testo, impronta, firme}, ciclo, padri, storie) {
  const d = 'ciclo' + ciclo + '/', richieste = {D:new Set(), R:new Set()}, righe = []
  const memoria = json(d + 'memoria.json')
  const gruppi = firme[padri.D] === firme[padri.R] ? ['DR'] : ['D','R']
  for (const nomi of gruppi) {
    const dir = d + nomi + '/', campioneFile = d + nomi[0] + '/studio.json.gz'
    const campione = json(campioneFile)
    const pool = new Map(campione.pool.map(r => [r.partita + '/' + r.ply, r]))
    assert.equal(pool.size, campione.pool.length)
    const tutte = new Set()
    for (const k of nomi) {
      const h = json(d + k + '/scelte.json')
      assert.deepEqual([h.genitore,h.sha256,h.campioneFile,h.percorso,h.ciclo,h.scelte.length],
        [padri[k],firme[padri[k]],campioneFile,k,ciclo,128])
      for (const id of h.scelte) {
        assert(pool.has(id))
        richieste[k].add(id)
        tutte.add(id)
      }
      assert.equal(richieste[k].size, 128)
      const voce = memoria[k].at(-1)
      assert.equal(memoria[k].length, ciclo)
      assert.deepEqual([voce.ciclo,voce.filtro,voce.archivio,voce.sha256,voce.righe],
        [ciclo,k,dir+'confronti.json.gz',h.sha256,pool.size])
    }
    const radici = json(dir + 'radici.json.gz'), analisi = json(dir + 'confronti.json.gz')
    const t = testo(dir + 'dialoghi.gz')
    assert.equal(t.slice(0,65), sha(t.slice(65)) + '\n')
    const dialoghi = JSON.parse(t.slice(65)), chiave = digest([impronta,radici])
    assert.deepEqual([radici.length,analisi.length,dialoghi.length], Array(3).fill(tutte.size))
    for (const [j,r] of radici.entries()) {
      const q = dialoghi[j], a = analisi[j], x = pool.get(r.id)
      assert(tutte.delete(r.id))
      const {mosse,esito} = storie.get(x.partita)
      assert.deepEqual([q.chiave,q.indice,q.risposte.length,a.figli.length], [chiave,j,2,2])
      assert.deepEqual(r.richieste, [...nomi].filter(k => richieste[k].has(r.id)))
      assert.deepEqual([r.fen,r.mosse,r.segno,r.esito], [x.fen,[x.giocata,x.rivale],x.ply%2 ? 1 : -1,esito])
      assert.notEqual(r.mosse[0],r.mosse[1])
      assert.equal(r.mosse[0],mosse[x.ply-1])
      assert.deepEqual(r.storia, mosse.slice(0,x.ply-1))
      for (const [k,v] of Object.entries(r)) assert.deepEqual(a[k],v)
      for (let l=0; l<2; l++) verificaFiglio(q.risposte[l], r, a.figli[l], l)
      righe.push(a)
    }
    assert.equal(tutte.size,0)
  }
  const sintesi = {unione:sintetizza(righe), riusi:256-righe.length}
  for (const k of ['D','R']) {
    sintesi[k] = sintetizza(righe.filter(a => a.richieste.includes(k)))
    assert.equal(sintesi[k].storie,128)
    assert.deepEqual(sintesi[k], memoria[k].at(-1).rianalisi)
  }
  assert.deepEqual(sintesi, json(d+'sintesi.json'))
  const {storie:distinte, figli, terminali, prove, nodi, classi} = sintesi.unione
  const protezioni = righe.flatMap(r=>r.figli).filter(f=>f.nodi>0 && f.nodi<fondo).length
  return {ciclo, storie:distinte, riusi:sintesi.riusi, figli, terminali, ricerche:figli-terminali,
    protezioni, prove, nodi, nodiAddebitati:sintesi.D.nodi+sintesi.R.nodi, classi}
}

export function verificaBanco(out) {
  const leggi = nome => readFileSync(join(out,nome))
  const testo = nome => gunzipSync(leggi(nome)).toString()
  const json = nome => JSON.parse(nome.endsWith('.gz') ? testo(nome) : leggi(nome))
  const righe = nome => testo(nome).trimEnd().split('\n').map(s => JSON.parse(s))
  const piano = json('piano.json'), impronta = sha(leggi('piano.json'))
  const {eseguibili} = piano, {firme,cicli,prova} = json('genealogia.json')
  const base = json('aperture.json').fasi, usate = new Set(), fasi = {}, analisi = []
  assert.deepEqual([piano.quota,piano.figlio,piano.flussi,piano.storiePerPercorso,cicli.length], [quota,fondo,12,128,6])
  assert.equal(firme.C,eseguibili.pesi)
  for (const [k,h] of Object.entries(firme)) {
    if (k === 'C') continue
    assert.match(k, /^[DR][1-6][1-4]$/)
    assert.equal(h, sha(leggi(k+'/rete.bin')))
  }
  function fase(nome,coppie) {
    const d = nome+'/', dati = json(d+'calendario.json'), sim = json(d+'simultaneita.json')
    const pesiLogici = verificaCalendario(nome,dati,base[nome],firme,coppie,usate)
    const {partite} = dati, n = partite.length, logiche = pesiLogici.reduce((a,b)=>a+b,0)
    const {contesto:c} = sim
    assert.deepEqual([c.impronta,c.numero,c.calendario,c.limiti,c.base],
      [impronta,n,digest(partite),limiti,eseguibili.pesi])
    const nomi = new Set(partite.flatMap(g=>[g.bianco,g.nero]))
    assert.deepEqual(new Set(Object.keys(c.pesi)), nomi)
    for (const k of nomi) {
      assert.equal(c.pesi[k],firme[k])
      assert.equal(c.eseguibili[k], k === 'C' ? eseguibili.C : eseguibili.politica)
    }
    const lotti = readdirSync(join(out,d,'uci')).sort()
    assert.deepEqual(lotti,partite.filter(r=>r.id%32===1).map(r=>String(r.id).padStart(4,'0')+'.jsonl.gz'))
    const giochi = []
    for (const f of lotti) {
      const lotto = righe(d+'uci/'+f)
      assert.equal(lotto.length,Math.min(32,n-giochi.length))
      for (const g of lotto) {
        for (const [k,v] of Object.entries(partite[giochi.length])) assert.deepEqual(g[k],v)
        giochi.push(g)
      }
    }
    const testi = testo(d+'partite.pgn.gz').trim().split(/\n\n(?=\[Event )/)
    assert.equal(testi.length,n)
    const tempo = cronologia(righe(d+'eventi.jsonl.gz'),giochi)
    const {storie,audit} = esaminaPartite(giochi,testi,sim,tempo,pesiLogici,nome.startsWith('studio'))
    fasi[nome] = {partite:n, logiche, partiteRiutilizzate:logiche-n, radici:dati.calendario.length,
      sostituzioni:dati.sostituzioni.length,...audit}
    return storie
  }
  for (const [j,{ciclo,padri,decisioni,riusi}] of cicli.entries()) {
    assert.equal(ciclo, j+1)
    const a = padri.D, b = padri.R, coppie = {D:[a,a],R:[b,b]}
    const storie = fase('studio'+ciclo,coppie)
    const riscontro = rianalizza({json,testo,impronta,firme},ciclo,padri,storie)
    assert.equal(riscontro.riusi,riusi)
    analisi.push(riscontro)
    fase('controllo'+ciclo,coppie)
    fase('sfida'+ciclo,{D:[decisioni.D.scelta,a],R:[decisioni.R.scelta,b]})
  }
  assert.equal(usate.size,408)
  assert.equal(somma(Object.values(fasi),'logiche'),1008)
  if (prova.coppie.length) {
    fase('finale',prova.coppie)
    assert.equal(fasi.finale.partite,100*prova.coppie.length)
  }
  const conto = totali(Object.values(fasi),['partite','logiche','partiteRiutilizzate','radici','sostituzioni',
    'turni','turniAddebitati','ricerche','riusi','nodi','nodiAddebitati','protezioni','ricambi','nsDodici'])
  const rianalisi = totali(analisi,['storie','riusi','figli','terminali','ricerche','protezioni','prove','nodi','nodiAddebitati'])
  assert(conto.partite <= conto.logiche && conto.logiche <= 1408)
  assert.equal(rianalisi.storie + rianalisi.riusi,1536)
  return {...conto, fasi, rianalisi:{...rianalisi,cicli:analisi}}
}
