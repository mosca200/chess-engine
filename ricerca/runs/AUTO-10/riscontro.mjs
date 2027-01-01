// Ricalcolo dopo la chiusura, con le sole API di Node. Non avvia motori
// né importa il banco. La verifica completa delle mosse resta al banco offline.
// Il controllo SAN e FEN riprende il lettore indipendente di AUTO-09.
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
const diz = (nomi, calcola) => Object.fromEntries(nomi.map(k => [k, calcola(k)]))
const T = 262144, go = 'go nodes 262144', colori = ['bianco','nero']
const opzioni = ['ucinewgame','setoption name SearchMode value PVS',
  'setoption name TraceQuestions value false','setoption name ReuseDefense value false',
  'setoption name ProfileSearch value Off']
const serie = ['A-B1','A-B2','B1-C','B2-C','A-C'], medie = ['A-B','B-C']
const prove = [...serie,...medie], giocatori = ['A','B1','B2','C']
const semi = {B1:20011,B2:20012,aperture:20061,bootstrap:20081}
const piano = json('piano.json'), impronta = sha(leggi('piano.json'))
const tempi = json('tempi.json'), sim = json('simultaneita.json')
const {strategie,tabella} = json('strategie.json'), calendario = json('calendario.json')
const input = JSON.parse(testo('input.json.gz'))
const {radici,riserve} = JSON.parse(testo('aperture.json.gz'))
const famiglie = [...new Set(radici.map(x => x.famiglia))].sort()

// Lettura e inferenza dirette dei parametri in formato ANDREA03.
const a03 = leggi('../AUTO-03/modello.txt')
assert.equal(sha(a03),'b3f04e07fe640d99a64f184201aca3895a2c12b2bfd633e411b7f23ee2e7df6b')
const rete = a03.toString().trimEnd().split('\n')
assert.equal(rete.shift(),'ANDREA03 20 16 6 32')
const pesi = rete.map(s => s.split(' ').map(Number)), bias = pesi.pop()
assert(bias.length === 6 && pesi.length === 16 && pesi.every(r => r.length === 27))
const costanti = [[0,0],[1,0],[1,2]].map(r => [...r,0,0,0,0])
const modelli = {A:sha(a03),C:null}
for (const [i,r] of costanti.entries()) {
  const b = leggi('modelli/B'+i+'.txt')
  assert.equal(b.toString(),'ANDREA03 20 16 6 1\n'+('0 '.repeat(26)+'0\n').repeat(16)+r.join(' ')+'\n')
  modelli['K'+i] = sha(b)
}

function inferenza(x) {
  assert(x.length === 20 && x.every(n => Number.isInteger(n) && Math.abs(n) <= 128))
  const h = pesi.map(r => Math.max(0,x.reduce((s,v,i) => s+v*r[i+1],r[0])))
  return bias.map((b,j) => h.reduce((s,v,i) => s+v*pesi[i][21+j],b))
}

const fasciaDi = c => Number(c>=T) + Number(c>=2*T) + Number(c>=3*T)
function scegli(s,credito) {
  const S = 2 ** 26, prezzo = [32,16,8,4][fasciaDi(credito)]
  const valori = [0]
  for (const i of credito < T ? [0] : [0,1]) {
    const beneficio = Math.min(S,Math.max(-S,s[i]))
    const probabilita = Math.min(S,Math.max(0,s[i+2]))
    const costo = Math.min(2*S,Math.max(0,s[i+4]))
    valori.push(1024*beneficio + 8*probabilita - prezzo*costo)
  }
  return valori.indexOf(Math.max(...valori))
}

function popolazione() {
  const file = leggi('../AUTO-03/sviluppo/confronti.json.gz')
  assert.equal(sha(file),'2b145b4657fefb8fb0d531d77d84383b4bab094c47681223d3799d512ee739c4')
  const studio = JSON.parse(gunzipSync(file)).filter(r => r.validazione === false)
  const punti = studio.map(r => r.x).filter(x => x !== null)
  assert.deepEqual([studio.length,punti.length,input.length],[5920,5330,5330])
  const conta = Array.from({length:4},() => [0,0,0])
  for (const [i,x] of punti.entries()) {
    const s = inferenza(x)
    const azioni = [0,T,2*T,3*T].map(c => scegli(s,c))
    for (const c of [T-1,T+1,2*T-1,2*T+1,3*T-1,3*T+1,4*T,64*T])
      assert.equal(scegli(s,c),azioni[fasciaDi(c)])
    assert.deepEqual(input[i],{x,azioni})
    azioni.forEach((a,f) => conta[f][a]++)
  }
  assert.deepEqual(conta,[[5317,13,0],[3770,113,1447],[2264,241,2825],[1462,302,3566]])
  assert.deepEqual(conta,tabella)
  assert.deepEqual([strategie.A,strategie.C],['A','C'])
  const sha256Input = digest(input)
  for (const b of ['B1','B2'])
    assert.deepEqual(strategie[b],{dominio:'AUTO-10/B/v1',seme:semi[b],punti:5330,sha256Input})
  return {storie:studio.length,punti:punti.length,sha256Input,tabella:conta}
}

function estrai(b,apertura,colore,turno,credito) {
  const base = '["AUTO-10/B/v1",'+semi[b]+',"'+b+'",'+apertura+',"'+colore+'",'+turno+','
  let u, tentativo = 0
  do {
    u = createHash('sha256').update(base+(tentativo++)+']').digest().readUInt16BE()
  } while (u >= 63960)
  const indice = u % 5330, fascia = fasciaDi(credito)
  return {indice,richiesta:input[indice].azioni[fascia],fascia}
}

// Confronto delle impronte del test numerico, senza rieseguire C++.
function parita() {
  const crediti = [0,T-1,T,T+1,2*T-1,2*T,2*T+1,3*T-1,3*T,3*T+1,4*T,64*T]
  const richieste = createHash('sha256'), nomi = ['A','K0','K1','K2']
  const risposte = diz(nomi,() => createHash('sha256'))
  for (const {x} of input) {
    const s = inferenza(x)
    for (const c of crediti) {
      richieste.update([c,...x].join(' ')+'\n')
      risposte.A.update([...s,scegli(s,c)].join(' ')+'\n')
      for (const [j,r] of costanti.entries())
        risposte['K'+j].update([...r,Math.min(j,c < T ? 1 : 2)].join(' ')+'\n')
    }
  }
  const verifiche = diz(nomi,k => ({modello:modelli[k],prezzo:k === 'A' ? 32 : 1,
    righe:input.length*crediti.length,risposte:risposte[k].digest('hex')}))
  assert.deepEqual(json('parita.json'),{crediti,ingressi:input.length,richieste:richieste.digest('hex'),verifiche})
}

function pianoDiGioco() {
  assert.deepEqual([piano.quota,piano.tettoA,piano.thread,piano.ttMiB,piano.ponder,piano.flussi],
    [T,2*T,1,120,false,12])
  assert.deepEqual(piano.semi,semi)
  assert.deepEqual(piano.coppie,serie.map(k => k.split('-')))
  assert.deepEqual(piano.giocatori,giocatori)
  assert.deepEqual([piano.primaria,piano.bootstrap,piano.partite,piano.perConfronto],['A-B',10000,1440,288])
  assert.deepEqual(piano.tolleranze,{azioniPP:5,nodiPercento:5})
  assert.deepEqual([tempi.impronta,tempi.stato,tempi.fasi.reduce((s,x) => s+x.ms,0)],
    [impronta,'conclusa',tempi.ms])
  assert(tempi.ms <= tempi.limiteMs && tempi.limiteMs % 7200000 === 0 && tempi.limiteMs > 0)
  assert.deepEqual([sim.flussi,sim.massimoPartite,sim.massimoRicerche,sim.partite],[12,12,12,1440])
  assert(sim.nsDodici > 0 && Number.isSafeInteger(sim.anomalie) && sim.anomalie >= 0)
  const c = sim.contesto, v = piano.eseguibili
  assert.equal(v.modello,modelli.A)
  assert.deepEqual([c.impronta,c.numero,c.calendario,c.pesi,c.modello,c.strategie],
    [impronta,1440,digest(calendario),v.pesi,modelli,strategie])
  assert.deepEqual(c.eseguibili,diz(Object.keys(modelli),k => k === 'C' ? v.C : v.politica))
  assert.deepEqual(c.limiti,{mode:'PVS',nodes:T,timeoutMs:120000,threads:1,ttMiB:120,flussi:12,
    ponder:false,options:opzioni})
  assert.deepEqual([radici.length,riserve.length,famiglie.length,calendario.length],[144,144,24,1440])
  assert.equal(new Set([...radici,...riserve].map(r => r.chiave)).size,288)
  for (let b=0;b<6;b++)
    assert.deepEqual(radici.slice(24*b,24*b+24).map(x => x.famiglia).sort(),famiglie)
  const visite = new Set()
  for (const [i,r] of calendario.entries()) {
    const b = Math.floor(i/240), a = 24*b + i%24
    const [chi,avversario] = serie[(b+Math.floor(i/24))%5].split('-')
    const [bianco,nero] = (b+Math.floor(i/120))%2 ? [avversario,chi] : [chi,avversario]
    const {famiglia,mosse,fen} = radici[a]
    assert.deepEqual(r,{id:i+1,fase:'torneo',blocco:b+1,apertura:a+1,famiglia,mosse,fen,chi,avversario,bianco,nero})
    visite.add([a,bianco,nero].join('/'))
  }
  assert.equal(visite.size,1440)
  const coordinate = []
  for (const replica of ['B1','B2']) for (let apertura=1;apertura<=144;apertura++) for (const colore of colori)
    coordinate.push({replica,seme:semi[replica],apertura,colore,primo:estrai(replica,apertura,colore,1,0).indice})
  assert.deepEqual(json('coordinate.json'),coordinate)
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
    ['AUTO-10 '+go,String(g.id),g.bianco,g.nero,g.reason,esito,esito])
  assert.equal(san.length,g.mosse.length+g.replies.length)
  assert(['matto','stallo','materiale insufficiente','materiale insufficiente dopo ogni mossa',
    'reclamo per triplice ripetizione','reclamo per 50 mosse'].includes(g.reason))
  assert.equal(g.reason === 'matto',san.at(-1).endsWith('#'))
  assert.equal(esito,g.reason === 'matto' ? (san.length%2 ? '1-0':'0-1') : '1/2-1/2')
  const punti2 = esito === '1/2-1/2' ? 1 : (esito === '1-0') === (g.bianco === g.chi) ? 2 : 0
  return {san,esito,punti2}
}

// I segnali sono ricostruiti solo dai livelli fino al punto decisionale.
function segnali(prefisso) {
  const d = prefisso.length, {n,mossa} = prefisso.at(-1), valori = prefisso.map(l => l.cp)
  const prima = prefisso.at(-2)?.n ?? 0, u = n-prima, v = prima-(prefisso.at(-3)?.n ?? 0)
  const cp = valori.at(-1), delta = cp-(valori.at(-2) ?? cp)
  const mosse = prefisso.map(l => l.mossa)
  const cambia = mosse.filter((m,i) => i && m !== mosse[i-1]).length
  const fila = d-1-mosse.findLastIndex(m => m !== mossa)
  const variazioni = valori.slice(1).reduce((a,y,i) => a+Math.abs(y-valori[i]),0)
  const r = (a,b) => 128*a/Math.max(1,b)
  return [12*d,r(n,T),r(u,T),r(u,n),r(prima,T),r(u,8*v),r(T-n,4*u),r((T-n)*v,u*u),
    r((2*T-n)*v,u*u),cp/4,Math.abs(cp)/4,delta,Math.abs(delta),cp-(valori.at(-3) ?? valori[0]),
    Math.max(...valori)-Math.min(...valori),variazioni/d,r(mosse.filter(m => m === mossa).length,d),
    r(cambia,d),24*fila,fila > 1 ? 128 : 0].map(x => Math.min(128,Math.max(-128,Math.trunc(x))) || 0)
}

function uci(q,credito,estrazione) {
  const {lines,move} = q
  assert.deepEqual(q.options,q.engine === 'C' ? opzioni : [...opzioni,'credito '+credito])
  assert.equal(lines.at(-1),'bestmove '+move)
  assert.match(lines.at(-2),/^info string total nodes \d+ /)
  const parole = lines.at(-2).split(' ').slice(3), conti = {}
  for (let i=0;i<parole.length;i+=2) conti[parole[i]] = parole[i+1]
  assert.deepEqual([conti.mode,+conti.ttbytes,+conti.open],['PVS',125829120,0])
  const nodi = Number(conti.nodes)
  assert(Number.isSafeInteger(nodi) && nodi > 0 && nodi === q.nodi)
  const livelli = [], tracce = []
  for (const r of lines.slice(0,-2)) {
    if (r.startsWith('info depth ')) {
      const [,d,tipo,z,n,mossa] = r.match(/^info depth (\d+) score (cp|mate) (-?\d+) nodes (\d+) time \d+ pv (\S+)$/)
      assert(+d === livelli.length+1 && +n <= nodi && +n > (livelli.at(-1)?.n ?? 0))
      const cp = tipo === 'cp' ? +z : (+z > 0 ? 30001 : -30000)-2*z
      livelli.push({d:+d,n:+n,mossa,cp})
    } else if (r.startsWith('info string auto03 ')) tracce.push(JSON.parse(r.slice('info string auto03 '.length)))
    else assert.match(r,/^info string (?:pvs interrupted (?:probe|research)$|draw claim available )/)
  }
  assert.equal(livelli.length,+conti.decisions)
  assert(livelli.length <= 128 && (livelli.length > 0 || q.engine === 'C'))
  if (livelli.length) assert.equal(livelli.at(-1).mossa,move)
  const p = livelli.find(l => l.n >= 65536 && l.n < T && l.d < 128)
  const utile = p ? {d:p.d,n:p.n,mossa:p.mossa} : null
  assert.deepEqual(q.utile,utile)
  let azione = 1
  if (q.engine === 'C') {
    assert.equal(q.traccia,null)
    assert.equal(tracce.length,0)
  } else {
    const x = p ? segnali(livelli.slice(0,p.d)) : null
    const s = !p ? null : estrazione ? costanti[estrazione.richiesta] : inferenza(x)
    const h = !p || p.d === 1 ? 1 : p.mossa === livelli[p.d-2].mossa ? 0 : credito >= T ? 2 : 1
    if (p) azione = estrazione ? estrazione.richiesta : scegli(s,credito)
    assert.deepEqual(tracce,[{d:p?.d ?? 0,n:p?.n ?? 0,a:azione,h,credito,consiglio:azione,x,s}])
    assert.deepEqual(q.traccia,tracce[0])
  }
  assert.equal(azione,q.effettiva)
  if (azione === 0) assert.equal(livelli.length,p.d)
  if (azione === 2) assert(credito >= T)
  const tetto = azione === 0 ? p.n : azione*T
  assert(nodi === tetto || (livelli.length === 128 && nodi < tetto))
  return {azione,nodi,utile,livelli}
}

// Prima confrontiamo i risultati anche fra processi e politiche diversi.
// Per un riuso esigiamo inoltre la stessa richiesta e risposta integrali.
const equivalenti = new Map(), originali = new Map(), riusi = []
const coerenza = {gruppi:0,verifiche:0,distinte:0,perAzione:[0,0,0],confronti:{}}
const finestre = new Map()
function verificaRicerca(q,g,i,lettura) {
  const t = g.tempi[i], [sessione,inizio,fine,fonte] = t
  assert(t.every(Number.isSafeInteger) && sessione > 0 && inizio >= 0)
  assert(Number.isSafeInteger(q.ns) && q.ns > 0)
  const storia = digest([q.position,q.creditoPrima,lettura.azione])
  const risultato = digest([q.fen,q.move,lettura])
  const prima = equivalenti.get(storia), id = fonte ?? g.id
  if (prima) {
    assert.equal(prima.risultato,risultato,'Esiti PVS discordanti a storia, azione e credito uguali')
    coerenza.verifiche++
    if (prima.id !== id) {
      coerenza.distinte++
      coerenza.perAzione[lettura.azione]++
      const k = [prima.engine,q.engine].sort().join('-')
      coerenza.confronti[k] = (coerenza.confronti[k] ?? 0)+1
    }
  } else {
    equivalenti.set(storia,{id,engine:q.engine,risultato})
    coerenza.gruppi++
  }
  const {lines,ns,move,nodi,creditoDopo,utile,effettiva,traccia,...richiesta} = q
  const chiave = digest([g.contesto,richiesta]), firma = digest([lines,ns])
  if (t.length === 4) {
    assert(fonte > 0 && fonte !== g.id && inizio === fine)
    riusi.push({chiave,fonte,sessione,fine,firma})
  } else {
    assert(t.length === 3 && fine-inizio >= ns)
    assert(!originali.has(chiave))
    originali.set(chiave,{id:g.id,sessione,fine,firma})
    // Intervallo in cui la ricerca è certamente in corso tra invio e barriera.
    if (!finestre.has(sessione)) finestre.set(sessione,[])
    if (fine-ns < inizio+ns) finestre.get(sessione).push([fine-ns,g.flusso],[inizio+ns,-g.flusso])
  }
}

function verificaFonti() {
  for (const r of riusi) {
    const o = originali.get(r.chiave)
    assert.deepEqual([o.id,o.firma],[r.fonte,r.firma])
    assert(o.sessione < r.sessione || (o.sessione === r.sessione && o.fine <= r.fine))
  }
  assert.deepEqual([coerenza.gruppi+coerenza.verifiche,riusi.length,originali.size],
    [sim.turni,sim.riusi,sim.ricerche])
  assert(coerenza.confronti['A-B1'] > 0 && coerenza.confronti['A-B2'] > 0)
  assert.deepEqual(coerenza,json('coerenza.json'))
  let nsDodici = 0
  for (const estremi of finestre.values()) {
    const attivi = new Set()
    let ultimo = 0
    for (const [t,f] of estremi.sort((a,b) => a[0]-b[0] || a[1]-b[1])) {
      if (attivi.size === 12) nsDodici += t-ultimo
      if (f < 0) assert(attivi.delete(-f))
      else {
        assert(!attivi.has(f))
        attivi.add(f)
      }
      ultimo = t
    }
    assert.equal(attivi.size,0)
  }
  assert.equal(sim.nsDodici,nsDodici)
}

function gioca(g,pgn) {
  const {san,punti2} = notazione(g,pgn)
  const scacchiera = partenza()
  g.mosse.forEach((m,i) => scacchiera.muovi(m,san[i]))
  scacchiera.verifica(g.fen)
  assert.equal(g.fen,g.replies[0].fen)
  assert.equal(g.go,go)
  assert.equal(g.tempi.length,g.replies.length)
  const conti = diz(colori,() => ({turni:0,nodi:0}))
  let posizione = 'position startpos moves '+g.mosse.join(' ')
  const turni = []
  for (const [i,q] of g.replies.entries()) {
    const j = g.mosse.length+i, colore = colori[j%2], engine = g[colore]
    scacchiera.verifica(q.fen)
    const conto = conti[colore], credito = T*conto.turni-conto.nodi, turno = conto.turni+1
    assert.deepEqual([q.engine,q.ply,q.position,q.go,q.timeoutMs,q.creditoPrima],
      [engine,j+1,posizione,go,120000,credito])
    const estrazione = engine.startsWith('B') ? estrai(engine,g.apertura,colore,turno,credito) : null
    const processo = estrazione ? 'K'+estrazione.richiesta : engine
    assert.deepEqual(q.estrazione,estrazione)
    assert.equal(q.tipo,engine === 'C' ? 'C' : 'A')
    assert.equal(q.processo,processo)
    assert.equal(q.politica,digest([engine,strategie[engine],processo,modelli[processo],
      estrazione && [g.apertura,colore,turno,estrazione]]))
    const lettura = uci(q,credito,estrazione)
    conto.turni++
    conto.nodi += lettura.nodi
    assert(conto.nodi <= T*conto.turni)
    assert.equal(q.creditoDopo,T*conto.turni-conto.nodi)
    verificaRicerca(q,g,i,lettura)
    scacchiera.muovi(q.move,san[j])
    posizione += ' '+q.move
    turni.push({engine,credito,estrazione,azione:lettura.azione,nodi:lettura.nodi,utile:!!lettura.utile,
      ns:g.tempi[i].length === 4 ? 0 : q.ns})
  }
  scacchiera.verifica(g.final)
  return {id:g.id,k:g.chi+'-'+g.avversario,colore:g.bianco === g.chi ? 'bianco':'nero',
    apertura:g.apertura,famiglia:g.famiglia,punti2,turni}
}

// La cronologia fissa le assegnazioni prima di leggere gli esiti.
function coda() {
  const chiusure = new Map(), attive = new Map()
  let prossimo = 1, sessione = 0, ricambi = 0
  for (const e of righe('eventi.jsonl.gz')) {
    if (e.tipo === 'avvio') {
      sessione++
      const processi = new Set()
      assert.equal(e.processi.length,12)
      for (let i=1;i<=12;i++) {
        const gruppo = e.processi[i-1]
        assert.deepEqual(Object.keys(gruppo).sort(),['A','C','K0','K1','K2'])
        for (const m of Object.values(gruppo)) processi.add(m.pid)
        if (!attive.has(i) && prossimo <= 1440) attive.set(i,prossimo++)
      }
      assert.equal(processi.size,60)
    }
    assert.equal(e.sessione,sessione)
    if (e.tipo === 'chiusura') {
      assert(!chiusure.has(e.id))
      assert.equal(attive.get(e.flusso),e.id)
      attive.delete(e.flusso)
      chiusure.set(e.id,e)
      if (!e.stop && prossimo <= 1440) {
        assert.equal(e.nuova,prossimo)
        attive.set(e.flusso,prossimo++)
        ricambi++
      } else assert.equal(e.nuova,null)
    } else {
      assert(['avvio','pausa'].includes(e.tipo))
      assert.deepEqual(e.attive,Object.fromEntries(attive))
    }
  }
  assert.deepEqual([chiusure.size,attive.size,sessione,ricambi],[1440,0,sim.sessioni,sim.ricambi])
  return chiusure
}

function archivio() {
  const chiusure = coda()
  const pgn = testo('partite.pgn.gz').trimEnd().split(/\n\n(?=\[Event ")/)
  const lotti = readdirSync(file('uci/')).filter(n => n.endsWith('.jsonl.gz')).sort()
  assert.deepEqual([pgn.length,lotti.length],[1440,45])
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
      assert(g.inizio <= g.fine && g.fine <= chiusura.utc)
      giochi.push(gioca(g,pgn[i]))
    }
  }
  verificaFonti()
  return giochi
}

function flussi(giochi) {
  const tracce = new Map()
  let scelte = 0, senzaPunto = 0, sostituzioni = 0, distinte = 0
  for (const g of giochi) {
    const [chi,avversario] = g.k.split('-'), b = chi === 'A' ? avversario : chi
    if (b === 'C') continue
    const colore = chi === b ? g.colore : colori.find(c => c !== g.colore)
    const k = [b,g.apertura,colore].join('/')
    const indici = []
    for (const t of g.turni) if (t.engine === b) {
      indici.push(t.estrazione.indice)
      scelte++
      if (!t.utile) senzaPunto++
      if (t.azione !== t.estrazione.richiesta) sostituzioni++
    }
    if (!tracce.has(k)) tracce.set(k,[])
    tracce.get(k).push({indici,id:g.id,rivale:b === chi ? avversario : chi})
  }
  assert.equal(tracce.size,576)
  const flussi = {}
  for (const [k,v] of tracce) {
    assert.deepEqual(v.map(r => r.rivale).sort(),['A','C'])
    const [breve,lunga] = v.sort((a,b) => a.indici.length-b.indici.length)
    const comune = breve.indici.length, lunghezza = lunga.indici.length
    assert.deepEqual(breve.indici,lunga.indici.slice(0,comune))
    distinte += lunghezza
    const avversari = Object.fromEntries(v.map(r => [r.rivale,{id:r.id,turni:r.indici.length}]))
    flussi[k] = {avversari,comune,lunghezza,sha256:digest(lunga.indici)}
  }
  const sintesi = {numero:tracce.size,scelte,senzaPunto,sostituzioni,distinte,verificheFraAvversari:scelte-distinte}
  assert.deepEqual(json('flussi.json'),{...sintesi,flussi})
  return sintesi
}

function spesa(giochi) {
  const turni = giochi.flatMap(g => g.turni)
  const conta = v => {
    const x = {turni:v.length,nodi:0,riusi:0,ricerche:0,nodiFisici:0,nsFisici:0}
    for (const {nodi,ns} of v) {
      x.nodi += nodi
      if (ns) {
        x.ricerche++
        x.nodiFisici += nodi
        x.nsFisici += ns
      } else x.riusi++
    }
    if (x.turni) x.nodiPerTurno = x.nodi/x.turni
    return x
  }
  const totale = conta(turni)
  const perStrategia = diz(giocatori,k => {
    const propri = turni.filter(t => t.engine === k), tipo = k === 'C' ? 'C':'A'
    const costi = conta(propri)
    const modalita = diz(['A','C','S'],m => m === tipo ? {...costi,frequenza:1} : {...conta([]),frequenza:0})
    const creditoFinale = costi.turni*T-costi.nodi
    const piccoCredito = propri.reduce((n,t) => Math.max(n,t.credito+T-t.nodi),0)
    return {...costi,modalita,cambi:0,creditoFinale,piccoCredito,
      estensioni:propri.filter(t => t.nodi > T).length,risparmi:propri.filter(t => t.nodi < T).length}
  })
  assert.deepEqual(json('costi.json'),{partite:giochi.length,totale,perStrategia,anomalie:sim.anomalie})
  return {totale,nodiPerTurno:diz(giocatori,k => perStrategia[k].nodiPerTurno)}
}

// I risultati arrivano dal PGN, espressi in mezzi punti interi.
function punti(giochi) {
  const conti = [0,0,0]
  for (const g of giochi) conti[g.punti2]++
  const [perse,patte,vinte] = conti, n = giochi.length, punti = vinte+patte/2
  return {n,vinte,patte,perse,punti,percentuale:100*punti/n}
}

function incroci(giochi) {
  return diz(prove,k => {
    const v = giochi.filter(g => g.k === k || g.k.replace(/B[12]/,'B') === k)
    const risultato = {...punti(v),...diz(colori,c => punti(v.filter(g => g.colore === c)))}
    assert.equal(risultato.n,(medie.includes(k) ? 2 : 1)*giochi.length/5)
    assert.equal(risultato.bianco.n,risultato.nero.n)
    return risultato
  })
}

// Ricampionamento a molteplicità comuni. Per ciascuna serie e colore
// un istogramma di mezzi punti permette di leggere i due ranghi esatti.
function punteggi(giochi) {
  const totale = incroci(giochi)
  const perFamiglia = diz(famiglie,f => incroci(giochi.filter(g => g.famiglia === f)))
  let stato = 20081
  function indice() {
    stato = (stato+0x6d2b79f5) >>> 0
    let x = Math.imul(stato ^ (stato >>> 15),stato | 1)
    x ^= x + Math.imul(x ^ (x >>> 7),x | 61)
    return Math.floor(((x ^ (x >>> 14)) >>> 0)*24/4294967296)
  }
  const matrice = famiglie.map(f => serie.map(k => colori.map(c => perFamiglia[f][k][c].punti*2)))
  const istogrammi = prove.map(k => [totale[k],totale[k].bianco,totale[k].nero]
    .map(r => new Uint16Array(2*r.n+1)))
  for (let b=0;b<10000;b++) {
    const pesi = new Uint8Array(24)
    for (let i=0;i<24;i++) pesi[indice()]++
    const v = serie.map((_,j) => [0,1].map(c => matrice.reduce((s,r,i) => s+r[j][c]*pesi[i],0)))
    // Per le due medie si sommano i numeratori e si usa il doppio
    // delle partite. Entrambe le repliche contano sei radici per famiglia.
    for (const j of [0,2]) v.push([v[j][0]+v[j+1][0],v[j][1]+v[j+1][1]])
    v.forEach(([bianco,nero],j) => {
      istogrammi[j][0][bianco+nero]++
      istogrammi[j][1][bianco]++
      istogrammi[j][2][nero]++
    })
  }
  for (const [j,k] of prove.entries()) {
    const righe = [totale[k],totale[k].bianco,totale[k].nero]
    for (const [i,h] of istogrammi[j].entries()) {
      assert.equal(h.reduce((a,b) => a+b,0),10000)
      const ic = [250,9750].map(rango => {
        let n = 0
        while (rango > h[n]) rango -= h[n++]
        return 50*n/righe[i].n
      })
      Object.assign(righe[i],{ic,includePareggio:ic[0] <= 50 && ic[1] >= 50})
    }
  }
  assert.deepEqual(json('famiglie.json'),{totale,perFamiglia})
  return diz(prove,k => {
    const {bianco,nero,...punteggio} = totale[k]
    return punteggio
  })
}

const azioni = ['arresti','ordinarie','estensioni'], fasce = ['0','1','2','3+']
function profilo(giochi,chi) {
  const turni = [], saldi = []
  for (const g of giochi) {
    const propri = g.turni.filter(t => t.engine === chi)
    const ultimo = propri.at(-1)
    turni.push(...propri)
    saldi.push({fascia:ultimo && fasce[fasciaDi(ultimo.credito)],
      residuo:ultimo ? ultimo.credito+T-ultimo.nodi : 0})
  }
  function misura(v,fine) {
    const n = v.length, utili = v.filter(t => t.utile), m = utili.length
    const nodi = v.reduce((s,t) => s+t.nodi,0)
    const creditoResiduo = fine.reduce((s,f) => s+f.residuo,0)
    const conteggi = [0,0,0]
    for (const t of utili) conteggi[t.azione]++
    const [arresti,ordinarie,estensioni] = conteggi
    return {turni:n,utili:m,senzaPunto:n-m,arresti,ordinarie,estensioni,nodi,
      partiteConcluse:fine.length,creditoResiduo,frequenze:diz(azioni,k => m ? 100*conteggi[azioni.indexOf(k)]/m : null),
      nodiPerTurno:n ? nodi/n : null,senzaPuntoPercento:n ? 100*(n-m)/n : null,
      creditoMedioResiduo:fine.length ? creditoResiduo/fine.length : null}
  }
  const totale = misura(turni,saldi)
  assert.equal(totale.creditoResiduo,T*totale.turni-totale.nodi)
  const bande = diz(fasce,f => misura(turni.filter(t => fasce[fasciaDi(t.credito)] === f),
    saldi.filter(s => s.fascia === f)))
  return {totale,bande}
}

function differenze(A,B) {
  const scarti = {}, entroTolleranza = {}
  for (const k of ['nodi',...azioni]) {
    const relativo = k === 'nodi', misura = relativo ? 'nodiPercento' : k+'PP'
    const d = relativo ? 'turni' : 'utili'
    const x = BigInt(A[k])*BigInt(B[d]), y = BigInt(B[k])*BigInt(A[d])
    const den = relativo ? x : BigInt(A[d])*BigInt(B[d])
    scarti[misura] = den ? Number((y-x)*100n)/Number(den) : null
    entroTolleranza[misura] = den ? (y >= x ? y-x : x-y)*20n <= den : null
  }
  const delta = k => A[k] === null || B[k] === null ? null : B[k]-A[k]
  const altriScarti = {senzaPuntoPP:delta('senzaPuntoPercento'),creditoMedioResiduo:delta('creditoMedioResiduo')}
  return {A,B,scarti,entroTolleranza,altriScarti}
}

function confronto(giochi) {
  const tolleranze = {nodiPercento:5,arrestiPP:5,ordinariePP:5,estensioniPP:5}
  const repliche = diz(['A-B1','A-B2'],k => {
    const v = giochi.filter(g => g.k === k)
    const a = profilo(v,'A'), b = profilo(v,k.slice(2))
    const totale = differenze(a.totale,b.totale)
    const comparabile = Object.values(totale.entroTolleranza).every(x => x === true)
    return {...totale,comparabile,fasce:diz(fasce,f => differenze(a.bande[f],b.bande[f]))}
  })
  const comparabile = repliche['A-B1'].comparabile && repliche['A-B2'].comparabile
  assert.deepEqual(json('confronto.json'),{tolleranze,comparabile,repliche})
  const misure = diz(Object.keys(repliche),k => {
    const {fasce,...totale} = repliche[k]
    return totale
  })
  return {comparabile,misure}
}

function decisione(risultati,comparabile) {
  const supera = diz(prove,k => risultati[k].vinte > risultati[k].perse)
  const anomalie = sim.anomalie
  const sostegno = ['A-B1','A-B2','A-C'].every(k => supera[k]) && risultati['A-B'].ic[0] > 50
  const segnaliSostenuti = anomalie === 0 && comparabile && sostegno
  let verdetto = 'Questa prova non dimostra un vantaggio dei segnali di A'
  if (anomalie) verdetto = 'Attribuzione sospesa per anomalie del torneo'
  else if (!comparabile) verdetto = 'Attribuzione sospesa per controllo non comparabile'
  else if (segnaliSostenuti) verdetto = 'Questa prova sostiene il valore dei segnali di A'
  const esito = {impronta,arresto:'piano completato',primaria:'A-B',partite:1440,completa:true,
    seme:20081,repliche:10000,prove:risultati,comparabile,anomalie,supera,segnaliSostenuti,verdetto}
  // L'interpretazione discorsiva non entra nel giudizio numerico.
  const {interpretazione,...registrato} = json('esito.json')
  assert.deepEqual(registrato,esito)
  return esito
}

pianoDiGioco()
const studio = popolazione()
parita()
const giochi = archivio(), costi = spesa(giochi), controlloB = flussi(giochi)
const {comparabile,misure} = confronto(giochi)
const esito = decisione(punteggi(giochi),comparabile)
console.log(JSON.stringify({esito,ms:tempi.ms,studio,controlloB,costi,misure,coerenza},null,2))
