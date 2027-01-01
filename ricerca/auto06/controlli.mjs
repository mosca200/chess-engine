// Ricostruzione delle sole osservazioni di sviluppo di AUTO-05.
// Non usa segnali delle finali e non effettua ricerche.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { position } from '../banco/partite.mjs'
import { parse } from '../banco/risposta.mjs'
import { controlla, gameFromStart, go, hash, opzioni, p, peso, root, sha } from '../auto01/comune.mjs'
import { valuta } from '../auto04/diagnosi.mjs'
import { punteggio } from '../auto04/esito.mjs'
import { decidi, seleziona } from '../auto05/esito.mjs'
import { limiti } from '../auto05/partite.mjs'

const file=nome=>join(root,'runs/AUTO-05',nome)
const indice='6695d404756fff87afd257bc04480ea3bf1282b6aae77b4ed3d2e945edbdcda1'
const impronta='d86db184879444d1bf6bdb47046c9953a2a2d73235fe0805c7f0155aa4ab2d63'
const risultato={'1-0':1,'0-1':0,'1/2-1/2':.5}
const chiave=(partita,ply)=>partita+'/'+ply
const somma=(righe,f)=>righe.reduce((s,r)=>s+f(r),0)

function archivio() {
  const elenco=readFileSync(file('SHA256SUMS'))
  assert.equal(sha(elenco),indice)
  const firme=new Map(elenco.toString().trimEnd().split('\n').map(s=>s.split('  ').reverse()))
  function apri(nome) {
    const b=readFileSync(file(nome))
    assert.equal(sha(b),firme.get(nome),nome)
    return nome.endsWith('.gz')?gunzipSync(b):b
  }
  const json=nome=>JSON.parse(apri(nome))
  assert.equal(firme.get('piano.json'),impronta)
  const {eseguibili}=json('piano.json')
  assert.equal(hash(peso),eseguibili.pesi)
  const reti={C:null}
  const firmeReti={C:eseguibili.pesi}
  function rete(nome) {
    if(Object.hasOwn(reti,nome)) return
    assert.match(nome,/^[DR][1-6][1-4]$/)
    const percorso=nome+'/rete.bin'
    firmeReti[nome]=sha(apri(percorso))
    reti[nome]=file(percorso)
  }
  function partite(fase,k,a,b,n) {
    const {partite,ruoli}=json(fase+'/calendario.json')
    const {inizio,fine,fonte,inversa}=ruoli[k]
    assert.deepEqual([ruoli[k].a,ruoli[k].b,fonte,inversa,fine-inizio],[a,b,k,false,n])
    const {contesto:c,anomalie,partite:numero}=json(fase+'/simultaneita.json')
    assert.deepEqual([anomalie,numero,c.numero,c.impronta,c.base,c.limiti,c.calendario],
      [0,partite.length,partite.length,impronta,eseguibili.pesi,limiti,sha(JSON.stringify(partite))])
    for(const nome of new Set([a,b])) {
      assert.equal(c.pesi[nome],firmeReti[nome])
      assert.equal(c.eseguibili[nome],nome==='C'?eseguibili.C:eseguibili.politica)
    }
    const selezionate=partite.slice(inizio,fine)
    // Per ripetere seleziona bastano il calendario di studio e il suo pool.
    if(fase.startsWith('studio')) return selezionate
    const lotto=32*Math.floor(inizio/32)
    assert(fine<=lotto+32)
    const path=fase+'/uci/'+String(lotto+1).padStart(4,'0')+'.jsonl.gz'
    const righe=apri(path).toString().trimEnd().split('\n')
    assert.equal(righe.length,Math.min(32,partite.length-lotto))
    return selezionate.map((r,j)=>{
      assert.equal(r.id,inizio+j+1)
      const g=JSON.parse(righe[r.id-lotto-1])
      for(const [nome,valore] of Object.entries(r)) assert.deepEqual(g[nome],valore)
      for(const nome of ['impronta','eseguibili','pesi']) assert.deepEqual(g[nome],c[nome])
      assert.deepEqual(g.options,opzioni)
      assert.equal(g.go,'go nodes '+go)
      assert(Object.hasOwn(risultato,g.result))
      return g
    })
  }
  return {json,rete,reti,firmeReti,partite}
}

// Rigioco lineare da startpos. La mappa conserva l'ordine originale del
// campione per la riproduzione esatta delle medie in virgola mobile.
export function ricostruisci(prefisso,genitore,pool,partite,v) {
  const richieste=new Map(pool.map(x=>[chiave(x.partita,x.ply),x]))
  assert.equal(richieste.size,pool.length)
  const raccolte=new Map()
  for(const g of partite) {
    assert(g.bianco===genitore && g.nero===genitore)
    const ref=gameFromStart(g.mosse)
    assert.equal(ref.board.fen(),g.fen)
    const analisi=g.replies.map(q=>parse(q,'PVS'))
    for(const [j,q] of g.replies.entries()) {
      const k=chiave(g.id,ref.moves.length+1), r=richieste.get(k), a=analisi[j]
      assert.equal(q.engine,genitore)
      assert.equal(q.ply,ref.moves.length+1)
      assert.equal(q.position,position(ref.moves))
      assert.equal(q.go,'go nodes '+go)
      assert.equal(q.timeoutMs,limiti.timeoutMs)
      assert.equal(a.ttbytes,limiti.ttMiB*1024**2)
      assert(a.nodes===go || (a.nodes>0 && a.nodes<go && a.decisions===128))
      assert.equal(a.move,q.move)
      if(r) {
        const {levels,move}=controlla(q,ref,go)
        assert(levels.length>=2 && Math.abs(levels.at(-1).lower)<28001)
        assert.equal(move,r.giocata)
        assert.equal(r.famiglia,g.famiglia)
        assert.equal(r.fen,ref.board.fen())
        assert.equal(r.colore,ref.board.turn())
        assert.deepEqual(r.preferenze,levels.map(x=>x.move))
        assert.equal(r.oscillazione,Math.abs(levels.at(-1).lower-levels.at(-2).lower))
        assert.equal(r.previsione,p(v(r.fen)))
        const segno=r.colore==='w'?1:-1
        assert.equal(r.ricerca,p(segno*levels.at(-1).lower))
        const dopo=analisi[j+4]?.levels.at(-1)
        assert(dopo && dopo.lower===dopo.upper)
        assert.equal(r.seguito,p(segno*dopo.lower))
        assert.equal(r.esito,risultato[g.result])
        assert(!raccolte.has(k))
        raccolte.set(k,{...r,id:prefisso+'/'+k,storia:[...ref.moves],risposta:q})
      }
      ref.play(q.move)
    }
    assert.equal(ref.board.fen(),g.final)
    assert.deepEqual(ref.end(),{result:g.result,reason:g.reason})
  }
  assert.equal(raccolte.size,pool.length)
  return [...richieste.keys()].map(k=>raccolte.get(k))
}

export function coppia(giochi,genitore,scelta) {
  assert.equal(giochi.length,2)
  const [a,b]=giochi.toSorted((x,y)=>Number(y.bianco===scelta)-Number(x.bianco===scelta))
  assert.deepEqual([a.bianco,b.nero,a.nero,b.bianco],[scelta,scelta,genitore,genitore])
  for(const k of ['apertura','famiglia','fen','mosse']) assert.deepEqual(a[k],b[k])
  const storia=[...a.mosse]
  let prima=null, comuni=0
  while(comuni<a.replies.length && comuni<b.replies.length) {
    const x=a.replies[comuni], y=b.replies[comuni]
    const tratto=storia.length%2?'b':'w'
    const [variante,base]=tratto==='w'?[x,y]:[y,x]
    assert.equal(variante.engine,scelta)
    assert.equal(base.engine,genitore)
    for(const q of [x,y]) {
      assert.equal(q.position,position(storia))
      assert.equal(q.ply,storia.length+1)
      assert.equal(q.go,'go nodes '+go)
      assert.equal(q.move,parse(q,'PVS').move)
    }
    if(x.move!==y.move) {
      prima={ply:x.ply,tratto,storia,genitore:base.move,variante:variante.move}
      break
    }
    storia.push(x.move)
    comuni++
  }
  if(!prima) {
    assert.equal(a.replies.length,b.replies.length)
    for(const k of ['result','reason','final']) assert.equal(a[k],b[k])
  }
  const {punti}=punteggio(giochi,scelta)
  if(!prima) assert.equal(punti,1)
  return {apertura:a.apertura,famiglia:a.famiglia,libro:a.mosse.length,id:[a.id,b.id],
    comuni,identica:prima===null,prima,punti,esiti:[a.result,b.result]}
}

function riepilogo(giochi,genitore,scelta) {
  const coppie=[...Map.groupBy(giochi,g=>g.apertura).values()].map(g=>coppia(g,genitore,scelta))
  assert.equal(coppie.length,16)
  const prefissi=coppie.map(x=>x.comuni).sort((a,b)=>a-b)
  const identiche=coppie.filter(x=>x.identica)
  const totale=punteggio(giochi,scelta)
  const puntiIdentiche=somma(identiche,x=>x.punti)
  assert.equal(totale.punti,somma(coppie,x=>x.punti))
  return {...totale,identiche:identiche.length,divergenti:16-identiche.length,
    comuni:somma(coppie,x=>x.comuni),mediana:(prefissi[7]+prefissi[8])/2,
    minimo:prefissi[0],massimo:prefissi[15],puntiIdentiche,
    puntiDivergenti:totale.punti-puntiIdentiche,coppie}
}

export function controlli() {
  const {json,rete,reti,firmeReti,partite}=archivio(), cicli=[], linea=['C']
  const nomi=['D13','D23','D33','D41','D51','D61']
  let comune
  for(let i=1;i<=6;i++) {
    const dir='ciclo'+i+'/', genitore=linea.at(-1)
    assert.equal(genitore,i===6?'D51':'C')
    const {proposte}=json(dir+'D/ipotesi.json')
    const varianti=json(dir+'varianti.json')
    for(const {nome} of proposte) {
      rete(nome)
      assert.equal(varianti[nome].genitore,genitore)
      assert.equal(varianti[nome].sha256,firmeReti[nome])
    }
    const studio=json(dir+'D/studio.json.gz'), controllo=json(dir+'D/controllo.json.gz')
    assert.equal(studio.genitore,genitore)
    assert.equal(controllo.genitore,genitore)
    studio.partite=partite('studio'+i,'D',genitore,genitore,40)
    controllo.partite=partite('controllo'+i,'D',genitore,genitore,12)
    const storie=ricostruisci('D'+i,genitore,controllo.pool,controllo.partite,valuta(reti[genitore]))
    const selezione=seleziona(genitore,proposte,reti,studio,controllo)
    assert.deepEqual(selezione,json(dir+'D/selezione.json'))
    const {scelta}=selezione
    assert.equal(scelta,nomi[i-1])
    const giochi=partite('sfida'+i,'D',scelta,genitore,32)
    const sfida=riepilogo(giochi,genitore,scelta)
    const decisione=decidi(selezione,giochi,linea,reti)
    assert.deepEqual(decisione,json(dir+'decisioni.json').decisioni.D)
    if(decisione.accettata) linea.push(scelta)
    cicli.push({i,genitore,scelta,storie,selezione,sfida})
    if(i===6) {
      const r=json(dir+'R/controllo.json.gz')
      assert.equal(r.genitore,'R24')
      rete(r.genitore)
      assert.equal(firmeReti.R24,json('ciclo2/varianti.json').R24.sha256)
      const giochiR=partite('controllo6','R','R24','R24',12)
      comune=ricostruisci('R6','R24',r.pool,giochiR,valuta(reti.R24))
    }
  }
  assert.deepEqual(linea,['C','D51'])
  assert.equal(somma(cicli,x=>x.storie.length),2285)
  assert.equal(comune.length,372)
  const tutte=[...cicli.flatMap(c=>c.storie),...comune]
  assert.equal(new Set(tutte.map(x=>x.id)).size,tutte.length)
  return {cicli,comune}
}
