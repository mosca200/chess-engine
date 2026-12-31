// Riscontro per la redazione dopo la chiusura del torneo. Nessun motore,
// dipendenza dal banco o accesso fuori dai dati pubblicati di AUTO-09.
// Il banco offline verifica anche la legalità completa e ricalcola la rete.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const file = nome => new URL(nome, import.meta.url)
const leggi = nome => readFileSync(file(nome))
const json = nome => JSON.parse(leggi(nome))
const testo = nome => gunzipSync(leggi(nome)).toString('utf8')
const righe = nome => testo(nome).trimEnd().split('\n').map(s => JSON.parse(s))
const sha = x => createHash('sha256').update(x).digest('hex')
const digest = x => sha(JSON.stringify(x))
const dizionario = (chiavi, f) => Object.fromEntries(chiavi.map(k => [k, f(k)]))
const quota = 262144, go = 'go nodes 262144'
const confronti = ['R34-A','R34-C','R34-M','A-C','A-M','M-C']
const colori = ['bianco','nero'], fasce = ['1','2-20','21-40','41-60','61+']
const fascia = i => fasce[[1,20,40,60,Infinity].findIndex(x => x >= i)]
const piano = json('piano.json'), impronta = sha(leggi('piano.json'))
const tempi = json('tempi.json'), sim = json('simultaneita.json')
const {strategie} = json('strategie.json'), calendario = json('calendario.json')
const {radici, riserve} = JSON.parse(testo('aperture.json.gz'))
const famiglie = [...new Set(radici.map(x => x.famiglia))].sort()

function pianoDiGioco() {
  assert.deepEqual([piano.quota,piano.tettoA,piano.thread,piano.ttMiB,piano.ponder,piano.flussi],
    [quota,524288,1,120,false,12])
  assert.deepEqual(piano.semi,{M:19011,aperture:19061,bootstrap:19081})
  assert.deepEqual(piano.coppie,confronti.map(k => k.split('-')))
  assert.deepEqual([piano.primaria,piano.bootstrap,piano.partite,piano.perConfronto],['R34-A',10000,1728,288])
  assert.deepEqual(piano.tolleranze,{quotaAPP:5,cambiPP:5,nodiPercento:5})
  assert.deepEqual([tempi.impronta,tempi.stato,tempi.fasi.reduce((s,x) => s+x.ms,0)],
    [impronta,'conclusa',tempi.ms])
  assert(tempi.ms <= tempi.limiteMs && tempi.limiteMs % 7200000 === 0)
  assert.deepEqual([sim.flussi,sim.massimoPartite,sim.massimoRicerche,sim.partite],[12,12,12,1728])
  assert(sim.nsDodici > 0 && Number.isSafeInteger(sim.anomalie) && sim.anomalie >= 0)
  const c = sim.contesto, v = piano.eseguibili
  assert.deepEqual([c.impronta,c.numero,c.calendario,c.eseguibili,c.pesi,c.modello,c.interprete,c.strategie],
    [impronta,1728,digest(calendario),{C:v.C,A:v.politica},v.pesi,v.modello,v.interprete,strategie])
  assert.deepEqual([radici.length,riserve.length,famiglie.length,calendario.length],[144,144,24,1728])
  assert.equal(new Set([...radici,...riserve].map(r => r.chiave)).size,288)
  for (let b=0;b<6;b++)
    assert.deepEqual(radici.slice(24*b,24*b+24).map(x => x.famiglia).sort(),famiglie)
  const visite = new Set()
  for (const [i,r] of calendario.entries()) {
    const b = Math.floor(i/288), a = 24*b + i%24
    const [chi,avversario] = confronti[(b+Math.floor(i/24))%6].split('-')
    const [bianco,nero] = (b+Math.floor(i/144))%2 ? [avversario,chi] : [chi,avversario]
    const {famiglia,mosse,fen} = radici[a]
    assert.deepEqual(r,{id:i+1,fase:'torneo',blocco:b+1,apertura:a+1,famiglia,mosse,fen,chi,avversario,bianco,nero})
    visite.add([a,bianco,nero].join('/'))
  }
  assert.equal(visite.size,1728)
}

const M = strategie.M
function frequenze() {
  assert.deepEqual([strategie.R34,strategie.A,strategie.C],[['stasi',3,'A','C'],'A','C'])
  assert.deepEqual([M.dominio,M.seme,M.partite,M.turni,M.A,M.C,M.cambi,M.righe.length],
    ['AUTO-09/M/v1',19011,48,2749,1992,757,478,9])
  const tabella = new Map()
  let a = 0, c = 0, cambi = 0
  for (const r of M.righe) {
    assert([r.A,r.C].every(x => Number.isInteger(x) && x >= 0) && r.A+r.C > 0)
    tabella.set(r.fascia+'/'+r.precedente,r)
    a += r.A
    c += r.C
    if (r.precedente) cambi += r[r.precedente === 'A' ? 'C' : 'A']
  }
  assert.deepEqual(tabella.get('1/null'),{fascia:'1',precedente:null,A:45,C:3})
  for (const f of fasce.slice(1)) for (const p of ['A','C']) assert(tabella.has(f+'/'+p))
  assert.deepEqual([a,c,cambi],[M.A,M.C,M.cambi])
  return tabella
}

const probabilita = frequenze()
function estrazioneM(apertura,colore,turno,precedente) {
  const {fascia:f,A,C} = probabilita.get(fascia(turno)+'/'+precedente)
  const messaggio = '["AUTO-09/M/v1",19011,'+apertura+',"'+colore+'",'+turno+']'
  const u48 = createHash('sha256').update(messaggio).digest().readUIntBE(0,6)
  // Prima coordinata alla quale si sceglie C, ottenuta arrotondando in alto.
  const totale = A+C
  const confine = (BigInt(A)*2n**48n + BigInt(totale-1)) / BigInt(totale)
  const tipo = BigInt(u48) >= confine ? 'C' : 'A'
  return {tipo,apertura,colore,turno,precedente,fascia:f,u48,A,totale}
}

// Ricostruzione delle case occupate dai comandi UCI e del contatore delle
// cinquanta mosse. Si incrociano catture, pezzi, disambiguazioni e arrivi SAN.
const casa = s => 8*(8-Number(s[1])) + s.charCodeAt(0)-97
function partenza() {
  let stasi = 0, ply = 0
  const b = [...'rnbqkbnrpppppppp',...'.'.repeat(32),...'PPPPPPPPRNBQKBNR']
  function verifica(fen) {
    const [pezzi,lato,,,mezze,numero] = fen.split(' ')
    const espansa = pezzi.replaceAll('/','').replace(/[1-8]/g,s => '.'.repeat(+s))
    assert.equal(espansa,b.join(''))
    assert.deepEqual([lato,+mezze,+numero],[ply%2 ? 'b':'w',stasi,1+Math.floor(ply/2)])
    return stasi
  }
  function muovi(m,san) {
    assert.match(m,/^[a-h][1-8][a-h][1-8][qrbn]?$/)
    const da = casa(m), a = casa(m.slice(2)), pezzo = b[da]
    const lato = p => ply%2 ? p.toLowerCase() : p.toUpperCase()
    const pedone = pezzo === lato('P')
    assert(pezzo !== '.' && pezzo === lato(pezzo))
    const s = san.replace(/[+#]$/,'')
    if (s === 'O-O' || s === 'O-O-O') {
      const r = ply%2 ? '8':'1', corto = s === 'O-O'
      assert.equal(m,'e'+r+(corto?'g':'c')+r)
      assert.equal(pezzo,lato('K'))
      const torre = casa((corto?'h':'a')+r), arrivo = casa((corto?'f':'d')+r)
      assert.equal(b[torre],lato('R'))
      assert(b[a] === '.' && b[arrivo] === '.')
      b[arrivo] = b[torre]
      b[torre] = '.'
    } else {
      const [,p,c,t,x,d,promo=''] = s.match(/^([NBRQK]?)([a-h]?)([1-8]?)(x?)([a-h][1-8])(?:=([RNBQ]))?$/)
      assert.equal(pezzo,lato(p || 'P'))
      assert((!c || c === m[0]) && (!t || t === m[1]))
      assert.equal(m.slice(2),d+promo.toLowerCase())
      if (pedone && m[0] !== m[2] && b[a] === '.') {
        const presa = casa(m[2]+m[1])
        assert.equal(b[presa],ply%2 ? 'P':'p')
        assert.equal(x,'x')
        b[presa] = '.'
      } else assert.equal(Boolean(x),b[a] !== '.')
    }
    stasi = pedone || b[a] !== '.' ? 0 : stasi+1
    b[da] = '.'
    b[a] = m[4] ? lato(m[4]) : pezzo
    ply++
  }
  return {muovi,verifica}
}

function notazione(g,pgn) {
  assert.equal(g.pgn,pgn)
  const [intestazione,corpo] = pgn.split('\n\n')
  const tag = Object.fromEntries(intestazione.split('\n').map(s => s.match(/^\[(\w+) "([^"]*)"\]$/).slice(1)))
  const san = corpo.trim().split(/\s+/).filter(s => !/^\d+\.$/.test(s))
  const esito = san.pop()
  assert(['1-0','0-1','1/2-1/2'].includes(esito))
  assert.deepEqual([tag.Event,tag.Round,tag.White,tag.Black,tag.Termination,tag.Result,g.result],
    ['AUTO-09 '+go,String(g.id),g.bianco,g.nero,g.reason,esito,esito])
  assert.equal(san.length,g.mosse.length+g.replies.length)
  assert.equal(g.reason === 'matto',san.at(-1).endsWith('#'))
  assert.equal(esito,g.reason === 'matto' ? (san.length%2 ? '1-0':'0-1') : '1/2-1/2')
  const punti2 = esito === '1/2-1/2' ? 1 : (esito === '1-0') === (g.bianco === g.chi) ? 2 : 0
  return {san,esito,punti2}
}

// I nodi e l'azione vengono dalla risposta testuale del processo.
function leggiUci(q,tipo,credito) {
  const {lines} = q
  assert.deepEqual(q.options,['ucinewgame','setoption name SearchMode value PVS',
    'setoption name TraceQuestions value false','setoption name ReuseDefense value false',
    'setoption name ProfileSearch value Off',...(tipo === 'A' ? ['credito '+credito] : [])])
  assert.equal(lines.at(-1),'bestmove '+q.move)
  assert.match(lines.at(-2),/^info string total nodes \d+ /)
  const campi = lines.at(-2).split(' ').slice(3), conti = {}
  for (let i=0;i<campi.length;i+=2) conti[campi[i]] = campi[i+1]
  assert.deepEqual([conti.mode,+conti.ttbytes,+conti.open],['PVS',125829120,0])
  const nodi = Number(conti.nodes)
  assert(Number.isSafeInteger(nodi) && nodi > 0 && nodi === q.nodi)
  const livelli = [], allocazioni = []
  for (const r of lines.slice(0,-2)) {
    if (r.startsWith('info depth ')) {
      const [,d,n,m] = r.match(/^info depth (\d+) score (?:cp|mate) -?\d+ nodes (\d+) time \d+ pv (\S+)$/)
      assert(+d === livelli.length+1 && +n <= nodi && +n > (livelli.at(-1)?.n ?? 0))
      livelli.push({d:+d,n:+n,m})
    } else if (r.startsWith('info string auto03 ')) allocazioni.push(JSON.parse(r.slice('info string auto03 '.length)))
    else assert.match(r,/^info string (?:pvs interrupted (?:probe|research)$|draw claim available )/)
  }
  assert.equal(livelli.length,+conti.decisions)
  assert(livelli.length <= 128)
  if (livelli.length) assert.equal(livelli.at(-1).m,q.move)
  assert.deepEqual(allocazioni,tipo === 'A' ? [q.traccia] : [])
  let tetto = quota, azione = 1
  if (tipo === 'A') {
    const t = allocazioni[0], p = livelli.find(l => l.n >= 65536 && l.n < quota && l.d < 128)
    assert.deepEqual([t.credito,t.d,t.n,t.consiglio],[credito,p?.d ?? 0,p?.n ?? 0,t.a])
    azione = t.a
    assert([0,1,2].includes(azione) && (p || azione === 1))
    if (azione === 0) {
      assert.equal(livelli.length,p.d)
      tetto = p.n
    } else if (azione === 2) {
      assert(credito >= quota)
      tetto *= 2
    }
  } else assert.equal(q.traccia,null)
  assert(nodi === tetto || (livelli.length === 128 && nodi < tetto))
  return {azione,tetto,nodi}
}

// Controlli distinti. La coerenza prescinde dalla politica del giocatore.
// Il riuso fisico esige anche quella, la fonte e l'intera risposta grezza.
const originali = new Map(), riusi = [], equivalenti = new Map()
let fraGiocatoriDiversi = 0, nsFisici = 0, nodiFisici = 0
function verificaRicerca(q,id,t) {
  const [sessione,inizio,fine,fonte] = t
  assert(t.every(Number.isSafeInteger) && sessione > 0 && inizio >= 0)
  assert(Number.isSafeInteger(q.ns) && q.ns > 0)
  const storia = digest([q.position,q.tipo,q.creditoPrima])
  const linee = q.lines.map(s => s.replace(/ (time|peakbytes) \d+ /g,' $1 * '))
  const risposta = digest([q.fen,q.options,linee,q.creditoDopo])
  const prima = equivalenti.get(storia)
  if (prima) {
    assert.equal(risposta,prima.risposta,'Ricerca diversa a identica storia, modalità e credito')
    if (prima.engine !== q.engine) fraGiocatoriDiversi++
  } else equivalenti.set(storia,{engine:q.engine,risposta})
  const chiave = storia+q.politica
  const firma = digest([q.ns,q.lines])
  if (t.length === 4) {
    assert(fonte > 0 && fonte !== id && inizio === fine)
    riusi.push({chiave,fonte,sessione,fine,firma})
  } else {
    assert(t.length === 3 && fine-inizio >= q.ns)
    assert(!originali.has(chiave))
    originali.set(chiave,{id,sessione,fine,firma})
    nsFisici += q.ns
    nodiFisici += q.nodi
  }
}

const catene = new Map()
function gioca(g,pgn) {
  const {san,esito,punti2} = notazione(g,pgn)
  const scacchiera = partenza()
  g.mosse.forEach((m,i) => scacchiera.muovi(m,san[i]))
  scacchiera.verifica(g.fen)
  assert.equal(g.fen,g.replies[0].fen)
  assert.equal(g.go,go)
  assert.equal(g.tempi.length,g.replies.length)
  const conti = dizionario(colori,() => ({turni:0,nodi:0,ultimo:null}))
  let posizione = 'position startpos moves '+g.mosse.join(' ')
  const turni = [], sequenza = []
  for (const [i,q] of g.replies.entries()) {
    const j = g.mosse.length+i, colore = colori[j%2], engine = g[colore]
    const stasi = scacchiera.verifica(q.fen)
    const conto = conti[colore], credito = quota*conto.turni-conto.nodi
    assert.deepEqual([q.engine,q.ply,q.position,q.go,q.timeoutMs,q.creditoPrima],
      [engine,j+1,posizione,go,120000,credito])
    const estrazione = engine === 'M' ? estrazioneM(g.apertura,colore,conto.turni+1,conto.ultimo) : null
    if (estrazione) sequenza.push(estrazione)
    const tipo = engine === 'R34' ? (stasi < 4 ? 'A':'C') : estrazione?.tipo ?? engine
    assert.deepEqual(q.estrazione,estrazione)
    assert.equal(q.tipo,tipo)
    assert.equal(q.politica,digest(estrazione ? [M,estrazione] : strategie[engine]))
    const lettura = leggiUci(q,tipo,credito)
    conto.turni++
    conto.ultimo = tipo
    conto.nodi += lettura.nodi
    assert(conto.nodi <= quota*conto.turni)
    assert.equal(q.creditoDopo,quota*conto.turni-conto.nodi)
    verificaRicerca(q,g.id,g.tempi[i])
    scacchiera.muovi(q.move,san[j])
    posizione += ' '+q.move
    turni.push({engine,tipo,credito,mossa:q.move,...lettura})
  }
  scacchiera.verifica(g.final)
  const lato = colori.find(c => g[c] === 'M')
  if (lato) {
    const chiave = g.apertura+'/'+lato
    if (!catene.has(chiave)) catene.set(chiave,[])
    catene.get(chiave).push({sequenza,id:g.id,rivale:lato === 'bianco' ? g.nero:g.bianco})
  }
  return {id:g.id,k:g.chi+'-'+g.avversario,colore:g.bianco === g.chi ? 'bianco':'nero',
    apertura:g.apertura,famiglia:g.famiglia,esito,punti2,turni}
}

function archivio() {
  const chiusure = new Map()
  for (const e of righe('eventi.jsonl.gz')) if (e.tipo === 'chiusura') {
    assert(!chiusure.has(e.id))
    chiusure.set(e.id,e)
  }
  const pgn = testo('partite.pgn.gz').trimEnd().split(/\n\n(?=\[Event ")/)
  const lotti = readdirSync(file('uci/')).filter(n => n.endsWith('.jsonl.gz')).sort()
  assert.deepEqual([chiusure.size,pgn.length,lotti.length],[1728,1728,54])
  const giochi = []
  for (const lotto of lotti) {
    assert.equal(lotto,String(giochi.length+1).padStart(4,'0')+'.jsonl.gz')
    const blocco = righe('uci/'+lotto)
    assert.equal(blocco.length,32)
    for (const g of blocco) {
      const i = giochi.length
      for (const [k,v] of Object.entries(calendario[i])) assert.deepEqual(g[k],v)
      assert.equal(g.contesto,digest(sim.contesto))
      for (const k of ['impronta','calendario','modello','pesi','eseguibili']) assert.deepEqual(g[k],sim.contesto[k])
      const chiusura = chiusure.get(g.id)
      assert.deepEqual([chiusura.digest,chiusura.flusso],[digest(g),g.flusso])
      giochi.push(gioca(g,pgn[i]))
    }
  }
  for (const r of riusi) {
    const o = originali.get(r.chiave)
    assert.deepEqual([o.id,o.firma],[r.fonte,r.firma])
    assert(o.sessione < r.sessione || (o.sessione === r.sessione && o.fine <= r.fine))
  }
  const turni = giochi.reduce((n,g) => n+g.turni.length,0)
  const nodi = giochi.reduce((n,g) => g.turni.reduce((s,t) => s+t.nodi,n),0)
  const totale = {turni,nodi,riusi:riusi.length,ricerche:originali.size,nodiFisici,nsFisici,nodiPerTurno:nodi/turni}
  assert.deepEqual(json('costi.json').totale,totale)
  assert.deepEqual([turni,riusi.length,originali.size],[sim.turni,sim.riusi,sim.ricerche])
  const chiavi = equivalenti.size, verifiche = turni-chiavi
  const coerenza = {turni,chiavi,verifiche,riusi:riusi.length,verificheFraRicercheFisiche:verifiche-riusi.length,
    fraGiocatoriDiversi,anomalie:0}
  return {giochi,totale,coerenza}
}

function flussi() {
  assert.equal(catene.size,288)
  let scelte = 0, distinte = 0
  const dati = {}
  for (const [chiave,serie] of catene) {
    assert.deepEqual(serie.map(x => x.rivale).sort(),['A','C','R34'])
    serie.sort((a,b) => b.sequenza.length-a.sequenza.length)
    const lunga = serie[0].sequenza, lunghezza = lunga.length, avversari = {}
    distinte += lunghezza
    for (const {sequenza,id,rivale} of serie) {
      const turni = sequenza.length
      assert.deepEqual(sequenza,lunga.slice(0,turni))
      avversari[rivale] = {id,turni}
      scelte += turni
    }
    dati[chiave] = {avversari,comune:serie[2].sequenza.length,lunghezza,sha256:digest(lunga),
      sequenza:lunga.map(x => x.tipo).join('')}
  }
  const conti = {numero:288,scelte,distinte,verificheFraAvversari:scelte-distinte}
  assert.deepEqual(json('flussi.json'),{...conti,flussi:dati})
  return conti
}

// Tutti i conti del punteggio sono in mezzi punti interi fino alla stampa.
function punti(giochi) {
  const conti = [0,0,0]
  for (const g of giochi) conti[g.punti2]++
  const [perse,patte,vinte] = conti, n = giochi.length
  const punti = (patte+2*vinte)/2
  return {n,vinte,patte,perse,punti,percentuale:100*punti/n}
}

function incroci(giochi) {
  return dizionario(confronti,k => {
    const serie = giochi.filter(g => g.k === k)
    return {...punti(serie),...dizionario(colori,c => punti(serie.filter(g => g.colore === c)))}
  })
}

// Stesse molteplicità di famiglia per tutte le coppie della replica.
// Istogrammi comuni a tutti i ranghi con classi da 0 a 576 mezzi punti.
function bootstrap(perFamiglia) {
  let stato = 19081
  function indice() {
    stato = (stato+0x6d2b79f5) >>> 0
    let x = Math.imul(stato ^ (stato >>> 15),stato | 1)
    x ^= x + Math.imul(x ^ (x >>> 7),x | 61)
    return Math.floor(((x ^ (x >>> 14)) >>> 0)*24/4294967296)
  }
  const matrice = famiglie.map(f => confronti.map(k => perFamiglia[f][k].punti*2))
  const istogrammi = Array.from({length:7},() => new Uint32Array(577))
  for (let b=0;b<10000;b++) {
    const pesi = new Uint8Array(24)
    for (let i=0;i<24;i++) pesi[indice()]++
    const v = confronti.map((_,j) => matrice.reduce((s,r,i) => s+r[j]*pesi[i],0))
    v.push(Math.min(v[0],v[1],v[2]))
    v.forEach((mezzi,j) => istogrammi[j][mezzi]++)
  }
  return istogrammi.map(h => {
    assert.equal(h.reduce((n,x) => n+x,0),10000)
    const ic = [250,9750].map(rango => {
      let i = 0
      while (rango > h[i]) rango -= h[i++]
      return 100*i/576
    })
    return {ic,includePareggio:ic[0] <= 50 && ic[1] >= 50}
  })
}

function punteggi(giochi) {
  const totale = incroci(giochi)
  const perFamiglia = dizionario(famiglie,f => incroci(giochi.filter(g => g.famiglia === f)))
  assert.deepEqual(json('famiglie.json'),{totale,perFamiglia})
  const intervalli = bootstrap(perFamiglia)
  const prove = dizionario(confronti,k => {
    const {bianco,nero,...punteggio} = totale[k]
    assert.deepEqual([bianco.n,nero.n],[144,144])
    return {...punteggio,...intervalli[confronti.indexOf(k)]}
  })
  const punti = Math.min(...confronti.slice(0,3).map(k => totale[k].punti))
  const minimo = {n:288,punti,percentuale:100*punti/288,...intervalli[6]}
  return {prove,minimo}
}

// Attribuiamo la transizione alla fascia di arrivo anche quando il turno
// precedente cade nella fascia prima. Il saldo segue sempre il giocatore.
function profilo(giochi,id) {
  const nuovo = () => ({partite:0,turni:0,A:0,C:0,transizioni:0,cambi:0,arresti:0,estensioni:0,
    sottoQuota:0,oltreQuota:0,limiteProfonditaPrimaDelTetto:0,nodi:0,creditoIniziale:0,creditoResiduo:0})
  const totale = nuovo(), bande = dizionario(fasce,nuovo)
  for (const g of giochi) {
    const propri = g.turni.filter(t => t.engine === id)
    totale.partite++
    for (const [i,t] of propri.entries()) {
      const f = fascia(i+1), b = bande[f]
      if (!i || f !== fascia(i)) {
        b.partite++
        b.creditoIniziale += t.credito
      }
      if (i === propri.length-1 || f !== fascia(i+2)) b.creditoResiduo += t.credito+quota-t.nodi
      for (const x of [totale,b]) {
        x.turni++
        x[t.tipo]++
        x.nodi += t.nodi
        x.transizioni += Number(i > 0)
        x.cambi += Number(i > 0 && t.tipo !== propri[i-1].tipo)
        x.arresti += Number(t.azione === 0)
        x.estensioni += Number(t.azione === 2)
        x.sottoQuota += Number(t.nodi < quota)
        x.oltreQuota += Number(t.nodi > quota)
        x.limiteProfonditaPrimaDelTetto += Number(t.nodi < t.tetto)
      }
    }
    const fine = propri.at(-1)
    if (fine) totale.creditoResiduo += fine.credito+quota-fine.nodi
  }
  for (const x of [totale,...Object.values(bande)]) {
    assert.equal(x.creditoResiduo-x.creditoIniziale,x.turni*quota-x.nodi)
    x.quotaA = x.turni ? x.A/x.turni : null
    x.frequenzaCambio = x.transizioni ? x.cambi/x.transizioni : null
    x.nodiPerTurno = x.turni ? x.nodi/x.turni : null
    x.creditoMedioResiduo = x.partite ? x.creditoResiduo/x.partite : null
  }
  return {totale,bande}
}

function differenze(R34,M) {
  const scarti = {}, entroTolleranza = {}
  for (const [nome,x,y] of [['quotaAPP','A','turni'],['cambiPP','cambi','transizioni'],['nodiPercento','nodi','turni']]) {
    const a = BigInt(M[x])*BigInt(R34[y]), b = BigInt(R34[x])*BigInt(M[y])
    const den = x === 'nodi' ? b : BigInt(M[y])*BigInt(R34[y])
    const valore = den ? Number((a-b)*100n)/Number(den) : null
    scarti[nome] = valore
    entroTolleranza[nome] = den ? (a >= b ? a-b : b-a)*20n <= den : null
  }
  return {R34,M,scarti,entroTolleranza}
}

function confronto(giochi) {
  function serie(filtro) {
    const [r,m] = ['R34','M'].map(id =>
      profilo(giochi.filter(g => g.k.split('-').includes(id) && filtro(g)),id))
    const fasceCalcolate = dizionario(fasce,f => differenze(r.bande[f],m.bande[f]))
    return {...differenze(r.totale,m.totale),fasce:fasceCalcolate}
  }
  const diretto = serie(g => g.k === 'R34-M')
  const comparabile = Object.values(diretto.entroTolleranza).every(v => v === true)
  const globale = serie(() => true), controA = serie(g => g.k.split('-').includes('A'))
  const controC = serie(g => g.k.split('-').includes('C'))
  assert.deepEqual(json('confronto.json'),{diretto,globale,controA,controC,tolleranze:piano.tolleranze,comparabile})
  const {fasce:bande,...misure} = diretto
  return {comparabile,misure}
}

function sequenze(giochi,coerenza) {
  const fonte = json('sequenze.json')
  assert.deepEqual(fonte.coerenza,coerenza)
  const coppie = new Map()
  for (const g of giochi) if (g.k === 'R34-C' || g.k === 'A-C') {
    const key = g.apertura+'/'+g.colore
    if (!coppie.has(key)) coppie.set(key,{})
    coppie.get(key)[g.k] = g
  }
  assert.equal(coppie.size,288)
  const x = {coppie:coppie.size,identiche:0,esitiCoincidenti:0,miglioriR34:0,miglioriA:0,deltaPunti:0,
    semimosseComuni:0,verifichePariCondizioni:0,modalitaDiversaMossaUguale:0,
    partiteConModalitaDiversaMossaUguale:0,stessaModalitaCreditoDiversoMossaUguale:0,
    divergenzeModalitaDiversa:0,divergenzeCreditoDiverso:0,divergenzeEntrambeDifferenze:0}
  for (const {'R34-C':r,'A-C':a} of coppie.values()) {
    x.esitiCoincidenti += Number(r.esito === a.esito)
    x.miglioriR34 += Number(r.punti2 > a.punti2)
    x.miglioriA += Number(r.punti2 < a.punti2)
    x.deltaPunti += (r.punti2-a.punti2)/2
    let caso = false
    const prima = r.turni.findIndex((t,i) => t.mossa !== a.turni[i]?.mossa)
    if (prima === -1) {
      assert(r.turni.length === a.turni.length && r.esito === a.esito)
      x.identiche++
    } else {
      const p = r.turni[prima], q = a.turni[prima]
      assert.deepEqual([p.engine,q.engine],['R34','A'])
      assert(p.tipo !== q.tipo || p.credito !== q.credito)
      if (p.tipo === q.tipo) x.divergenzeCreditoDiverso++
      else {
        x.divergenzeModalitaDiversa++
        if (p.credito !== q.credito) x.divergenzeEntrambeDifferenze++
      }
    }
    const n = prima < 0 ? r.turni.length : prima
    x.semimosseComuni += n
    for (let i=0;i<n;i++) {
      const p = r.turni[i], q = a.turni[i]
      if (p.tipo !== q.tipo) {
        caso = true
        x.modalitaDiversaMossaUguale++
      } else if (p.credito !== q.credito) x.stessaModalitaCreditoDiversoMossaUguale++
      else x.verifichePariCondizioni++
    }
    if (caso) x.partiteConModalitaDiversaMossaUguale++
  }
  assert.deepEqual(x,fonte.totale)
  return x
}

pianoDiGioco()
const {giochi,totale,coerenza} = archivio()
const controlloM = flussi()
const {prove,minimo} = punteggi(giochi)
const {comparabile,misure} = confronto(giochi)
const controC = sequenze(giochi,coerenza)
assert.equal(controC.deltaPunti,prove['R34-C'].punti-prove['A-C'].punti)
const supera = dizionario(['A','C','M'],id => {
  const t = prove['R34-'+id]
  return t.vinte > t.perse
})
const anomalie = sim.anomalie+coerenza.anomalie
const candidato = minimo.punti > 144 && comparabile && anomalie === 0
assert.equal(candidato,supera.A && supera.C && supera.M && comparabile && !anomalie)
const verdetto = candidato ? 'R34 candidato da confermare, C-PVS resta stabile' : 'R34 non candidato, C-PVS resta stabile'
const sceltaContestuale = !comparabile ? 'Giudizio sospeso, controllo poco comparabile' :
  anomalie ? 'Giudizio sospeso per anomalie' : supera.M ? 'R34 supera M nel campione' : 'R34 non supera M nel campione'
const esito = {impronta,arresto:'piano completato',primaria:'R34-A',partite:giochi.length,completa:true,
  seme:19081,repliche:10000,prove,minimo,supera,comparabile,anomalie,candidato,verdetto,sceltaContestuale}
assert.deepEqual(json('esito.json'),esito)
console.log(JSON.stringify({esito,ms:tempi.ms,totale,controlloM,misure,controC,coerenza},null,2))
