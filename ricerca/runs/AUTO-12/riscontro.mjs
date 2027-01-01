// Riscontro a posteriori della campagna AUTO-12. Nessuna dipendenza dal
// programma che ha prodotto il verdetto. Dati locali in sola lettura.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'

const file = nome => new URL(nome, import.meta.url)
const leggi = nome => readFileSync(file(nome))
const testo = nome => gunzipSync(leggi(nome)).toString('utf8')
const sha = x => createHash('sha256').update(x).digest('hex')
const digest = x => sha(JSON.stringify(x))
const griglia = (elenco,fn) => Object.fromEntries(elenco.map(k=>[k,fn(k)]))
const somma = v => v.reduce((a,b)=>a+b,0)
const T = 262144, semi = {B1:22011,B2:22012}
const dirette = ['E-A','E-C','E-R','R-A','R-C','E-B1','E-B2']
const piano = JSON.parse(leggi('piano.json')), v = JSON.parse(leggi('verdetto.json'))
const calendario = JSON.parse(leggi('calendario.json'))
const sim = JSON.parse(leggi('simultaneita.json')), c = sim.contesto
assert.deepEqual([v.schema,v.versione,v.stato,v.primaria,v.completa,v.coincidenti],
  ['andrea.auto12.verdetto',1,'completo','E-A',true,false])
assert.deepEqual([v.partite,sim.partite,calendario.length,v.anomalie,sim.anomalie],[1440,1440,1440,0,0])
assert.deepEqual([sim.massimoPartite,sim.massimoRicerche],[12,12])
assert(sim.nsDodici>0)
assert.equal(v.manifesto,piano.manifesto)
assert.equal(v.manifesto,piano.attese.sha256)
for(const k of ['E','R']) assert.deepEqual(v.finalisti[k].genealogia,piano.attese.genealogie[k])
assert.equal(v.piano,sha(leggi('piano.json')))
assert.equal(c.impronta,v.piano)
assert.equal(c.calendario,digest(calendario))
assert.equal(c.pesi,piano.eseguibili.pesi)
const contesto = digest(c)

// Si controllano anche le uscite intere dei modelli sugli ingressi
// dei registri. Le utilità sono scalate con 8192² e la parità favorisce
// l'azione meno costosa.
function modello(id) {
  const b = leggi('modelli/'+id+'.txt'), impronta = sha(b)
  assert.equal(c.modello[id],impronta)
  assert.equal(piano.eseguibili.modelli[id],impronta)
  assert.equal(c.eseguibili[id],piano.eseguibili.politica)
  if (id==='E'||id==='R') assert.equal(v.finalisti[id].sha256,impronta)
  const [formato,...righe] = b.toString().trim().split('\n')
  const prezzo = id.startsWith('K') ? 1 : 32
  assert.equal(formato,'ANDREA03 20 16 6 '+prezzo)
  const pesi = righe.map(r=>r.split(' ').map(Number)), bias = pesi.pop()
  assert(pesi.length===16 && pesi.every(r=>r.length===27) && bias.length===6)
  return x=>{
    assert(x.length===20 && x.every(i=>Number.isSafeInteger(i)&&Math.abs(i)<=128))
    const s = bias.slice()
    for (const w of pesi) {
      const h = Math.max(0,x.reduce((z,a,j)=>z+a*w[j+1],w[0]))
      for(let j=0;j<6;j++) s[j]+=h*w[21+j]
    }
    const Q = 8192**2, limita = (a,m,M)=>Math.min(M*Q,Math.max(m*Q,a))
    function azione(f) {
      const utilita=[0]
      for(let i=0;i<1+Number(f>0);i++) {
        const beneficio=1024*limita(s[i],-1,1)+8*limita(s[i+2],0,1)
        utilita.push(beneficio-Math.max(1,prezzo/2**f)*limita(s[i+4],0,2))
      }
      return utilita.indexOf(Math.max(...utilita))
    }
    return {s,azione}
  }
}
assert.equal(c.eseguibili.C,piano.eseguibili.C)
assert.equal(c.modello.C,null)
const reti = griglia(['E','R','A','K0','K1','K2'],modello)
const input = JSON.parse(testo('input.json.gz'))
assert.equal(input.length,5330)
const tabella = Array.from({length:4},()=>[0,0,0])
for (const k of ['E','R']) {
  const firma=[]
  for(const {x,azioni} of input) {
    const {azione}=reti[k](x)
    for(let f=0;f<4;f++) {
      const a=azione(f)
      firma.push(a)
      if(k==='E') {
        assert.equal(a,azioni[f])
        tabella[f][a]++
      }
    }
  }
  assert.equal(sha(Buffer.from(firma)),v.finalisti[k].firma)
}
assert.deepEqual(tabella,v.tabella)
for(const [k,seme] of Object.entries(semi)) {
  assert.equal(c.strategie[k].seme,seme)
  assert.equal(c.strategie[k].sha256Input,digest(input))
}

// Ricostruzione delle estrazioni dalle sole coordinate e dal credito.
// I due byte più significativi sono letti senza conversione esadecimale.
const sorteggi={B1:0,B2:0}
function estrazione(k,radice,colore,turno,fascia) {
  sorteggi[k]++
  for(let i=0;;i++) {
    const arg=['AUTO-12/B/v1',semi[k],k,radice,colore,turno,i]
    const u=createHash('sha256').update(JSON.stringify(arg)).digest().readUInt16BE()
    if(u>=63960) continue
    const indice=u%5330
    return {indice,fascia,richiesta:input[indice].azioni[fascia]}
  }
}

// Controlli incrociati di PGN, id, chiusure, mosse e consumi UCI.
// Si conservano solo i dati dei turni necessari alle misure.
const pgn=testo('partite.pgn.gz').replace(/\n$/,'').split(/\n\n(?=\[Event ")/)
assert.equal(pgn.length,1440)
const chiusure=new Map()
for(const riga of testo('eventi.jsonl.gz').trimEnd().split('\n')) {
  const e=JSON.parse(riga)
  if(e.tipo!=='chiusura') continue
  assert(!chiusure.has(e.id))
  chiusure.set(e.id,e.digest)
}
assert.equal(chiusure.size,1440)
const fonti=new Map(), riusi=[]
let nodiFisici=0, nsFisici=0, nodiTotali=0
function turno(g,q,i,storia,conto) {
  const colore=q.ply%2?'bianco':'nero', k=g[colore]
  const {credito,numero}=conto[k], fascia=Math.min(3,Math.floor(credito/T))
  assert.equal(q.engine,k)
  assert.equal(q.ply,storia.length+1)
  assert.equal(q.position,'position startpos moves '+storia.join(' '))
  assert.equal(q.creditoPrima,credito)
  assert.equal(q.go,'go nodes '+T)
  assert.equal(q.lines.at(-1),'bestmove '+q.move)
  const tr=q.lines.filter(s=>s.startsWith('info string auto03 '))
  const estr=Object.hasOwn(semi,k)?estrazione(k,g.apertura,colore,numero+1,fascia):null
  assert.deepEqual(q.estrazione,estr)
  const processo=estr?'K'+estr.richiesta:k
  assert.equal(q.processo,processo)
  const politica=digest([k,c.strategie[k],processo,c.modello[processo],
    estr && [g.apertura,colore,numero+1,q.estrazione]])
  assert.equal(q.politica,politica)
  const totale=q.lines.find(s=>s.startsWith('info string total nodes '))
  assert(totale.includes(' mode PVS ') && totale.includes(' ttbytes 125829120 '))
  const nodi=Number(totale.split(' ')[4]), d=Number(totale.match(/ decisions (\d+)/)[1])
  assert.equal(nodi,q.nodi)
  assert(nodi>0 && d>0 && d<=128)
  let utile=null, livelli=0
  for(const s of q.lines) if(s.startsWith('info depth ')) {
    const [,a,b,mossa]=s.match(/^info depth (\d+) .* nodes (\d+) time \d+ pv (\S+)$/)
    assert.equal(+a,++livelli)
    if(+a<128 && +b>=65536 && +b<T) utile??={d:+a,n:+b,mossa}
  }
  assert.equal(livelli,d)
  assert.deepEqual(q.utile,utile)
  let azione=1
  if(k!=='C') {
    assert.equal(tr.length,1)
    const t=JSON.parse(tr[0].slice('info string auto03 '.length))
    assert.deepEqual(q.traccia,t)
    assert.equal(t.credito,credito)
    if(utile) {
      const rete=reti[processo](t.x)
      assert.deepEqual(t.s,rete.s)
      azione=rete.azione(fascia)
    }
    assert.equal(t.a,azione)
  } else assert.equal(tr.length,0)
  assert.equal(q.effettiva,azione)
  if(estr) assert.equal(azione,utile?estr.richiesta:1)
  const tetto=azione?azione*T:utile.n
  assert(nodi===tetto || (d===128 && nodi<tetto))
  assert(azione!==2 || credito>=T)
  const saldo=credito+T-nodi
  assert(saldo>=0 && saldo===q.creditoDopo)
  conto[k]={credito:saldo,numero:numero+1}
  nodiTotali+=nodi
  const [sessione,inizio,fine,da]=g.tempi[i]
  const ricerca=digest([politica,credito,q.position,q.fen,q.options,q.go,q.tipo,q.timeoutMs])
  const risposta=digest([q.lines,q.ns])
  if(da===undefined) {
    assert(!fonti.has(ricerca) && inizio+q.ns<=fine)
    fonti.set(ricerca,{id:g.id,risposta,sessione,fine})
    nodiFisici+=nodi
    nsFisici+=q.ns
  } else {
    assert(da!==g.id && inizio===fine)
    riusi.push({da,ricerca,risposta,sessione,fine})
  }
  storia.push(q.move)
  return {k,nodi,utile:!!utile,azione,fascia,credito,saldo,mossa:q.move}
}

const partite=[], radici=new Map(), chiavi=new Set()
const lotti=Array.from({length:45},(_,i)=>String(1+i*32).padStart(4,'0')+'.jsonl.gz')
assert.deepEqual(readdirSync(file('uci/')).sort(),lotti)
for(const nome of lotti) {
  const righe=testo('uci/'+nome).trimEnd().split('\n')
  assert.equal(righe.length,32)
  for(const riga of righe) {
    const g=JSON.parse(riga), id=partite.length+1, r=calendario[id-1]
    assert.equal(g.id,id)
    assert.equal(sha(riga),chiusure.get(id))
    for(const [k,x] of Object.entries(r)) assert.deepEqual(g[k],x)
    assert.deepEqual([g.contesto,g.impronta,g.calendario,g.modello,g.eseguibili,g.pesi],
      [contesto,v.piano,c.calendario,c.modello,c.eseguibili,c.pesi])
    const {chi,avversario,apertura,famiglia,mosse,fen,comune}=r
    const serie=chi+'-'+avversario, colore=r.bianco===chi?'bianco':'nero'
    assert.equal(comune,apertura<=96)
    assert(Number.isInteger(apertura) && apertura>=1 && apertura<=144)
    assert(dirette.includes(serie) && (comune||serie==='E-A'))
    assert.deepEqual([chi,avversario].sort(),[r.bianco,r.nero].sort())
    const codice=[serie,apertura,colore].join('/')
    assert(!chiavi.has(codice))
    chiavi.add(codice)
    const radice={famiglia,mosse,fen,comune}
    if(radici.has(apertura)) assert.deepEqual(radici.get(apertura),radice)
    else radici.set(apertura,radice)
    const p=pgn[id-1]
    assert.equal(p,g.pgn)
    const tag=Object.fromEntries(Array.from(p.matchAll(/^\[(\w+) "(.*)"\]$/gm),m=>[m[1],m[2]]))
    assert.deepEqual([tag.Round,tag.White,tag.Black,tag.Result,tag.Termination],
      [String(id),r.bianco,r.nero,g.result,g.reason])
    assert.equal(p.trimEnd().split(/\s+/).at(-1),tag.Result)
    const bianchi={'1-0':2,'1/2-1/2':1,'0-1':0}[tag.Result]
    assert(Number.isInteger(bianchi))
    const mezzi=colore==='bianco'?bianchi:2-bianchi
    const storia=[...mosse], conto=griglia([chi,avversario],()=>({credito:0,numero:0}))
    assert(g.replies.length && g.replies.length===g.tempi.length)
    const turni=g.replies.map((q,i)=>turno(g,q,i,storia,conto))
    partite.push({serie,chi,avversario,colore,apertura,famiglia,comune,mezzi,turni})
  }
}
for(const {da,ricerca,risposta,sessione,fine} of riusi) {
  const x=fonti.get(ricerca)
  assert(x && x.id===da && x.risposta===risposta)
  assert(x.sessione<sessione || (x.sessione===sessione && x.fine<=fine))
}
assert.deepEqual([sim.turni,sim.riusi,sim.ricerche],[fonti.size+riusi.length,riusi.length,fonti.size])
const spesa={turni:fonti.size+riusi.length,nodi:nodiTotali,nodiFisici,nsFisici,riusi:riusi.length,
  ricerche:fonti.size,nodiPerTurno:nodiTotali/(fonti.size+riusi.length)}
assert.deepEqual(spesa,v.spesa)
const aperture=[...radici.values()]
assert.equal(new Set(aperture.map(a=>a.fen)).size,144)
const famiglie=[...new Set(aperture.map(a=>a.famiglia))].sort()
assert.equal(famiglie.length,24)
for(const f of famiglie) {
  const a=aperture.filter(x=>x.famiglia===f)
  assert.equal(a.length,6)
  assert.equal(a.filter(x=>x.comune).length,4)
}

const serie=griglia(dirette,k=>partite.filter(g=>g.serie===k))
serie['E-A-comuni']=serie['E-A'].filter(g=>g.comune)
serie['E-B']=serie['E-B1'].concat(serie['E-B2'])
const mezzi=griglia(Object.keys(serie),k=>famiglie.map(f=>somma(
  serie[k].filter(g=>g.famiglia===f).map(g=>g.mezzi))))
for(const k of ['A','C']) {
  const e=mezzi[k==='A'?'E-A-comuni':'E-C']
  mezzi[k]=e.map((m,i)=>m-mezzi['R-'+k][i])
}
mezzi.media=mezzi.A.map((m,i)=>m+mezzi.C[i])

// Confrontiamo anche le righe per colore e famiglia. Prepariamo i dati
// per il bootstrap dei due colori sullo stesso insieme di estrazioni.
const dettaglio=JSON.parse(leggi('famiglie.json'))
assert.deepEqual(Object.keys(dettaglio.perFamiglia).sort(),famiglie)
assert.deepEqual(Object.keys(dettaglio.differenze.perFamiglia).sort(),famiglie)
for(const colore of ['bianco','nero']) {
  for(const [k,giochi] of Object.entries(serie)) {
    const elenco=giochi.filter(g=>g.colore===colore)
    mezzi[k+'/'+colore]=famiglie.map(f=>somma(elenco.filter(g=>g.famiglia===f).map(g=>g.mezzi)))
  }
  for(const k of ['A','C','media']) {
    const valore=(k,i)=>mezzi[k+'/'+colore][i]
    mezzi[k+'/'+colore]=famiglie.map((_,i)=>k==='media'?valore('A',i)+valore('C',i):
      valore(k==='A'?'E-A-comuni':'E-C',i)-valore('R-'+k,i))
  }
}

// Bootstrap indipendente per molteplicità di ciascuna famiglia.
// I percentili si leggono dalle frequenze cumulate dei mezzi punti.
assert.deepEqual([v.seme,v.repliche],[22081,10000])
const istogrammi=griglia(Object.keys(mezzi),()=>new Map())
for(let i=0;i<10000;i++) {
  const frequenze=new Uint8Array(24)
  for(let j=1;j<=24;j++) {
    // Mulberry32, stato in funzione del numero assoluto di estrazione.
    const z=(22081+Math.imul(i*24+j,0x6d2b79f5))>>>0
    const a=Math.imul(z^(z>>>15),z|1)
    const b=(a+Math.imul(a^(a>>>7),a|61))^a
    const u=(b^(b>>>14))>>>0
    frequenze[Math.floor(24*u/2**32)]++
  }
  for(const [k,h] of Object.entries(istogrammi)) {
    const x=frequenze.reduce((t,q,j)=>t+q*mezzi[k][j],0)
    h.set(x,1+(h.get(x)??0))
  }
}
function misura(k,n,parita) {
  const h=istogrammi[k], valori=[...h.keys()].sort((a,b)=>a-b)
  const ic=[250,9750].map(pos=>{
    for(const x of valori) if((pos-=h.get(x))<=0) return 50*x/n
    assert.fail('Percentile mancante')
  })
  const includePareggio=ic[0]<=parita && ic[1]>=parita
  const lettura=includePareggio?'incerto':ic[0]>parita
    ?(parita?'favorevole':'favorevole a E'):(parita?'sconfitta':'favorevole a R')
  return {ic,includePareggio,lettura}
}
const prove=griglia(Object.keys(serie),k=>{
  const n=serie[k].length
  assert.equal(n,k==='E-A'?288:k==='E-B'?384:192)
  const [perse,patte,vinte]=[0,1,2].map(x=>serie[k].filter(g=>g.mezzi===x).length)
  const punti=somma(mezzi[k])/2
  assert.equal(punti,vinte+patte/2)
  return {n,vinte,patte,perse,punti,percentuale:100*punti/n,...misura(k,n,50)}
})
const differenze=griglia(['A','C','media'],k=>{
  const n=k==='media'?384:192
  return {n,pp:50*somma(mezzi[k])/n,...misura(k,n,0)}
})
assert.deepEqual(prove,v.prove)
assert.deepEqual(differenze,v.differenze)

// Ogni riga pubblicata deve coincidere con il proprio sottoinsieme
// dei risultati del PGN. Le differenze usano solo le radici comuni.
for(const f of [null,...famiglie]) {
  const misure=f===null?dettaglio.totale:dettaglio.perFamiglia[f]
  const delta=f===null?dettaglio.differenze.totale:dettaglio.differenze.perFamiglia[f]
  for(const colore of [null,'bianco','nero']) {
    const riga=x=>colore?x[colore]:x
    const ic=(k,n,p)=>f===null?misura(colore?k+'/'+colore:k,n,p):{}
    function controlla(valore,atteso) {
      const {bianco,nero,...tutti}=riga(valore)
      assert.deepEqual(tutti,atteso)
    }
    const punti={}
    for(const [k,giochi] of Object.entries(serie)) {
      const a=giochi.filter(g=>(colore===null||g.colore===colore) && (f===null||g.famiglia===f))
      const [perse,patte,vinte]=[0,1,2].map(x=>a.filter(g=>g.mezzi===x).length)
      const n=a.length
      punti[k]=vinte+patte/2
      controlla(misure[k],{n,vinte,patte,perse,punti:punti[k],percentuale:100*punti[k]/n,...ic(k,n,50)})
    }
    const A=punti['E-A-comuni']-punti['R-A'], C=punti['E-C']-punti['R-C']
    for(const [k,scarto] of Object.entries({A,C,media:A+C})) {
      const n=(f===null?96:4)*(colore?1:2)*(k==='media'?2:1)
      controlla(delta[k],{n,pp:100*scarto/n,...ic(k,n,0)})
    }
  }
}

// Appaiamento effettuato dopo il conteggio per famiglia, su chiavi
// di radice e colore. Nessuna sequenza identica viene esclusa.
function confronta(coppie) {
  const x={n:coppie.length,sequenzeIdentiche:0,esitiUguali:0,miglioriE:0,peggioriE:0,
    puntiE:0,puntiR:0,prime:{azione:0,saldoDopo:0,saldoPrima:0,mossa:0},
    creditoUguale:{turni:0,azioniDiverse:0,mosseDiverse:0},creditoDiverso:{turni:0,azioniDiverse:0,mosseDiverse:0}}
  for(const [e,r] of coppie) {
    const delta=e.mezzi-r.mezzi
    x[delta===0?'esitiUguali':delta>0?'miglioriE':'peggioriE']++
    x.puntiE+=e.mezzi/2
    x.puntiR+=r.mezzi/2
    const diverse=new Set()
    for(const [i,t] of e.turni.entries()) {
      const u=r.turni[i]
      if(t.k!=='E') {
        assert.deepEqual(t,u)
        continue
      }
      assert.equal(u.k,'R')
      const a=t.credito===u.credito?x.creditoUguale:x.creditoDiverso
      a.turni++
      if(t.azione!==u.azione) {diverse.add('azione');a.azioniDiverse++}
      if(t.credito!==u.credito) diverse.add('saldoPrima')
      if(t.saldo!==u.saldo) diverse.add('saldoDopo')
      if(t.mossa!==u.mossa) {diverse.add('mossa');a.mosseDiverse++;break}
    }
    for(const k of diverse) x.prime[k]++
    if(!diverse.has('mossa')) {
      assert(e.turni.length===r.turni.length && delta===0)
      x.sequenzeIdentiche++
    }
  }
  return {...x,pp:100*(x.puntiE-x.puntiR)/x.n}
}
const coppie=griglia(['A','C'],k=>serie['R-'+k].map(r=>[
  serie['E-'+k].find(g=>g.apertura===r.apertura && g.colore===r.colore),r]))
coppie.totale=[...coppie.A,...coppie.C]
const appaiate=griglia(Object.keys(coppie),k=>confronta(coppie[k]))
assert.deepEqual(v.appaiate,appaiate)
assert.equal(appaiate.totale.pp,differenze.media.pp)


// Ricalcolo per giocatore. La fascia finale è quella prima dell'ultimo
// turno proprio. Le soglie si applicano ai totali di ogni replica.
const azioni=['arresti','ordinarie','estensioni']
const dividi=(a,b)=>b?a/b:null
function profilo(giochi,k,fascia=null) {
  let turni=0,nodi=0,partiteConcluse=0,creditoResiduo=0
  const conti=[0,0,0]
  for(const g of giochi) {
    const propri=g.turni.filter(t=>t.k===k)
    for(const t of propri) if(fascia===null || t.fascia===fascia) {
      turni++
      nodi+=t.nodi
      if(t.utile) conti[t.azione]++
    }
    const ultimo=propri.at(-1)
    if(fascia===null || ultimo?.fascia===fascia) {
      partiteConcluse++
      creditoResiduo+=ultimo?.saldo??0
    }
  }
  if(fascia===null) assert.equal(creditoResiduo,turni*T-nodi)
  const utili=somma(conti), senzaPunto=turni-utili
  const [arresti,ordinarie,estensioni]=conti
  return {turni,nodi,utili,senzaPunto,arresti,ordinarie,estensioni,partiteConcluse,creditoResiduo,
    frequenze:griglia(azioni,k=>dividi(100*conti[azioni.indexOf(k)],utili)),
    nodiPerTurno:dividi(nodi,turni),senzaPuntoPercento:dividi(100*senzaPunto,turni),
    creditoMedioResiduo:dividi(creditoResiduo,partiteConcluse)}
}
const consumi=griglia(Object.keys(serie).filter(k=>k!=='E-B'),k=>{
  const giochi=serie[k]
  return griglia([giochi[0].chi,giochi[0].avversario],id=>profilo(giochi,id))
})
assert.deepEqual(consumi,v.confronto.serie)

function scarti(giochi,k,fascia=null) {
  const E=profilo(giochi,'E',fascia), B=profilo(giochi,k,fascia)
  const entroTolleranza={}, scarti={}
  for(const campo of ['nodi',...azioni]) {
    const relativo=campo==='nodi', nome=relativo?'nodiPercento':campo+'PP'
    const d=relativo?'turni':'utili'
    if(!E[d] || !B[d] || (relativo && !E.nodi)) {
      scarti[nome]=entroTolleranza[nome]=null
      continue
    }
    const b=BigInt(B[campo])*BigInt(E[d]), e=BigInt(E[campo])*BigInt(B[d])
    const scala=relativo?e:BigInt(B[d])*BigInt(E[d])
    scarti[nome]=Number((b-e)*100n)/Number(scala)
    entroTolleranza[nome]=(b>e?b-e:e-b)*20n<=scala
  }
  const delta=k=>B[k]===null || E[k]===null?null:B[k]-E[k]
  const altriScarti={senzaPuntoPP:delta('senzaPuntoPercento'),creditoMedioResiduo:delta('creditoMedioResiduo')}
  return {E,B,scarti,entroTolleranza,altriScarti}
}
const controlli=griglia(['B1','B2'],k=>{
  const nome='E-'+k, giochi=serie[nome]
  const totale=scarti(giochi,k)
  const fasce=griglia(['0','1','2','3+'],f=>scarti(giochi,k,Number(f[0])))
  const comparabile=Object.values(totale.entroTolleranza).every(x=>x===true)
  assert.deepEqual(v.confronto.repliche[nome],{...totale,fasce,comparabile})
  return {comparabile,scarti:totale.scarti}
})
assert.deepEqual(v.confronto.tolleranze,{nodiPercento:5,arrestiPP:5,ordinariePP:5,estensioniPP:5})
const comparabile=controlli.B1.comparabile && controlli.B2.comparabile
assert.equal(v.comparabile,comparabile)
assert.equal(v.confronto.comparabile,comparabile)
assert.equal(v.attribuzioneSospesa,!comparabile)
const passa=k=>prove[k].ic[0]>50
const criteri={
  E:{completa:true,regolare:true,controlloB1:controlli.B1.comparabile,controlloB2:controlli.B2.comparabile,
    limiteA:passa('E-A'),limiteC:passa('E-C'),limiteR:passa('E-R'),limiteB:passa('E-B'),
    puntiB1:prove['E-B1'].punti>96,puntiB2:prove['E-B2'].punti>96},
  R:{completa:true,regolare:true,limiteA:passa('R-A'),limiteC:passa('R-C')}
}
assert.deepEqual(v.criteri,criteri)
const bocciati=k=>Object.values(criteri[k]).filter(x=>!x).length
const candidatoE=!bocciati('E'), segnalaR=!bocciati('R')
for(const k of ['E','R']) assert.equal(v.esclusioni[k].length,bocciati(k))
assert.deepEqual([v.candidatoE,v.segnalaR,v.vantaggioEvolutivo],[candidatoE,segnalaR,prove['E-R'].lettura])
assert.equal(v.verdetto,(candidatoE?'E resta candidato.':'Si mantengono A e C.')+
  (segnalaR?' R è segnalato per una conferma indipendente.':' R non supera i criteri di conferma.'))

const riassunto={conforme:true,piano:v.piano,sha256Verdetto:sha(leggi('verdetto.json')),partite:partite.length,
  spesa,sorteggi,famiglie:famiglie.length,repliche:10000,
  prove:griglia(Object.keys(prove),k=>({punti:prove[k].punti,n:prove[k].n,ic:prove[k].ic})),
  differenze,appaiate:appaiate.totale,controlli,candidatoE,segnalaR}
process.stdout.write(JSON.stringify(riassunto,null,2)+'\n')
