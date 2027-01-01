// Lettura autonoma dei verbali completi, senza motore né moduli del progetto.
// Legalità e prove di fine partita sono affidate al rigioco principale.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'

const sha=x=>createHash('sha256').update(x).digest('hex')
const leggi=nome=>readFileSync(join(import.meta.dirname,nome))
const testo=nome=>gunzipSync(leggi(nome)).toString()
const json=nome=>JSON.parse(nome.endsWith('.gz')?testo(nome):leggi(nome))
const pari=assert.deepEqual
function campi(x,attesi) {
  for(const [k,v] of Object.entries(attesi)) pari(x[k],v,k)
}
const metodi=['PVS','AlphaBeta','SogliaConferma'], quota=262144, profonda=2097152
const piano=leggi('piano.json')
campi(JSON.parse(piano),{mandato:'46aa31fe1f09d9788a52deae802578dc4186ef88',quota,figlio:profonda,
  thread:1,ponder:false,ttMiB:120,riusoPrefissi:false,metodi,stabilita:45,margineCp:40,soglia:60})
const opzioni=modo=>['ucinewgame','setoption name SearchMode value '+modo,
  'setoption name TraceQuestions value false','setoption name ReuseDefense value false',
  'setoption name ProfileSearch value Off']

function esamina(q,modo,storia,limite) {
  campi(q,{position:'position startpos'+(storia.length?' moves '+storia.join(' '):''),
    go:'go nodes '+limite,timeoutMs:120000})
  const {lines,ns}=q
  assert(Number.isSafeInteger(ns) && ns>0)
  const m=lines.at(-1).match(/^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)$/)[1]
  assert.match(lines.at(-2),/^info string total nodes /)
  const t=lines.at(-2).split(' '), dati={}
  for(let i=3;i<t.length;i+=2) dati[t[i]]=t[i+1]
  const n=+dati.nodes, d=+dati.decisions, ms=+dati.time
  pari([dati.mode,+dati.ttbytes],[modo,120*1024**2])
  assert(n===limite || (n>0 && n<limite && d===128))
  const livelli=lines.filter(x=>x.startsWith('info depth ')).map(x=>x.split(' '))
  pari(livelli.length,d)
  let precedente=0
  for(const [i,l] of livelli.entries()) {
    const nodi=+l[l.indexOf('nodes')+1]
    assert(+l[2]===i+1 && nodi>precedente && nodi<=n)
    precedente=nodi
  }
  if(d) pari(livelli.at(-1).at(-1),m)
  const cp=[]
  if(modo==='PVS') {
    assert(d>0 && +dati.open===0)
    for(const l of livelli) {
      assert(l[3]==='score' && ['cp','mate'].includes(l[4]) && l[6]==='nodes')
      const v=+l[5]
      assert(Number.isInteger(v))
      cp.push(l[4]==='cp'?v:(v>0?30001:-30000)-2*v)
    }
  }
  return {m,n,d,ms,cp}
}

function confronto(a,b) {
  if(a===b) return {classe:'invariata',y:0}
  const vantaggio=b.cp-a.cp, prima=b.precedente-a.precedente
  const fascia=v=>v>=40?1:v<=-40?-1:0
  const classe=a.prova && b.prova?'dimostrata':!a.stabile || !b.stabile?'incerta':
    fascia(vantaggio)===0?'neutra':'stima'
  const y=classe==='dimostrata'?Math.sign(vantaggio):classe==='stima'?fascia(vantaggio):0
  return {classe,vantaggio,prima,cambio:fascia(vantaggio)!==fascia(prima),inversione:prima*vantaggio<0,y}
}

function bilancio(elenco) {
  const classi={invariata:0,dimostrata:0,stima:0,neutra:0,incerta:0}
  let guadagni=0,regressioni=0
  for(const {classe,y} of elenco) {
    classi[classe]++
    guadagni+=Number(y>0)
    regressioni+=Number(y<0)
  }
  const n=elenco.length, uguali=classi.invariata, diverse=n-uguali, incerti=classi.incerta
  return {n,uguali,diverse,guadagni,regressioni,neutri:diverse-incerti-guadagni-regressioni,
    incerti,saldo:guadagni-regressioni,classi}
}

function* verbali(blocco) {
  const firma=sha(JSON.stringify([sha(piano),blocco]))
  for(let i=0;i<blocco.storie.length;i+=128) {
    const s=testo(blocco.nome+'/uci/'+String(i+1).padStart(4,'0')+'.gz')
    pari(s.slice(0,65),sha(s.slice(65))+'\n')
    const lotto=JSON.parse(s.slice(65))
    pari(lotto.length,Math.min(128,blocco.storie.length-i))
    for(const v of lotto) {
      campi(v,{firma,completo:true})
      yield v
    }
  }
}

const memoria=new Map(), dialoghi={}, idVisti=new Set()
function verifica(blocco) {
  const {nome,storie,variante,genitore}=blocco
  const archivio=variante?testo('../AUTO-05/controllo'+nome[1]+'/uci/0001.jsonl.gz')
    .trimEnd().split('\n').map(s=>JSON.parse(s)):[]
  const richieste=genitore?['rete']:variante?['PVS','rete',...metodi.slice(1)]:metodi
  const costi={}, nuove=new Map(), registri=verbali(blocco)
  const totale=dialoghi[nome]={storie:storie.length,genitoriD:0,divergenti:0,treMosse:0,figli:0,
    terminali:0,nuoveRadici:0,nuoviFigli:0,riusiRadici:0,riusiFigli:0,nodiNuovi:0}
  totale.protezioni={}
  const righe=json(nome+'/giudizi.json.gz')
  pari(righe.length,storie.length)
  pari(new Set(storie.map(r=>r.storia.join(' '))).size,storie.length)
  for(const [i,r] of storie.entries()) {
    const {id,storia,partita,ply}=r, {figli,giudizi}=righe[i]
    const v=registri.next().value
    pari([v.id,righe[i].id,storia.length+1],[id,id,ply])
    assert(!idVisti.has(id))
    idVisti.add(id)
    const mosse={}
    if(variante) {
      const g=archivio.find(g=>g.id===partita), j=ply-1-g.mosse.length
      pari(id,[nome,partita,ply].join('/'))
      pari(g.options,opzioni('PVS'))
      pari(g.famiglia,r.famiglia)
      pari(storia,g.mosse.concat(g.replies.slice(0,j).map(x=>x.move)))
      pari(r.risposta,g.replies[j])
      campi(r.risposta,{engine:genitore??'R24',ply,move:r.giocata})
      pari(esamina(r.risposta,'PVS',storia,quota).m,r.giocata)
      if(genitore) {mosse.PVS=r.giocata; totale.genitoriD++}
    }
    let cursore=0
    function leggiRisposta(tipo,modo,mossa) {
      const q=v.risposte[cursore++], limite=mossa?profonda:quota
      campi(q,{tipo,modo,opzioni:opzioni(modo)})
      const x=esamina(q,modo,mossa?[...storia,mossa]:storia,limite)
      const k=mossa?'figlio':tipo+'-'+modo
      const c=costi[k]??={n:0,riusi:0,nodi:0,livelli:0,ns:0,msMotore:0,protezioni:0}
      const chiave=JSON.stringify([tipo,modo,q.position,q.go]), fonte=memoria.get(chiave)
      const firma=sha(JSON.stringify([q.lines,q.ns]))
      if(fonte) {
        pari([q.fonte,firma],fonte)
        totale[mossa?'riusiFigli':'riusiRadici']++
        c.riusi++
      } else {
        assert(!Object.hasOwn(q,'fonte'))
        if(variante) nuove.set(chiave,[id,firma])
        totale[mossa?'nuoviFigli':'nuoveRadici']++
        totale.nodiNuovi+=x.n
        c.n++; c.nodi+=x.n; c.livelli+=x.d; c.ns+=q.ns; c.msMotore+=x.ms
        c.protezioni+=Number(x.n<limite)
        if(x.n<limite) {
          const a=totale.protezioni[k]??={n:0,diverseDaPVS:0,storieDivergenti:0}
          a.n++
          if(x.m!==righe[i].mosse.PVS) a.diverseDaPVS++
          if(new Set(Object.values(righe[i].mosse)).size>1) a.storieDivergenti++
        }
      }
      return x
    }
    for(const k of richieste)
      mosse[k]=(k==='rete'?leggiRisposta(variante,'PVS'):leggiRisposta('C',k)).m
    pari(mosse,righe[i].mosse)
    const distinte=[...new Set(Object.values(mosse))]
    const attese=distinte.length===1?[]:distinte
    pari(Object.keys(figli),attese)
    totale.divergenti+=Number(attese.length>0)
    totale.treMosse+=Number(attese.length===3)
    totale.figli+=attese.length
    for(const m of attese) {
      const f=figli[m]
      if(f.nodi===0) {
        assert(f.prova)
        const cp=f.prova==='matto'?30000:0
        campi(f,{cp,precedente:cp,d:0,stabile:true})
        totale.terminali++
      } else {
        const x=leggiRisposta('C','PVS',m)
        assert(f.prova===null || f.prova==='matto in una')
        const cp=f.prova?-30000:-x.cp.at(-1), precedente=x.d>1?-x.cp.at(-2):cp
        assert(f.cp===cp && f.precedente===precedente)
        campi(f,{nodi:x.n,d:x.d,risposta:x.m,stabile:Boolean(f.prova || (x.d>1 && Math.abs(cp-precedente)<=45))})
      }
    }
    pari(cursore,v.risposte.length)
    const attendibili={}
    for(const k of richieste) if(k!=='PVS')
      attendibili[k]=confronto(figli[mosse.PVS],figli[mosse[k]])
    pari(giudizi,attendibili)
  }
  pari(costi,json(nome+'/costi.json'))
  pari(totale.figli,totale.nuoviFigli+totale.riusiFigli+totale.terminali)
  for(const [k,v] of nuove) memoria.set(k,v)
  return righe.map(r=>r.giudizi)
}

const blocchi=json('controlli.json.gz'), diagnosi=json('diagnosi.json')
pari(blocchi.map(b=>b.nome),['D1','D2','D3','D4','D5','D6','R6'])
pari(blocchi.map(b=>b.variante),['D13','D23','D33','D41','D51','D61','D51'])
pari(blocchi.map(b=>b.genitore),['C','C','C','C','C','D51',undefined])
const d=[]
for(const [i,b] of blocchi.slice(0,6).entries()) {
  const giudizi=verifica(b).map(x=>x.rete)
  pari(bilancio(giudizi),diagnosi.cicli[i].mosse)
  d.push(...giudizi)
}
const D=bilancio(d), comune=verifica(blocchi[6]), R6=bilancio(comune.map(x=>x.rete))
pari([D.n,R6.n],[2285,372])
pari(D,diagnosi.totale.mosse)
pari(R6,diagnosi.comune.mosse)
for(const k of metodi.slice(1)) pari(bilancio(comune.map(x=>x[k])),diagnosi.comune.ricerche[k])

memoria.clear()
const storie=json('studio.json.gz')
pari(storie.length,5920)
pari(storie,json('../AUTO-03/sviluppo/campione.json.gz').righe.filter(r=>r.validazione===false)
  .map(({id,partita,ply,famiglia,fen,storia})=>({id:'S/'+id,storia,fen,famiglia,partita,ply})))
const esiti=verifica({nome:'studio',storie})
const saldi={PVS:0,AlphaBeta:0,SogliaConferma:0}, unico={...saldi}
let massimo=0
for(const x of esiti) {
  const valori=metodi.map(k=>k==='PVS'?0:x[k].y), max=Math.max(...valori)
  massimo+=max
  for(const [i,k] of metodi.entries()) saldi[k]+=valori[i]
  if(valori.indexOf(max)===valori.lastIndexOf(max)) unico[metodi[valori.indexOf(max)]]++
}
const migliorFisso=Math.max(...Object.values(saldi)), margine=massimo-migliorFisso
const {storie:n,divergenti,treMosse,figli}=dialoghi.studio
const studio={n,identiche:n-divergenti,divergenti,treMosse,figli,saldi,massimo,migliorFisso,
  margine,unico,soglia:60,prosegue:margine>=60}
campi(json('margine.json'),studio)
const totale={}
for(const v of Object.values(dialoghi)) for(const [k,n] of Object.entries(v)) if(typeof n==='number') totale[k]=(totale[k]??0)+n
totale.nuovi=totale.nuoveRadici+totale.nuoviFigli
totale.riusi=totale.riusiRadici+totale.riusiFigli
console.log(JSON.stringify({D,R6,studio,dialoghi,totale},null,2))
