// Verifica separata di AUTO-11. Servono solo Node e questa cartella.
// Le routine per PGN/SAN, FEN, UCI e finestre di ricerca adattano il
// riscontro di AUTO-10. Il controllo completo di legalità resta al banco.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const file = nome => new URL(nome, import.meta.url)
const leggi = nome => readFileSync(file(nome))
const json = nome => JSON.parse(leggi(nome))
const sha = x => createHash('sha256').update(x).digest('hex')
const digest = x => sha(JSON.stringify(x))
const diz = (nomi, calcola) => Object.fromEntries(nomi.map(k => [k, calcola(k)]))
const T = 262144, go = 'go nodes 262144', colori = ['bianco','nero']
const opzioni = ['ucinewgame','setoption name SearchMode value PVS',
  'setoption name TraceQuestions value false','setoption name ReuseDefense value false',
  'setoption name ProfileSearch value Off']

const piano = json('piano.json'), impronta = sha(leggi('piano.json'))
const {config,limiti,semi,eseguibili} = piano
const ingressi = leggi('input.json.gz'), input = JSON.parse(gunzipSync(ingressi))
const aperture = json('aperture.json'), base = json('calendario.json')
const percorsi = ['E','R'], rivali = ['A','C']
const fasi = ['G1','E2','R2','E3','R3']
const crediti = [0,T-1,T,T+1,2*T-1,2*T,2*T+1,3*T-1,3*T,3*T+1,4*T,64*T]
const perc = id => 'modelli/'+id+'.txt'
const tab = {}, modello = {}, azioni = {}
const scelte = [], riepiloghi = [], rifiutati = []
const seme = k => parseInt(digest(['AUTO-11/semi/v1',config.seme,k]).slice(0,8),16)

function verificaPiano() {
  assert.deepEqual([piano.collaudo,piano.generazioni,piano.proposte,piano.quota,piano.tetto,
    piano.ttMiB,piano.thread,piano.ponder,piano.flussi,piano.partitePerModello,piano.massimoPartite],
    [false,3,4,T,2*T,120,1,false,12,64,1536])
  assert.deepEqual(semi,{base:config.seme,aperture:config.semeAperture,spareggio:seme('spareggio'),
    mutazioni:diz(fasi,seme)})
  assert.deepEqual(limiti,{dominio:'AUTO-11/mutazione/v1',tentativi:48,minimoPercento:1,prezzo:32,
    crediti,ingressiModificati:3,intercettaNascosta:[512,2048],ingresso:[2,8],beneficio:[2,6],
    completamento:[32,128],costo:[16,64],intercettaBeneficio:[32768,131072]})
  assert.equal(sha(leggi('C.pesi')),eseguibili.pesi)
  assert.equal(piano.sha256[config.iniziale],eseguibili.modello)
  for (const nome of ['aperture.json','calendario.json'])
    assert.equal(sha(leggi(nome)),piano.sha256['runs/AUTO-11/'+nome])
  assert.equal(input.length,5330)
  assert(input.every(x => x.length === 20 && x.every(y => Number.isInteger(y) && Math.abs(y) <= 128)))
  const famiglie = aperture.controlli.famiglieStudio
  assert.equal(new Set(famiglie).size,8)
  const viste = new Set()
  assert.equal(aperture.generazioni.length,3)
  assert.equal(base.length,3)
  for (const [i,g] of aperture.generazioni.entries()) {
    assert.equal(g.generazione,i+1)
    assert.equal(base[i].generazione,i+1)
    for (const v of [g.radici,g.riserve]) {
      assert.equal(v.length,16)
      assert.deepEqual(v.map(r => r.famiglia).sort(),[...famiglie,...famiglie].sort())
      for (const {chiave} of v) {
        assert(!viste.has(chiave))
        viste.add(chiave)
      }
    }
  }
  assert.equal(viste.size,96)
}

// La rete è rappresentata dalle 17 righe numeriche, incluse le sei
// intercette finali. Le uscite sono sommate solo per le unità attive.
const intestazione = 'ANDREA03 20 16 6 32'
const limite = (i,j) => i === 16 ? 2**26 : j ? 8192 : 8192*2561
function codifica(m) {
  assert.equal(m.length,17)
  for (const [i,r] of m.entries()) {
    assert.equal(r.length,i === 16 ? 6 : 27)
    assert(r.every((v,j) => Number.isSafeInteger(v) && Math.abs(v) <= limite(i,j)))
  }
  return [intestazione,...m.map(r => r.join(' ')),''].join('\n')
}

function inferenza(m,x) {
  const s = m[16].slice()
  for (let i=0;i<16;i++) {
    const r = m[i]
    let h = r[0]
    for (let j=1;j<=20;j++) h += r[j]*x[j-1]
    if (h > 0) for (let k=0;k<6;k++) s[k] += h*r[21+k]
  }
  return s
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

function valutazione(m) {
  const uscite = input.map(x => inferenza(m,x))
  const serie = Buffer.alloc(4*input.length), conteggi = Array.from({length:4},()=>[0,0,0])
  for (const [i,s] of uscite.entries()) for (let j=0;j<4;j++) {
    const a = scegli(s,j*T)
    serie[4*i+j] = a
    conteggi[j][a]++
  }
  return {serie,uscite,firma:sha(serie),conteggi}
}

// I digest di parità documentano le risposte attese del binario, senza
// rilanciarlo. Ogni saldo ai due lati dei confini ha il proprio confronto.
const richieste = createHash('sha256')
for (const x of input) for (const c of crediti) richieste.update(c+' '+x.join(' ')+'\n')
const lotto = richieste.digest('hex')
function registra(p,m,v,controllo) {
  const id = p.id
  assert(!Object.hasOwn(tab,id))
  assert.equal(leggi(perc(id)).toString(),codifica(m))
  assert.equal(p.sha256,sha(codifica(m)))
  const risposte = createHash('sha256')
  for (const [i,s] of v.uscite.entries()) {
    const prefisso = s.join(' ')+' '
    for (const c of crediti) {
      const a = scegli(s,c)
      assert.equal(a,v.serie[4*i+fasciaDi(c)])
      risposte.update(prefisso+a+'\n')
    }
  }
  assert.deepEqual(controllo,{modello:p.sha256,firma:v.firma,crediti,righe:input.length*crediti.length,
    richieste:lotto,risposte:risposte.digest('hex')})
  tab[id] = {...p,percorso:perc(id)}
  modello[id] = m
  azioni[id] = v.serie
}

function iniziale() {
  const raw = leggi(perc('A'))
  assert.equal(sha(raw),eseguibili.modello)
  const m = raw.toString().trimEnd().split('\n').slice(1).map(s => s.split(' ').map(Number))
  const v = valutazione(m)
  assert.deepEqual(v.conteggi,[[5317,13,0],[3770,113,1447],[2264,241,2825],[1462,302,3566]])
  registra({id:'A',genitore:null,seme:null,tentativo:0,modifiche:[],sha256:sha(raw),firma:v.firma,
    conteggi:v.conteggi,distanze:{}},m,v,json('parita.json'))
  assert.deepEqual(tab.A,json('iniziale.json'))
}

// Riproduzione delle coordinate e dei delta di ciascun tentativo. La scelta
// della riga, della colonna e del segno è numerata all'interno del tentativo.
function mutazione(id,genitore,seme,tentativo) {
  const chiave = [limiti.dominio,seme,tab[genitore].sha256,id,tentativo]
  const m = modello[genitore].map(r => r.slice()), modifiche = []
  let indice = 0
  function numero(n) {
    const u = createHash('sha256').update(JSON.stringify([...chiave,indice++])).digest().readUInt32BE(0)
    return Math.floor(u*n/4294967296)
  }
  function aggiorna(riga,colonna,ampiezza) {
    const [a,b] = limiti[ampiezza], prima = m[riga][colonna]
    const salto = (a+numero(1+b-a))*(2*numero(2)-1)
    let dopo = prima+salto
    if (Math.abs(dopo) > limite(riga,colonna)) dopo = prima-salto
    modifiche.push({riga,colonna,prima,dopo})
    m[riga][colonna] = dopo
  }
  aggiorna(numero(16),0,'intercettaNascosta')
  const indici = Array.from({length:320},(_,i) => i)
  for (let j=0;j<3;j++) {
    const p = indici.splice(numero(indici.length),1)[0]
    aggiorna(Math.floor(p/20),1+p%20,'ingresso')
  }
  aggiorna(numero(16),21,'beneficio')
  aggiorna(numero(16),22,'beneficio')
  aggiorna(numero(16),23+numero(2),'completamento')
  aggiorna(numero(16),25+numero(2),'costo')
  aggiorna(16,0,'intercettaBeneficio')
  aggiorna(16,1,'intercettaBeneficio')
  return {m,modifiche}
}

function popolazione(g,leggiFase) {
  const gruppi = [], verifiche = leggiFase('parita.json')
  const proposte = []
  for (const ramo of g === 1 ? ['G'] : percorsi) {
    const uscente = g === 1 ? null : scelte.at(-1).vincitori[ramo]
    const genitore = ramo === 'E' ? uscente : 'A'
    const seme = semi.mutazioni[ramo+g]
    const nuove = [1,2,3,4].map(n => ramo+g+n)
    const candidati = uscente ? [uscente,...nuove] : [...nuove]
    const riferimenti = new Set(uscente ? ['A',uscente] : ['A'])
    const scarti = []
    for (const id of nuove) {
      for (let tentativo=1;tentativo<=limiti.tentativi;tentativo++) {
        const {m,modifiche} = mutazione(id,genitore,seme,tentativo)
        const v = valutazione(m)
        const distanze = diz([...riferimenti],k => {
          let n = 0
          for (let i=0;i<v.serie.length;i++) if (v.serie[i] !== azioni[k][i]) n++
          return n
        })
        const p = {id,genitore,seme,tentativo,modifiche,sha256:sha(codifica(m)),
          firma:v.firma,conteggi:v.conteggi,distanze}
        if (Object.values(distanze).every(n => 100*n >= limiti.minimoPercento*v.serie.length)) {
          registra(p,m,v,verifiche[id])
          riferimenti.add(id)
          proposte.push(id)
          break
        }
        scarti.push(p)
      }
      assert(Object.hasOwn(tab,id),'Nessuna proposta valida')
    }
    rifiutati.push({gruppo:ramo+g,scarti:scarti.length})
    gruppi.push({ramo,genitore,uscente,nuove,candidati,seme,proposte:nuove.map(k => tab[k]),scarti})
  }
  assert.deepEqual(Object.keys(verifiche).sort(),proposte.sort())
  assert.deepEqual(leggiFase('popolazione.json'),gruppi)
  return gruppi
}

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
    ['AUTO-11-'+g.fase+' '+go,String(g.id),g.bianco,g.nero,g.reason,esito,esito])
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

function uci(q,credito) {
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
    const s = p ? inferenza(modello[q.engine],x) : null
    const h = !p || p.d === 1 ? 1 : p.mossa === livelli[p.d-2].mossa ? 0 : credito >= T ? 2 : 1
    if (p) azione = scegli(s,credito)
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

// Ricostruzione dalla prima occorrenza di ogni modello. Ogni blocco di 64
// righe appartiene a un candidato e conserva le stesse sedici radici.
function calendarioFase(g,gruppi) {
  const radici = aperture.generazioni[g-1].radici
  const fonti = {}, unici = new Map()
  for (const {candidati} of gruppi) {
    for (const id of candidati) {
      const h = tab[id].sha256
      if (!unici.has(h)) unici.set(h,id)
      fonti[id] = unici.get(h)
    }
    assert.equal(new Set(candidati.map(k => fonti[k])).size,candidati.length)
  }
  const elenco = [...unici.values()]
  const calendario = Array.from({length:64*elenco.length},(_,i) => {
    const chi = elenco[Math.floor(i/64)], avversario = rivali[Math.floor(i/32)%2]
    const {famiglia,mosse,fen} = radici[i%16]
    const [bianco,nero] = (i&16) ? [avversario,chi] : [chi,avversario]
    return {id:i+1,fase:'G'+g,generazione:g,apertura:i%16+1,famiglia,mosse,fen,chi,avversario,bianco,nero}
  })
  // Controllo aggiuntivo sui posti riservati prima della campagna.
  const sostituisci = k => {
    const id = /^[ER][12]$/.test(k) ? scelte.at(-1).vincitori[k[0]] : k
    return fonti[id] ?? id
  }
  const chiavi = new Set(), previsti = []
  for (const r of base[g-1].partite) {
    const chi = sostituisci(r.chi), bianco = sostituisci(r.bianco), nero = sostituisci(r.nero)
    const k = [bianco,nero,r.apertura].join('/')
    if (!chiavi.has(k)) previsti.push({...r,id:previsti.length+1,chi,bianco,nero})
    chiavi.add(k)
  }
  assert.deepEqual(calendario,previsti)
  return {calendario,fonti,giocatori:[...elenco,...rivali].sort()}
}

// I risultati arrivano dal PGN, espressi in mezzi punti interi.
function punti(giochi) {
  const conti = [0,0,0]
  for (const g of giochi) conti[g.punti2]++
  const [perse,patte,vinte] = conti, n = giochi.length, punti = vinte+patte/2
  return {n,vinte,patte,perse,punti}
}

function classifica(generazione,gruppi,fonti,giochi) {
  const classifiche = {}
  for (const {ramo,candidati} of gruppi) {
    const righe = []
    for (const id of candidati) {
      const fonte = fonti[id], serie = giochi.filter(x => x.chi === fonte)
      const contro = diz(rivali,k => punti(serie.filter(r => r.avversario === k)))
      assert.equal(contro.A.n,32)
      assert.equal(contro.C.n,32)
      const spareggio = digest(['AUTO-11/spareggio/v1',semi.spareggio,generazione,id])
      righe.push({id,fonte,sha256:tab[id].sha256,spareggio,...punti(serie),contro})
    }
    classifiche[ramo] = righe.sort((u,v) => {
      if (u.punti !== v.punti) return v.punti-u.punti
      const a = u.spareggio+u.id, b = v.spareggio+v.id
      return a < b ? -1 : a === b ? 0 : 1
    })
  }
  const testa = k => (classifiche.G ?? classifiche[k])[0]
  const vincitori = diz(percorsi,k => testa(k).id)
  const partite = giochi.length
  const di = k => new Set((classifiche.G ?? classifiche[k]).map(x => x.fonte))
  const condivise = 64*di('E').intersection(di('R')).size
  return {generazione,vincitori,classifiche,partite,condivise,fonti}
}

function profili(giocatori,giochi) {
  const turni = giochi.flatMap(r => r.turni)
  return diz(giocatori,id => {
    const v = turni.filter(t => t.engine === id)
    const nodi = v.reduce((s,t) => s+t.nodi,0)
    const utili = v.filter(t => t.utile)
    const a = i => utili.filter(t => t.azione === i).length
    return {turni:v.length,nodi,utili:utili.length,senzaPunto:v.length-utili.length,
      arresti:a(0),ordinarie:a(1),estensioni:a(2),
      diversiDaA:id === 'C' ? null : utili.filter(t => t.scarto).length,
      residuo:T*v.length-nodi,partite:giochi.filter(r => r.chi === id || r.avversario === id).length,
      nodiPerTurno:v.length ? nodi/v.length : null}
  })
}

function diversita(giochi) {
  const serie = Map.groupBy(giochi,r => r.chi)
  const nomi = [...serie.keys()].sort(), esiti = {}
  for (const a of nomi) for (const b of nomi) if (a < b) {
    const prima = serie.get(a), seconda = serie.get(b)
    const x = {partite:64,sequenzeUguali:0,primaDifferenzaCandidato:0,primaDifferenzaAvversario:0,
      turniPropriAppaiati:0,azioniDiverse:0,saldiUguali:0,mosseDiverseASaldoUguale:0}
    assert.equal(prima.length,64)
    assert.equal(seconda.length,64)
    for (const [i,g] of prima.entries()) {
      const h = seconda[i]
      assert.deepEqual([h.apertura,h.avversario,h.colore],[g.apertura,g.avversario,g.colore])
      const j = g.turni.findIndex((t,k) => t.move !== h.turni[k]?.move)
      if (j === -1) {
        assert.equal(g.turni.length,h.turni.length)
        assert.equal(g.punti2,h.punti2)
        x.sequenzeUguali++
      } else {
        assert.equal(g.turni[j].engine,a)
        assert.equal(h.turni[j].engine,b)
        x.primaDifferenzaCandidato++
      }
      for (let k=0;k<(j === -1 ? g.turni.length : j+1);k++) {
        const u = g.turni[k], v = h.turni[k]
        if (u.engine !== a) continue
        x.turniPropriAppaiati++
        if (u.azione !== v.azione) x.azioniDiverse++
        if (u.credito !== v.credito) continue
        x.saldiUguali++
        if (k === j) x.mosseDiverseASaldoUguale++
      }
    }
    esiti[a+'-'+b] = x
  }
  return esiti
}

function verificaGenerazione(g) {
  const dir = 'G'+g+'/'
  const leggiFase = n => leggi(dir+n)
  const json = n => JSON.parse(leggiFase(n))
  const testo = n => gunzipSync(leggiFase(n)).toString()
  const righe = n => testo(n).trimEnd().split('\n').map(s => JSON.parse(s))
  const gruppi = popolazione(g,json)
  const {calendario,fonti,giocatori} = calendarioFase(g,gruppi)
  assert.deepEqual(json('calendario.json'),calendario)
  const sim = json('simultaneita.json')
  assert.deepEqual([sim.partite,sim.anomalie,sim.flussi,sim.massimoPartite,sim.massimoRicerche],
    [calendario.length,0,12,12,12])
  assert(sim.nsDodici > 0)
  const modelli = diz(giocatori,k => k === 'C' ? null : tab[k].sha256)
  const strategie = diz(giocatori,k => k === 'C' ? {sha256:null} : {sha256:modelli[k],firma:tab[k].firma})
  const c = sim.contesto
  assert.deepEqual([c.impronta,c.numero,c.calendario,c.pesi,c.modello,c.strategie,c.collaudo],
    [impronta,calendario.length,digest(calendario),eseguibili.pesi,modelli,strategie,false])
  assert.deepEqual(c.eseguibili,diz(giocatori,k => k === 'C' ? eseguibili.C : eseguibili.politica))
  assert.deepEqual([c.limiti.nodes,c.limiti.threads,c.limiti.ponder,c.limiti.ttMiB],[T,1,false,120])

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
      const conto = conti[colore], credito = T*conto.turni-conto.nodi
      assert.deepEqual([q.engine,q.ply,q.position,q.go,q.timeoutMs,q.creditoPrima],
        [engine,j+1,posizione,go,120000,credito])
      assert.equal(q.tipo,engine === 'C' ? 'C' : 'A')
      assert.equal(q.processo,engine)
      assert.equal(q.politica,digest([engine,strategie[engine],modelli[engine]]))
      const lettura = uci(q,credito)
      const scarto = engine !== 'C' && lettura.utile &&
        scegli(inferenza(modello.A,q.traccia.x),credito) !== lettura.azione
      conto.turni++
      conto.nodi += lettura.nodi
      assert(conto.nodi <= T*conto.turni)
      assert.equal(q.creditoDopo,T*conto.turni-conto.nodi)
      verificaRicerca(q,g,i,lettura)
      scacchiera.muovi(q.move,san[j])
      posizione += ' '+q.move
      turni.push({engine,credito,scarto:!!scarto,move:q.move,azione:lettura.azione,nodi:lettura.nodi,utile:!!lettura.utile,
        ns:g.tempi[i].length === 4 ? 0 : q.ns})
    }
    scacchiera.verifica(g.final)
    return {id:g.id,chi:g.chi,avversario:g.avversario,colore:g.bianco === g.chi ? 'bianco':'nero',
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
          assert.deepEqual(Object.keys(gruppo).sort(),giocatori)
          for (const m of Object.values(gruppo)) processi.add(m.pid)
          if (!attive.has(i) && prossimo <= calendario.length) attive.set(i,prossimo++)
        }
        assert.equal(processi.size,12*giocatori.length)
      }
      assert.equal(e.sessione,sessione)
      if (e.tipo === 'chiusura') {
        assert(!chiusure.has(e.id))
        assert.equal(attive.get(e.flusso),e.id)
        attive.delete(e.flusso)
        chiusure.set(e.id,e)
        if (!e.stop && prossimo <= calendario.length) {
          assert.equal(e.nuova,prossimo)
          attive.set(e.flusso,prossimo++)
          ricambi++
        } else assert.equal(e.nuova,null)
      } else {
        assert(['avvio','pausa'].includes(e.tipo))
        assert.deepEqual(e.attive,Object.fromEntries(attive))
      }
    }
    assert.deepEqual([chiusure.size,attive.size,sessione,ricambi],[calendario.length,0,sim.sessioni,sim.ricambi])
    return chiusure
  }

  function archivio() {
    const chiusure = coda()
    const pgn = testo('partite.pgn.gz').trimEnd().split(/\n\n(?=\[Event ")/)
    const lotti = readdirSync(file(dir+'uci/')).filter(n => n.endsWith('.jsonl.gz')).sort()
    assert.deepEqual([pgn.length,lotti.length],[calendario.length,calendario.length/32])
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
    return totale
  }

  const giochi = archivio()
  const totale = spesa(giochi)
  assert.deepEqual(json('profili.json'),profili(giocatori,giochi))
  assert.deepEqual(json('diversita.json'),diversita(giochi))
  const s = classifica(g,gruppi,fonti,giochi)
  assert.deepEqual(json('selezione.json'),s)
  scelte.push(s)
  riepiloghi.push({generazione:g,partite:s.partite,condivise:s.condivise,vincitori:s.vincitori,
    ...totale,anomalie:0})
}

// I vincitori sono determinati dalle classifiche ricostruite. I nomi
// contenuti in finalisti.json sono letti solo nel confronto conclusivo.
function esportazione() {
  const chiavi = ['partite','condivise','turni','nodi','riusi','ricerche','nodiFisici','anomalie']
  const totali = diz(chiavi,k => riepiloghi.reduce((s,v) => s+v[k],0))
  assert.equal(totali.partite + totali.condivise,28*64)
  assert(totali.partite <= 1472)
  assert.equal(totali.turni,totali.riusi+totali.ricerche)
  const esito = {impronta,completo:true,stato:'ciclo completo',generazioni:riepiloghi,
    totali,vincitori:scelte.at(-1).vincitori,testFinale:false}
  assert.deepEqual(json('esito.json'),esito)
  assert.equal(Object.keys(tab).length,21)
  assert.deepEqual(readdirSync(file('modelli/')).sort(),Object.keys(tab).map(id => id+'.txt').sort())
  const finalisti = diz(percorsi,k => {
    const id = esito.vincitori[k], genealogia = []
    let m = tab[id]
    while (m) {
      assert(genealogia.length < 4)
      genealogia.unshift(m)
      m = tab[m.genitore]
    }
    assert.equal(genealogia[0].id,'A')
    if (k === 'R') assert.equal(genealogia.length,2)
    const percorsoSelezione = scelte.map(s => {
      const t = (s.classifiche.G ?? s.classifiche[k])[0]
      const selezione = 'G'+s.generazione+'/selezione.json'
      return {generazione:s.generazione,id:t.id,sha256:t.sha256,punti:t.punti,partite:t.n,
        selezione,sha256Selezione:sha(leggi(selezione))}
    })
    return {...tab[id],percorsoSelezione,genealogia}
  })
  const atteso = {schema:'andrea.auto11.finalisti',versione:1,stato:'completo',ambito:'sviluppo',
    generazioni:3,partite:totali.partite,piano:{percorso:'piano.json',sha256:impronta},semi,
    formato:intestazione,A:tab.A,
    C:{modalita:'PVS',quota:T,pesi:{percorso:'C.pesi',sha256:eseguibili.pesi},eseguibile:eseguibili.C},
    motore:{eseguibile:'motore.exe',sha256:eseguibili.politica,opzione:'--allocate',base:eseguibili.base},
    ingressi:{percorso:'input.json.gz',ordine:'x poi fascia 0,1,2,3',codifica:'un byte per azione',
      sha256:sha(ingressi),numero:input.length},finalisti}
  assert.deepEqual(json('finalisti.json'),atteso)
  const sintesi = diz(percorsi,k => {
    const {id,sha256,firma,percorso,genealogia,percorsoSelezione} = finalisti[k]
    return {id,sha256,firma,percorso,genealogia:genealogia.map(x => x.id),
      vincitori:percorsoSelezione.map(x => x.id)}
  })
  const classifiche = scelte.map(s => ({generazione:s.generazione,
    ...diz(Object.keys(s.classifiche),k => s.classifiche[k].map(p => ({
      id:p.id,fonte:p.fonte,punti:p.punti,A:p.contro.A.punti,C:p.contro.C.punti
    })))}))
  return {esito,modelli:Object.keys(tab).length,ingressi:input.length,rifiutati,
    confrontiParita:input.length*crediti.length*Object.keys(tab).length,
    classifiche,finalisti:sintesi,sha256Finalisti:sha(leggi('finalisti.json'))}
}

verificaPiano()
iniziale()
for (const g of [1,2,3]) verificaGenerazione(g)
console.log(JSON.stringify(esportazione(),null,2))
