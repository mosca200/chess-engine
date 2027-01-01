// Riscontro autonomo con Node, senza motori, moduli del progetto o chess.js.
// Il rigioco principale convalida la legalità e le prove sulla scacchiera.
// Si contano solo fasi sigillate, senza attribuire esiti alle code incomplete.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'

const pari=assert.deepEqual, base=import.meta.dirname
const esiste=n=>existsSync(join(base,n))
const leggi=n=>readFileSync(join(base,n))
const testo=n=>(n.endsWith('.gz')?gunzipSync(leggi(n)):leggi(n)).toString()
const oggetto=n=>JSON.parse(testo(n))
const righe=n=>testo(n).trimEnd().split('\n').map(l=>JSON.parse(l))
const sha=b=>createHash('sha256').update(b).digest('hex')
const firma=x=>sha(JSON.stringify(x))
const numero=i=>String(i+1).padStart(4,'0')
function campi(x,attesi) {
  for(const [k,v] of Object.entries(attesi)) pari(x[k],v,k)
}
const piano=oggetto('piano.json'), impronta=sha(leggi('piano.json'))
const quota=262144, profonda=2097152, semi=[17011,17012,17013], metodi=['C','P','V']
const opzioni=['ucinewgame','setoption name SearchMode value PVS',
  'setoption name TraceQuestions value false','setoption name ReuseDefense value false',
  'setoption name ProfileSearch value Off']
const cifre={base:'e22deec7f97f349a35d3035d3a855d3a6123278e',
  C:'d5d4ed8a905aa7880971511073658fb32201de6c7ddd5c0abc24a4b6c861231e',
  politica:'bcc14647e76f41a5d09ff811119e557bbd4ed4a0d308f80096cbb694f4e5fe1d',
  pesi:sha(leggi('../P03-01/C.pesi'))}
campi(piano,{mandato:'2b3583aa28b4615a6cd92cbecba601e34e2ffb0d',eseguibili:cifre,
  quota,figlio:profonda,thread:1,ttMiB:120,ponder:false,mode:'PVS',flussi:12,
  verifica:1760,famiglie:24,aperture:48,partitePerSeme:192,massimo:576,bootstrap:10000})
campi(piano.semi,{training:semi,bootstrap:17081})
const eseguibili={C:cifre.C,P:cifre.politica,V:cifre.politica}
const verifica=oggetto('verifica.json.gz')
pari(verifica.length,1760)
pari(new Set(verifica.map(r=>r.storia.join(' '))).size,1760)
const indiceC=new Map(), partiteC=new Map()
const somma=(righe,f)=>righe.reduce((s,r)=>s+f(r),0)
const identificativo=(q,pesi)=>firma([eseguibili[q.engine],pesi[q.engine],q.position,q.go,opzioni,q.timeoutMs])
const posizione=storia=>'position startpos'+(storia.length?' moves '+storia.join(' '):'')

function uci(q,storia,limite) {
  campi(q,{position:posizione(storia),go:'go nodes '+limite,timeoutMs:120000})
  assert(Number.isSafeInteger(q.ns) && q.ns>0)
  const t=q.lines.at(-2).split(' '), dati={}
  pari(t.slice(0,3),['info','string','total'])
  for(let i=3;i<t.length;i+=2) dati[t[i]]=t[i+1]
  const n=+dati.nodes,d=+dati.decisions,ms=+dati.time
  pari([dati.mode,+dati.ttbytes,+dati.open],['PVS',125829120,0])
  assert(n===limite || (n>0 && n<limite && d===128))
  assert(Number.isSafeInteger(ms) && ms>=0)
  const livelli=q.lines.filter(s=>s.startsWith('info depth ')).map(s=>s.split(' '))
  pari(livelli.length,d)
  const m=q.lines.at(-1).match(/^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)$/)[1]
  if(d) pari(livelli.at(-1).at(-1),m)
  let precedente=0
  const cp=livelli.map((l,i)=>{
    const x=+l[5], nodi=+l[7]
    assert(+l[2]===i+1 && l[3]==='score' && ['cp','mate'].includes(l[4]) && l[6]==='nodes')
    assert(Number.isInteger(x) && nodi>precedente && nodi<=n)
    precedente=nodi
    return l[4]==='cp'?x:(x>0?30001:-30000)-2*x
  })
  return {m,n,d,ms,cp,risposta:firma([q.lines,q.ns])}
}

function giudizio(a,b) {
  if(a===b) return {y:0,classe:'invariata'}
  const delta=a.cp-b.cp
  if(a.prova && b.prova) return {y:Math.sign(delta),classe:'dimostrata'}
  if(!a.stabile || !b.stabile) return {y:0,classe:'incerta'}
  if(Math.abs(delta)<40) return {y:0,classe:'neutra'}
  return {y:Math.sign(delta),classe:'stima'}
}

function riepilogo(esiti) {
  const confronti={}
  for(const k of ['P-C','V-C','P-V']) {
    const conta=f=>esiti.filter(r=>f(r[k])).length
    const cambi=conta(x=>x.classe!=='invariata'), guadagni=conta(x=>x.y===1), regressioni=conta(x=>x.y===-1)
    const incerti=conta(x=>x.classe==='incerta'), neutri=cambi-guadagni-regressioni-incerti
    confronti[k]={cambi,guadagni,regressioni,neutri,incerti,saldo:guadagni-regressioni}
  }
  return confronti
}

// L'indice conserva solo gli originali di C, con i parametri della richiesta
// e l'intera risposta. Un riferimento a un altro riuso non è ammesso.
function mosse(dir,seme,pesi) {
  const giudizi=oggetto(dir+'mosse/giudizi.json.gz'), costi={}, esiti=[]
  const firme=Object.fromEntries(metodi.map(k=>[k,{eseguibile:eseguibili[k],base:cifre.pesi,
    pesi:pesi[k],seme:k==='C'?null:seme}]))
  const storie=verifica.map(r=>({...r,origine:r.id,id:seme+'/'+r.id}))
  const attesa=firma([impronta,{nome:'mosse',storie,firme,variante:true}])
  let due=0,tre=0,terminali=0
  pari(giudizi.length,verifica.length)
  for(let i=0;i<verifica.length;i+=128) {
    const s=testo(dir+'mosse/uci/'+numero(i)+'.gz')
    pari(s.slice(0,65),sha(s.slice(65))+'\n')
    const lotto=JSON.parse(s.slice(65))
    pari(lotto.length,Math.min(128,verifica.length-i))
    for(const [j,v] of lotto.entries()) {
      const r=verifica[i+j], g=giudizi[i+j]
      campi(v,{id:seme+'/'+r.id,firma:attesa,completo:true})
      campi(g,{id:r.id,famiglia:r.famiglia})
      let cursore=0
      function cerca(k,m) {
        const q=v.risposte[cursore++], limite=m?profonda:quota
        campi(q,{tipo:k,modo:'PVS',opzioni,...firme[k]})
        const x=uci(q,m?[...r.storia,m]:r.storia,limite)
        const chiave=firma([firme[k],opzioni,q.position,q.go,q.timeoutMs])
        const nota=indiceC.get(chiave)
        const c=costi[m?'figlio':k+'-PVS']??={n:0,riusi:0,nodi:0,livelli:0,ns:0,msMotore:0,protezioni:0}
        if(nota) {
          pari(k,'C')
          pari([q.fonte,x.risposta],nota)
          c.riusi++
        } else {
          assert(!q.fonte)
          if(k==='C') indiceC.set(chiave,[v.id,x.risposta])
          c.n++
          c.nodi+=x.n
          c.livelli+=x.d
          c.ns+=q.ns
          c.msMotore+=x.ms
          c.protezioni+=Number(x.n<limite)
        }
        return x
      }
      const scelte=Object.fromEntries(metodi.map(k=>[k,cerca(k).m]))
      pari(g.mosse,scelte)
      const distinte=[...new Set(Object.values(scelte))]
      due+=Number(distinte.length===2)
      tre+=Number(distinte.length===3)
      pari(Object.keys(g.figli),distinte.length===1?[]:distinte)
      for(const [m,f] of Object.entries(g.figli)) {
        if(f.nodi===0) {
          terminali++
          assert(f.prova)
          const cp=f.prova==='matto'?30000:0
          campi(f,{cp,precedente:cp,d:0,stabile:true})
        } else {
          const x=cerca('C',m)
          assert(x.d && (f.prova===null || f.prova==='matto in una'))
          const cp=f.prova?-30000:(-x.cp.at(-1)||0), precedente=x.d>1?(-x.cp.at(-2)||0):cp
          campi(f,{nodi:x.n,d:x.d,risposta:x.m,cp,precedente,
            stabile:Boolean(f.prova || (x.d>1 && Math.abs(cp-precedente)<=45))})
        }
      }
      pari(cursore,v.risposte.length)
      const giudiziRiga={}
      for(const k of ['P-C','V-C','P-V']) {
        const [a,b]=k.split('-')
        giudiziRiga[k]=giudizio(g.figli[scelte[a]],g.figli[scelte[b]])
        campi(g.giudizi[k],giudiziRiga[k])
      }
      esiti.push({...giudiziRiga,famiglia:r.famiglia})
    }
  }
  pari(costi,oggetto(dir+'mosse/costi.json'))
  const sintesi=oggetto(dir+'mosse.json')
  const figli=2*due+3*tre, n=verifica.length
  campi(sintesi,{seme,firme,n,due,tre,concordi:n-due-tre,figli,terminali})
  function bilancio(a,archivio) {
    const b=riepilogo(a)
    for(const [k,v] of Object.entries(b)) campi(archivio.bilancio[k],v)
    return b
  }
  for(const [k,a] of Map.groupBy(esiti,r=>r.famiglia)) bilancio(a,sintesi.famiglie[k])
  const tot=totali(costi)
  pari(tot.richieste,3*n+figli-terminali)
  return {n,due,tre,figli,terminali,bilancio:bilancio(esiti,sintesi),...tot}
}

function totali(costi) {
  const a=Object.values(costi), nuove=somma(a,c=>c.n)
  const locali=somma(a,c=>c.riusiInterni??0), precedenti=somma(a,c=>c.riusiPrecedenti??c.riusi)
  return {richieste:nuove+locali+precedenti,nuove,locali,precedenti,nodi:somma(a,c=>c.nodi),
    ns:somma(a,c=>c.ns),protezioni:somma(a,c=>c.protezioni)}
}

// Aperture, coppie e sorgenti vengono verificate sulla sequenza UCI di ogni
// partita. La fonte locale può apparire dopo l'utilizzatore nell'ordine degli ID.
function partite(dir,seme,pesi,radici) {
  const gioco=dir+'partite/', sim=oggetto(gioco+'simultaneita.json')
  const calendario=oggetto(gioco+'calendario.json'), motori={}, locali=new Map(), riferimenti=[]
  campi(sim.contesto,{impronta,eseguibili,pesi,base:cifre.pesi,numero:192,calendario:firma(calendario)})
  campi(sim.contesto.limiti,{mode:'PVS',nodes:quota,threads:1,ponder:false,ttMiB:120,flussi:12,
    timeoutMs:120000,options:opzioni})
  pari(calendario.length,192)
  pari(radici.length,48)
  pari(new Set(radici.map(r=>r.fen)).size,48)
  const gruppi={}, finestre=new Map(), chiusure=new Map(), attive=new Map()
  const eventi=righe(gioco+'eventi.jsonl.gz')
  let prossimo=1, massimoPartite=0, ricambi=0
  for(const e of eventi) {
    if(e.tipo==='avvio') {
      pari(e.processi.length,12)
      for(let f=1;f<=12;f++) if(!attive.has(f) && prossimo<=192) attive.set(f,prossimo++)
      pari(Object.fromEntries(attive),e.attive)
      massimoPartite=Math.max(massimoPartite,attive.size)
      finestre.set(e.sessione,[])
    } else if(e.tipo==='pausa') pari(Object.fromEntries(attive),e.attive)
    else {
      pari(e.tipo,'chiusura')
      pari(attive.get(e.flusso),e.id)
      assert(!chiusure.has(e.id))
      chiusure.set(e.id,e)
      attive.delete(e.flusso)
      if(!e.stop && prossimo<=192) {
        pari(e.nuova,prossimo)
        attive.set(e.flusso,prossimo++)
        ricambi++
      } else pari(e.nuova,null)
    }
  }
  pari([attive.size,chiusure.size,prossimo],[0,192,193])
  const pgn=[]
  for(let i=0;i<192;i+=32) {
    const lotto=righe(gioco+'uci/'+numero(i)+'.jsonl.gz')
    pari(lotto.length,32)
    for(const [j,g] of lotto.entries()) {
      const t=i+j, id=t+1, apertura=t%48+1, avversario=t<96?'C':'V', biancoP=t%96<48
      const {fen,mosse,famiglia}=radici[apertura-1]
      const bianco=biancoP?'P':avversario, nero=biancoP?avversario:'P'
      pari(calendario[t],{id,apertura,fen,mosse,famiglia,avversario,bianco,nero})
      campi(g,{...calendario[t],impronta,eseguibili,pesi,go:'go nodes '+quota,options:opzioni})
      campi(chiusure.get(id),{flusso:g.flusso,digest:firma(g)})
      pgn.push(g.pgn)
      assert(g.replies.length && g.replies.length===g.tempi.length)
      const storia=[...mosse]
      for(const [h,q] of g.replies.entries()) {
        const k=storia.length%2?nero:bianco
        campi(q,{engine:k,ply:storia.length+1})
        const x=uci(q,storia,quota)
        pari(x.m,q.move)
        storia.push(x.m)
        const [sessione,start,fine,da]=g.tempi[h]
        const c=motori[k]??={n:0,riusiInterni:0,riusiPrecedenti:0,nodi:0,ns:0,livelli:0,protezioni:0}
        const chiave=identificativo(q,pesi)
        if(da) {
          pari(start,fine)
          if(typeof da==='string') {
            pari(k,'C')
            pari(partiteC.get(chiave),[da,x.risposta])
            c.riusiPrecedenti++
          } else {
            assert(Number.isInteger(da) && da!==id)
            riferimenti.push([chiave,da,x.risposta])
            c.riusiInterni++
          }
        } else {
          assert(!partiteC.has(chiave) && !locali.has(chiave))
          locali.set(chiave,[id,x.risposta,k])
          assert(fine-start>=q.ns)
          if(fine-q.ns<start+q.ns) finestre.get(sessione).push([fine-q.ns,1,g.flusso],[start+q.ns,-1,g.flusso])
          c.n++
          c.nodi+=x.n
          c.ns+=q.ns
          c.livelli+=x.d
          c.protezioni+=Number(x.n<quota)
        }
      }
      if(g.reason==='matto') pari(g.result,storia.length%2?'1-0':'0-1')
      else {
        assert(['stallo','reclamo per triplice ripetizione','reclamo per 50 mosse',
          'materiale insufficiente','materiale insufficiente dopo ogni mossa'].includes(g.reason))
        pari(g.result,'1/2-1/2')
      }
      const biancoPunti={'1-0':2,'1/2-1/2':1,'0-1':0}[g.result]
      const gruppo=gruppi[famiglia]??={C:[],V:[]}
      gruppo[avversario].push(biancoP?biancoPunti:2-biancoPunti)
    }
  }
  pari(pgn.join('\n\n')+'\n',testo(gioco+'partite.pgn.gz'))
  for(const [k,id,risposta] of riferimenti) pari(locali.get(k)?.slice(0,2),[id,risposta])
  for(const [k,[id,risposta,m]] of locali) if(m==='C') partiteC.set(k,[seme+'/'+id,risposta])
  const {richieste:turni,nuove:ricerche}=totali(motori), riusi=turni-ricerche
  pari({turni,riusi,ricerche,motori},oggetto(gioco+'costi.json'))
  let massimoRicerche=0, nsDodici=0
  for(const intervalli of finestre.values()) {
    const inCorso=new Set()
    let prima=0
    for(const [t,delta,f] of intervalli.sort(([a,i],[b,j])=>a-b || i-j)) {
      if(inCorso.size===12) nsDodici+=t-prima
      pari(inCorso.has(f),delta===-1)
      if(delta===-1) inCorso.delete(f)
      else inCorso.add(f)
      prima=t
      massimoRicerche=Math.max(massimoRicerche,inCorso.size)
    }
    pari(inCorso.size,0)
  }
  campi(sim,{turni,riusi,ricerche,partite:192,ricambi,massimoRicerche,massimoPartite,nsDodici})
  const regolare=sim.anomalie===0 && massimoPartite===12 && massimoRicerche===12 && nsDodici>0
  return {gruppi,regolare,costi:{n:192,ricambi,massimoRicerche,nsDodici,anomalie:sim.anomalie,...totali(motori)}}
}

function punteggio(v) {
  const n=v.length, vinte=v.filter(x=>x===2).length, patte=v.filter(x=>x===1).length
  const punti=somma(v,x=>x)/2
  return {n,vinte,patte,perse:n-vinte-patte,punti,percentuale:100*punti/n}
}

// Mulberry32. Un solo vettore di 24 indici per replica, valido per entrambi
// gli avversari. I punti di tutte le partite della famiglia restano uniti.
function intervalli(gruppi,seme,primaria,regolare) {
  const nomi=Object.keys(gruppi).sort(), famiglie={}, prove={}
  pari(nomi.length,24)
  for(const nome of nomi) {
    const {C,V}=gruppi[nome]
    pari([C.length,V.length],[4,4])
    famiglie[nome]={C:punteggio(C),V:punteggio(V)}
  }
  const semeBootstrap=17081, repliche=10000, campioni={C:[],V:[],minimo:[]}
  let stato=semeBootstrap
  function indice() {
    stato=(stato+0x6d2b79f5)|0
    let x=Math.imul(stato^(stato>>>15),stato|1)
    x^=x+Math.imul(x^(x>>>7),x|61)
    return Math.floor(((x^(x>>>14))>>>0)*24/4294967296)
  }
  for(let i=0;i<repliche;i++) {
    let c=0,v=0
    for(let j=0;j<24;j++) {
      const a=famiglie[nomi[indice()]]
      c+=a.C.punti
      v+=a.V.punti
    }
    campioni.C.push(100*c/96)
    campioni.V.push(100*v/96)
    campioni.minimo.push(100*Math.min(c,v)/96)
  }
  function limiti(k) {
    const estrazioni=campioni[k].sort((a,b)=>a-b)
    const ic=[estrazioni[249],estrazioni[9749]]
    return {ic,includePareggio:ic[0]<=50 && ic[1]>=50}
  }
  for(const k of ['C','V']) prove[k]={...punteggio(nomi.flatMap(n=>gruppi[n][k])),...limiti(k)}
  const minimo={percentuale:Math.min(prove.C.percentuale,prove.V.percentuale),...limiti('minimo')}
  const superaEntrambi=prove.C.punti>48 && prove.V.punti>48
  return {seme,primaria,prove,minimo,regolare,superaEntrambi,candidato:primaria && regolare && superaEntrambi,
    semeBootstrap,repliche,famiglie}
}

function decisione(risultati) {
  const candidato=risultati[0].regolare && risultati[0].superaEntrambi
  return {semePrimario:semi[0],candidato,
    verdetto:candidato?'P del primo seme candidato da confermare':'Nessuna candidatura, conservare C',
    risultati,ripetutoInEntrambe:risultati.length===3?risultati.every(x=>x.regolare && x.superaEntrambi):null}
}

const prove=[], risultati=[], anomalie=[]
let radici
for(const [i,seme] of semi.entries()) {
  const dir='seme'+(i+1)+'/'
  if(!esiste(dir+'mosse.json')) break
  const pesi={C:cifre.pesi,P:sha(leggi(dir+'P/rete.bin')),V:sha(leggi(dir+'V/rete.bin'))}
  const dati={seme,mosse:mosse(dir,seme,pesi)}
  prove.push(dati)
  if(!esiste(dir+'esito.json')) break
  const attivo=oggetto(dir+'calendario-attivo.json')
  pari(attivo.impossibilita,[])
  radici??=attivo.radici
  pari(attivo.radici,radici)
  const {gruppi,regolare,costi}=partite(dir,seme,pesi,radici)
  const esito=intervalli(gruppi,seme,i===0,regolare)
  pari(esito,oggetto(dir+'esito.json'))
  if(!regolare) anomalie.push({seme,partite:costi.anomalie,massimoRicerche:costi.massimoRicerche,nsDodici:costi.nsDodici})
  dati.partite=costi
  const {minimo,superaEntrambi}=esito
  risultati.push({seme,prove:esito.prove,minimo,regolare,superaEntrambi})
}
if(risultati.length) pari(decisione(risultati.slice(0,1)),oggetto('primaria.json'))
const verdetto=risultati.length?decisione(risultati):null
if(esiste('esito.json')) {
  const finale=oggetto('esito.json')
  campi(finale,{impronta,completati:risultati.length,...verdetto})
  if(finale.arresto==='piano completato') pari(risultati.length,3)
  else pari(finale.arresto,'calendario')
}
const totale={partite:192*risultati.length}
for(const k of ['richieste','nuove','locali','precedenti','nodi','ns','protezioni'])
  totale[k]=somma(prove,r=>r.mosse[k]+(r.partite?.[k]??0))
pari(totale.richieste,totale.nuove+totale.locali+totale.precedenti)
console.log(JSON.stringify({impronta,completati:risultati.length,prove,totale,verdetto,anomalie},null,2))
