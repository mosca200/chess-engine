// Riscontro per la redazione dopo la chiusura della campagna.
// Solo libreria standard Node.js e file pubblicati accanto a questo modulo.
// La convalida scacchistica completa e il ricalcolo della rete spettano al
// comando di verifica del banco. Qui si incrociano PGN, comandi, UCI e conti.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const file = nome => new URL(nome, import.meta.url)
const presente = nome => existsSync(file(nome))
const leggi = nome => readFileSync(file(nome))
const json = nome => JSON.parse(leggi(nome))
const testo = nome => gunzipSync(leggi(nome)).toString('utf8')
const righe = nome => testo(nome).trimEnd().split('\n').map(r => JSON.parse(r))
const sha = x => createHash('sha256').update(x).digest('hex')
const digest = x => sha(JSON.stringify(x))
const dizionario = (chiavi, f) => Object.fromEntries(chiavi.map(k => [k, f(k)]))
const quota = 262144, go = 'go nodes 262144', modi = ['A','C','S']
const sfidanti = ['C','A','S','R']
const piano = json('piano.json'), impronta = sha(leggi('piano.json'))
const tempi = json('tempi.json')
assert.equal(tempi.impronta, impronta)
assert.equal(tempi.fasi.reduce((s,x) => s + x.ms, 0), tempi.ms)
assert(tempi.ms <= tempi.limiteMs)
assert.deepEqual([piano.quota, piano.tettoA, piano.flussi, piano.ttMiB, piano.thread, piano.ponder],
  [quota, 2 * quota, 12, 120, 1, false])
assert.deepEqual([piano.semi.bootstrap, piano.finale.bootstrap, piano.finale.primaria], [18081,10000,'R'])

function dimensione(t) {
  if (modi.includes(t)) return 0
  assert(Array.isArray(t) && t.length === 4 && Number.isInteger(t[1]))
  return 1 + dimensione(t[2]) + dimensione(t[3])
}

function foglia(t, dati) {
  if (!Array.isArray(t)) return t
  assert(Object.hasOwn(dati,t[0]))
  return foglia(dati[t[0]] <= t[1] ? t[2] : t[3], dati)
}

// Confronto funzionale sull'intero dominio dei test interi. Per ogni
// soglia bastano il valore di soglia e il primo intero del tratto seguente.
function equivalenti(a,b) {
  const campioni = new Map()
  function visita(t) {
    if (!Array.isArray(t)) return
    const [segnale,soglia,si,no] = t
    if (!campioni.has(segnale)) campioni.set(segnale,new Set())
    campioni.get(segnale).add(soglia).add(soglia + 1)
    visita(si)
    visita(no)
  }
  visita(a)
  visita(b)
  let casi = [{}]
  for (const [k,v] of campioni) casi = casi.flatMap(x => [...v].map(n => ({...x,[k]:n})))
  return casi.every(x => foglia(a,x) === foglia(b,x))
}

function scelta(albero,fen,credito,semimosse) {
  const [disposizione,tratto,,,stasi,numero] = fen.split(' ')
  assert.equal(tratto, semimosse % 2 ? 'b' : 'w')
  assert.equal(+numero, Math.floor(semimosse / 2) + 1)
  const righe = disposizione.replace(/[1-8]/g, n => '.'.repeat(+n)).split('/')
  assert(righe.length === 8 && righe.every(r => r.length === 8))
  const conta = (s,re) => (s.match(re) || []).length
  const valori = { p:1,n:3,b:3,r:5,q:9,k:0 }
  let saldo = 0
  for (const p of disposizione.match(/[a-z]/gi)) {
    const valore = valori[p.toLowerCase()]
    saldo += (p === p.toUpperCase()) === (tratto === 'w') ? valore : -valore
  }
  const centro = righe.slice(2,6).map(r => r.slice(2,6)).join('')
  return foglia(albero, { credito, semimosse, stasi:+stasi, saldo,
    centro:conta(centro,/[a-z]/gi), donne:conta(disposizione,/q/gi),
    pedoni:conta(disposizione,/p/gi), pezzi:conta(disposizione,/[nbrq]/gi) })
}

// Leggiamo l'esito dal testo delle mosse e lo incrociamo con i tag e il
// registro UCI. Controlliamo anche destinazione e promozione di ogni mossa.
function risultato(g,pgn) {
  assert.equal(pgn,g.pgn)
  const [intestazione,corpo] = pgn.split('\n\n')
  const tag = Object.fromEntries(intestazione.split('\n').map(r => {
    const [,k,v] = r.match(/^\[(\w+) "([^"]*)"\]$/)
    return [k,v]
  }))
  const san = corpo.trim().split(/\s+/).filter(x => !/^\d+\.$/.test(x))
  const esito = san.pop()
  assert(['1-0','0-1','1/2-1/2'].includes(esito))
  assert.deepEqual([tag.Event,tag.Round,tag.White,tag.Black,tag.Termination,tag.Result,g.result],
    ['AUTO-08 ' + go,String(g.id),g.bianco,g.nero,g.reason,esito,esito])
  const mosse = [...g.mosse,...g.replies.map(q => q.move)]
  assert.equal(mosse.length,san.length)
  for (const [i,m] of mosse.entries()) {
    const s = san[i].replace(/[+#]$/,'')
    if (s.startsWith('O-O')) {
      const r = i % 2 ? '8' : '1'
      assert.equal(m, 'e' + r + (s === 'O-O' ? 'g' : 'c') + r)
    } else {
      const [,casella,promozione=''] = s.match(/([a-h][1-8])(?:=([RNBQ]))?$/)
      assert.equal(m.slice(2), casella + promozione.toLowerCase())
    }
  }
  assert.equal(esito !== '1/2-1/2',g.reason === 'matto')
  return esito
}

function nodiUci(q,credito) {
  const { lines,tipo,traccia } = q
  const modo = tipo === 'S' ? 'SogliaConferma' : 'PVS'
  assert.deepEqual(q.options,['ucinewgame','setoption name SearchMode value ' + modo,
    'setoption name TraceQuestions value false','setoption name ReuseDefense value false',
    'setoption name ProfileSearch value Off',...(tipo === 'A' ? ['credito ' + credito] : [])])
  assert.equal(lines.at(-1),'bestmove ' + q.move)
  assert.match(lines.at(-2),/^info string total nodes \d+ /)
  const campi = lines.at(-2).split(' ').slice(3)
  const valori = {}
  for (let i=0; i<campi.length; i+=2) valori[campi[i]] = campi[i+1]
  assert.equal(valori.mode,modo)
  assert.equal(+valori.ttbytes,125829120)
  const nodi = +valori.nodes
  const livelli = lines.filter(r => r.startsWith('info depth ')).map((r,i) => {
    const [,d,n,m] = r.match(/^info depth (\d+) .*?nodes (\d+) time \d+ pv (\S+)$/)
    assert.equal(+d,i+1)
    return {d:+d,n:+n,m}
  })
  assert(nodi > 0 && nodi === q.nodi && Number.isSafeInteger(nodi))
  assert.equal(livelli.length,+valori.decisions)
  assert(livelli.length <= 128)
  if (livelli.length) assert.equal(livelli.at(-1).m,q.move)
  const allocazioni = lines.filter(r => r.startsWith('info string auto03 '))
  assert.equal(allocazioni.length,Number(tipo === 'A'))
  let tetto = quota
  if (tipo === 'A') {
    const t = JSON.parse(allocazioni[0].slice('info string auto03 '.length))
    assert.deepEqual(t,traccia)
    const p = livelli.find(l => l.n >= 65536 && l.n < quota && l.d < 128)
    assert.deepEqual([t.credito,t.d,t.n,t.consiglio],[credito,p?.d ?? 0,p?.n ?? 0,t.a])
    assert([0,1,2].includes(t.a))
    if (t.a === 0) {
      assert(p && livelli.length === p.d)
      tetto = p.n
    }
    if (t.a === 2) {
      assert(p && credito >= quota)
      tetto = 2 * quota
    }
  } else assert.equal(traccia,null)
  assert(nodi === tetto || (livelli.length === 128 && nodi < tetto))
  return nodi
}

// I tempi fisici sono somme di durate UCI di singole ricerche, anche
// simultanee. Il tempo reale cumulato si legge separatamente in tempi.json.
function contatore() {
  return {turni:0,nodi:0,riusi:0,ricerche:0,nodiFisici:0,nsFisici:0}
}

function giocatore() {
  return {...contatore(), modalita:dizionario(modi,contatore),
    cambi:0,creditoFinale:0,piccoCredito:0,estensioni:0,risparmi:0}
}

function aggiungi(c,nodi,ns,riuso) {
  c.turni++
  c.nodi += nodi
  c.riusi += Number(riuso)
  if (!riuso) {
    c.ricerche++
    c.nodiFisici += nodi
    c.nsFisici += ns
  }
  c.nodiPerTurno = c.nodi / c.turni
}

function completa(c) {
  assert.equal(c.creditoFinale, c.turni * quota - c.nodi)
  for (const m of Object.values(c.modalita)) m.frequenza = m.turni / c.turni
  return c
}

function controllaPartita(g,contesto,ricerche,riusi,totale,giocatori,incontro) {
  assert(g.replies.length && g.replies.length === g.tempi.length)
  assert.equal(g.contesto,digest(contesto))
  for (const campo of ['impronta','calendario','modello','pesi','eseguibili'])
    assert.deepEqual(g[campo],contesto[campo])
  assert.equal(g.go,go)
  assert.equal(g.replies[0].fen,g.fen)
  let storia = 'position startpos moves ' + g.mosse.join(' ')
  const nomi = [g.bianco,g.nero], conti = dizionario(nomi,() => ({turni:0,spese:0}))
  let sessione = 0, fine = 0
  for (const [i,q] of g.replies.entries()) {
    const n = g.mosse.length + i
    const id = nomi[n % 2], conto = conti[id], albero = contesto.strategie[id]
    const saldo = quota * conto.turni - conto.spese
    assert.deepEqual([q.engine,q.ply,q.position,q.go,q.timeoutMs,q.politica,q.creditoPrima],
      [id,n+1,storia,go,120000,digest(albero),saldo])
    assert.equal(q.tipo,scelta(albero,q.fen,saldo,n))
    const nodi = nodiUci(q,saldo)
    conto.turni++
    conto.spese += nodi
    const residuo = quota * conto.turni - conto.spese
    assert(residuo >= 0 && residuo === q.creditoDopo && residuo === saldo + quota - nodi)
    storia += ' ' + q.move

    const tempi = g.tempi[i], [s,inizio,termine,fonte] = tempi
    assert(tempi.every(Number.isSafeInteger) && s > 0 && inizio >= 0)
    assert(Number.isSafeInteger(q.ns) && q.ns > 0)
    assert(s > sessione || (s === sessione && inizio >= fine))
    sessione = s
    fine = termine
    // Chiave autonoma per fase. Il contesto è verificato per ogni partita.
    const chiave = digest([g.contesto,albero,q.tipo,saldo,q.position,q.fen,q.options,q.go,q.timeoutMs])
    const risposta = digest([q.ns,q.lines])
    const riuso = tempi.length === 4
    if (riuso) {
      assert(fonte > 0 && fonte !== g.id && inizio === termine)
      riusi.push({chiave,fonte,risposta,s,termine})
    } else {
      assert(tempi.length === 3 && termine - inizio >= q.ns)
      assert(!ricerche.has(chiave),'Ricerca ripetuta')
      ricerche.set(chiave,{id:g.id,risposta,s,termine})
    }
    aggiungi(totale,nodi,q.ns,riuso)
    for (const tabella of [giocatori,incontro]) {
      const c = tabella[id] ??= giocatore()
      aggiungi(c,nodi,q.ns,riuso)
      aggiungi(c.modalita[q.tipo],nodi,q.ns,riuso)
      if (conto.ultima && conto.ultima !== q.tipo) c.cambi++
      c.creditoFinale += quota - nodi
      c.piccoCredito = Math.max(c.piccoCredito,residuo)
      c.estensioni += Number(nodi > quota)
      c.risparmi += Number(nodi < quota)
    }
    conto.ultima = q.tipo
  }
}

function archivio(fase,pianoFase) {
  const radici = json(fase + '/aperture.json').radici
  const calendario = json(fase + '/calendario.json')
  const sim = json(fase + '/simultaneita.json')
  const c = sim.contesto, v = piano.eseguibili
  assert.deepEqual([c.impronta,c.numero,c.calendario,c.eseguibili,c.pesi,c.modello,c.interprete,c.strategie],
    [impronta,calendario.length,digest(calendario),{C:v.C,A:v.politica},v.pesi,v.modello,v.interprete,pianoFase.strategie])
  assert.deepEqual([sim.flussi,sim.massimoPartite,sim.massimoRicerche],[12,12,12])
  assert(sim.nsDodici > 0)
  const finale = fase === 'finale'
  assert.equal(radici.length,finale ? 48 : 24)
  const famiglie = new Set(radici.map(x => x.famiglia))
  assert.equal(famiglie.size,finale ? 24 : 8)
  for (const f of famiglie) assert.equal(radici.filter(x => x.famiglia === f).length,finale ? 2 : 3)
  const attese = new Set()
  for (const [a,b] of pianoFase.incontri) for (const bianco of [a,b])
    for (let i=1; i<=radici.length; i++) attese.add([a,b,i,bianco].join('/'))
  assert.equal(calendario.length,attese.size)
  const chiusure = new Map()
  for (const e of righe(fase + '/eventi.jsonl.gz')) if (e.tipo === 'chiusura') {
    assert(!chiusure.has(e.id))
    chiusure.set(e.id,e)
  }
  assert.equal(chiusure.size,calendario.length)
  const pgn = testo(fase + '/partite.pgn.gz').trimEnd().split(/\n\n(?=\[Event ")/)
  assert.equal(pgn.length,calendario.length)
  const cartella = fase + '/uci/'
  const lotti = readdirSync(file(cartella)).filter(x => x.endsWith('.jsonl.gz')).sort()
  assert.equal(lotti.length,Math.ceil(calendario.length / 32))
  const partite = [], ricerche = new Map(), riusi = [], totale = contatore(), perStrategia = {}, incontri = {}
  for (const lotto of lotti) {
    assert.equal(lotto,String(partite.length+1).padStart(4,'0') + '.jsonl.gz')
    const blocco = righe(cartella + lotto)
    assert.equal(blocco.length,Math.min(32,calendario.length-partite.length))
    for (const g of blocco) {
      const {id,chi,avversario,apertura,bianco,nero,famiglia} = g
      assert.equal(id,partite.length+1)
      assert.equal(g.fase,fase)
      for (const [campo,x] of Object.entries(calendario[id-1])) assert.deepEqual(g[campo],x)
      const r = radici[apertura-1]
      assert.deepEqual([g.mosse,g.fen,famiglia],[r.mosse,r.fen,r.famiglia])
      assert(attese.delete([chi,avversario,apertura,bianco].join('/')))
      assert.equal(nero,bianco === chi ? avversario : chi)
      const e = chiusure.get(id)
      assert.equal(e.digest,digest(g))
      assert.equal(e.flusso,g.flusso)
      const esito = risultato(g,pgn[id-1])
      const incontro = incontri[finale ? avversario : chi] ??= {}
      controllaPartita(g,c,ricerche,riusi,totale,perStrategia,incontro)
      partite.push({chi,avversario,bianco,nero,famiglia,esito})
    }
  }
  assert.equal(attese.size,0)
  for (const r of riusi) {
    const origine = ricerche.get(r.chiave)
    assert.equal(origine?.id,r.fonte)
    assert.equal(origine.risposta,r.risposta)
    assert(origine.s < r.s || (origine.s === r.s && origine.termine <= r.termine))
  }
  assert.equal(totale.ricerche,ricerche.size)
  assert.equal(totale.riusi,riusi.length)
  for (const k of ['ricerche','riusi','turni']) assert.equal(sim[k],totale[k])
  for (const t of [perStrategia,...Object.values(incontri)]) Object.values(t).forEach(completa)
  const anomalie = sim.anomalie
  assert(Number.isInteger(anomalie) && anomalie >= 0)
  assert.deepEqual(json(fase + '/costi.json'),{partite:partite.length,totale,perStrategia,anomalie})
  const ms = tempi.fasi.filter(t => t.nome.startsWith(fase + '/')).reduce((n,t) => n + t.ms,0)
  const costi = {partite:partite.length,ms,...totale,anomalie}
  return {partite,perStrategia,incontri,costi}
}

function punteggio(partite,giocatore) {
  const n = partite.length
  assert(n > 0)
  let vinte = 0, patte = 0
  for (const {esito,bianco,nero} of partite) {
    assert([bianco,nero].includes(giocatore))
    if (esito === '1/2-1/2') patte++
    else if ((esito === '1-0' ? bianco : nero) === giocatore) vinte++
  }
  const punti = (2 * vinte + patte) / 2
  return {n,vinte,patte,perse:n-vinte-patte,punti,percentuale:100*punti/n}
}

// Se più candidati arrivano primi, si controlla nell'ordine il genitore,
// il numero di decisioni e l'ordine iniziale. I punti si azzerano ogni volta.
function vincitore(prove) {
  const massimo = Math.max(...prove.map(p => p.punti))
  const pari = prove.filter(p => p.punti === massimo)
  if (pari.length === 1) return [pari[0],'punti']
  if (pari.includes(prove[0])) return [prove[0],'genitore']
  const minimo = Math.min(...pari.map(p => p.dimensione))
  const piccoli = pari.filter(p => p.dimensione === minimo)
  return [piccoli[0],piccoli.length === 1 ? 'dimensione' : 'ordine']
}

function generazione(fase,genitori) {
  const popolazione = json(fase + '/popolazione.json')
  const percorsi = fase === 'gen1' ? ['ER'] : ['E','R']
  assert.deepEqual(Object.keys(popolazione),percorsi)
  const strategie = {C:'C'}, fonti = {}, incontri = []
  for (const k of percorsi) {
    const elenco = popolazione[k].strategie
    const base = k === 'ER' ? {id:'A',albero:'A'} : genitori[k]
    assert.equal(elenco.length,5)
    assert.equal(popolazione[k].genitore,base.id)
    assert.deepEqual([elenco[0].id,elenco[0].albero],[base.id,base.albero])
    for (const {id,albero,dimensione:n} of elenco) {
      assert.equal(n,dimensione(albero))
      assert(n <= 3 && !equivalenti(albero,'C'))
      if (Object.hasOwn(strategie,id)) assert.deepEqual(strategie[id],albero)
      strategie[id] = albero
      const stessa = incontri.find(([chi]) => equivalenti(strategie[chi],albero))
      fonti[id] = stessa ? stessa[0] : id
      if (!stessa) incontri.push([id,'C'])
    }
    assert.equal(new Set(elenco.map(x => fonti[x.id])).size,5)
  }
  const pianoFase = {strategie,fonti,incontri}
  assert.deepEqual(json(fase + '/strategie.json'),pianoFase)
  const a = archivio(fase,pianoFase)
  const classifiche = {}, vincitori = {}, dettaglio = {}
  for (const k of percorsi) {
    const prove = popolazione[k].strategie.map(({id,dimensione},ordine) => {
      const fonte = fonti[id]
      const giocate = a.partite.filter(g => g.chi === fonte)
      assert.equal(giocate.length,48)
      return {id,fonte,ordine,dimensione,genitore:ordine === 0,...punteggio(giocate,fonte)}
    })
    const [prima,criterio] = vincitore(prove)
    const {id,fonte} = prima
    classifiche[k] = {prove,vincitore:id}
    for (const nome of k === 'ER' ? ['E','R'] : [k]) vincitori[nome] = {id,albero:strategie[id]}
    dettaglio[k] = {genitore:prove[0].id,vincitore:id,criterio,guadagnoSulGenitore:prima.punti-prove[0].punti,
      punti:prove.map(p => [p.id,p.punti]),esito:prima,costoVincitore:a.perStrategia[fonte]}
  }
  const selezione = {classifiche,vincitori,partite:a.partite.length}
  assert.deepEqual(json(fase + '/selezione.json'),selezione)
  return {selezione,riepilogo:{costi:a.costi,percorsi:dettaglio}}
}

// Mulberry32. Un solo vettore di 24 estrazioni per replica viene usato
// per tutti i confronti. Ogni estrazione vale le quattro partite di famiglia.
// Istogrammi in mezzi punti interi, senza interpolazione fra i ranghi.
function bootstrap(righe,validi) {
  const famiglie = Object.keys(righe).sort()
  const distribuzioni = dizionario(validi,() => new Uint32Array(193))
  let stato = 18081
  function indice() {
    stato = (stato + 0x6d2b79f5) >>> 0
    let x = Math.imul(stato ^ (stato >>> 15), stato | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return Math.floor(((x ^ (x >>> 14)) >>> 0) * 24 / 4294967296)
  }
  for (let b=0; b<10000; b++) {
    const pesi = new Uint8Array(24)
    for (let i=0; i<24; i++) pesi[indice()]++
    for (const k of validi) {
      const mezzo = famiglie.reduce((t,f,i) => t + pesi[i] * 2 * righe[f][k].punti, 0)
      distribuzioni[k][mezzo]++
    }
  }
  return dizionario(validi,k => {
    const ic = [250,9750].map(rango => {
      let i = 0, cumulata = distribuzioni[k][0]
      while (cumulata < rango) cumulata += distribuzioni[k][++i]
      assert(i <= 192)
      return 100 * i / 192
    })
    return {ic,includePareggio:ic[0] <= 50 && ic[1] >= 50}
  })
}

function finale(vincitori,anomalieStudio) {
  const strategie = {E:vincitori.E.albero,C:'C',A:'A',S:'S',R:vincitori.R.albero}
  const incontri = [], fonti = {}
  for (const k of sfidanti) {
    const stessa = ['E',...incontri.map(p => p[1])].find(id => equivalenti(strategie[id],strategie[k]))
    fonti[k] = stessa === 'E' ? null : stessa ?? k
    if (!stessa) incontri.push(['E',k])
  }
  const pianoFase = {strategie,fonti,incontri}
  assert.deepEqual(json('finale/strategie.json'),pianoFase)
  const a = archivio('finale',pianoFase)
  assert(a.partite.length <= 384)
  const validi = sfidanti.filter(k => fonti[k])
  const partite = dizionario(validi,k => a.partite.filter(g => g.avversario === fonti[k]))
  for (const k of validi) assert.equal(partite[k].length,96)
  const famiglie = [...new Set(a.partite.map(g => g.famiglia))].sort()
  assert.equal(famiglie.length,24)
  const righe = dizionario(famiglie,f => dizionario(sfidanti,k => {
    if (!fonti[k]) return null
    const quattro = partite[k].filter(g => g.famiglia === f)
    assert.equal(quattro.length,4)
    return punteggio(quattro,'E')
  }))
  const intervalli = bootstrap(righe,validi)
  const prove = dizionario(sfidanti,k => fonti[k]
    ? {fonte:fonti[k],...punteggio(partite[k],'E'),...intervalli[k]} : {identico:true})
  const modalita = modi.filter(t => a.perStrategia.E.modalita[t].turni > 0)
  const anomalie = anomalieStudio + a.costi.anomalie
  const candidato = anomalie === 0 && modalita.length >= 2 &&
    sfidanti.every(k => fonti[k] && prove[k].vinte > prove[k].perse)
  const verdetto = candidato ? 'E candidato da confermare, C-PVS resta stabile' : 'E non candidato, si conserva C-PVS'
  const esito = {primaria:'R',prove,modalita,anomalie,candidato,partite:a.partite.length,
    seme:18081,repliche:10000,righe,verdetto}
  assert.deepEqual(json('finale/esito.json'),esito)
  const confronti = dizionario(['R','C','A','S'],k => {
    const fonte = fonti[k]
    if (!fonte) return prove[k]
    const costi = a.incontri[fonte]
    return {...prove[k],E:costi.E,avversario:costi[fonte]}
  })
  const riepilogo = {primaria:'R',confronti,costi:a.costi,E:a.perStrategia.E,modalita,anomalie,candidato,verdetto}
  return {esito,riepilogo}
}

function verifica() {
  const riepilogo = {stato:tempi.stato,msCumulati:tempi.ms,fasi:{}}
  const generazioni = []
  let sviluppo = 0, anomalie = 0, vincitori
  for (const fase of ['gen1','gen2','gen3','finale']) {
    const ultimo = fase === 'finale' ? 'esito' : 'selezione'
    if (!presente(fase + '/' + ultimo + '.json') ||
        (fase === 'finale' && (!presente('esito.json') || tempi.stato !== 'conclusa'))) {
      assert(tempi.stato !== 'conclusa' || json('esito.json').arresto === 'calendario',
        'Fase assente in una campagna dichiarata conclusa')
      return {...riepilogo,interruzione:fase,sviluppoCompletato:sviluppo}
    }
    if (fase === 'finale') break
    const g = generazione(fase,vincitori)
    riepilogo.fasi[fase] = g.riepilogo
    generazioni.push(g.selezione)
    vincitori = g.selezione.vincitori
    sviluppo += g.selezione.partite
    anomalie += g.riepilogo.costi.anomalie
  }
  assert(sviluppo <= 1200 && generazioni[0].partite === 240)
  assert.deepEqual(json('finalisti.json'),vincitori)
  const f = finale(vincitori,anomalie)
  const {partite,prove,candidato,verdetto} = f.esito
  assert.deepEqual(json('esito.json'),{impronta,arresto:'piano completato',sviluppo,generazioni,
    vincitori,finale:partite,prove,candidato,verdetto})
  const totale = {partite:0,...contatore()}
  for (const x of [...Object.values(riepilogo.fasi),f.riepilogo])
    for (const k of Object.keys(totale)) totale[k] += x.costi[k]
  totale.nodiPerTurno = totale.nodi / totale.turni
  return {...riepilogo,sviluppo,vincitori,finale:f.riepilogo,totale}
}

console.log(JSON.stringify(verifica(),null,2))
