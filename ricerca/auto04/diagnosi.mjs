import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Chess } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { random } from '../banco/piano.mjs'
import { parse } from '../banco/risposta.mjs'
import { C, p, predittore, permuta } from '../auto01/comune.mjs'

export const valuta=file=>{
  const delta=file?predittore(readFileSync(file)):()=>0
  return fen=>C(fen)+delta(fen)
}
export const orbita=fen=>keys(fen).orbit
export const id=r=>r.partita+'/'+r.ply
const media=a=>a.reduce((s,x)=>s+x,0)/a.length
function mediana(a) {
  const b=a.toSorted((x,y)=>x-y), n=b.length
  return (b[Math.floor((n-1)/2)]+b[Math.floor(n/2)])/2
}
const segno=fen=>fen.split(' ')[1]==='w'?1:-1
const somma=(arr,f)=>arr.reduce((s,r)=>s+f(r),0)
const temi=['seguito','esito']
const codici=[0,1,2,3]
const cella=(r,t)=>Number(r.pezzi>t.pezzi)*2+Number(r.oscillazione>t.oscillazione)
const perdita=(r,tema,v=r.previsione)=>(v-r[tema])**2
const legali=fen=>new Chess(fen).moves({verbose:true})
const spazio=(r,v)=>legali(r.fen).map(m=>({mossa:m.lan,fen:m.after,
  livello:r.preferenze.lastIndexOf(m.lan)+1,cp:segno(r.fen)*v(m.after)}))
  .sort((a,b)=>b.livello-a.livello || b.cp-a.cp || (a.mossa<b.mossa?-1:1))

// Gli unici dati letti dal motore in partita sono la posizione e la sua storia.
// Questo passaggio successivo legge i risultati e le previsioni dal PGN e dalle tracce.
export function osservazioni(games,genitore,file,escluse,seme,studio) {
  const v=valuta(file), viste=new Set(), pool=[], continuazioni=[], storie=new Map()
  const scarti={escluse:0,ripetute:0,figlio:0,senzaRivale:0}
  for(const g of games) {
    const b=new Chess(g.fen), mosse=[...g.mosse], gruppo={w:[],b:[]}
    const esito={'1-0':1,'0-1':0,'1/2-1/2':.5}[g.result]
    assert(esito!==undefined)
    const livelli=g.replies.map(q=>parse(q,'PVS').levels)
    for (const [j,q] of g.replies.entries()) {
      const fen=b.fen(), colore=b.turn(), ply=mosse.length+1, a=livelli[j]
      continuazioni.push(fen)
      assert.equal(ply,q.ply)
      const stima=a.at(-1), futura=livelli[j+4]?.at(-1)
      if (q.engine===genitore && a.length>=2 && futura && Math.abs(stima.lower)<28001) {
        const chiave=orbita(fen)
        if(escluse.has(chiave)) scarti.escluse++
        else if(viste.has(chiave)) scarti.ripetute++
        else {
          const s=segno(fen), previsione=p(v(fen))
          const r={partita:g.id,ply,fen,colore,giocata:q.move,preferenze:a.map(l=>l.move),
            pezzi:fen.split(' ')[0].replace(/[^a-z]/gi,'').length,
            oscillazione:Math.abs(stima.lower-a.at(-2).lower),
            previsione,ricerca:p(s*stima.lower),seguito:p(s*futura.lower),esito}
          viste.add(chiave)
          gruppo[colore].push(r)
        }
      }
      b.move({from:q.move.slice(0,2),to:q.move.slice(2,4),promotion:q.move[4]})
      mosse.push(q.move)
    }
    continuazioni.push(b.fen())
    for(const colore of ['w','b']) {
      let n=0
      for(const r of permuta(gruppo[colore],seme+g.id*2+Number(colore==='b'))) {
        if(studio) {
          const a=spazio(r,v)
          if(a.length<2) {scarti.senzaRivale++; continue}
          assert.equal(a[0].mossa,r.giocata)
          if(a.slice(0,2).some(m=>escluse.has(orbita(m.fen)))) {scarti.figlio++;continue}
          r.rivale=a[1].mossa
          storie.set(id(r),mosse.slice(0,r.ply-1))
        }
        pool.push(r)
        if(++n===16) break
      }
    }
  }
  assert(pool.length>=96 && pool.some(r=>r.colore==='w') && pool.some(r=>r.colore==='b'))
  assert.equal(new Set(pool.map(id)).size,pool.length)
  return {pool,scarti,continuazioni,storie}
}

// Frequenza e incertezza fra partite, evitando di trattare i turni correlati
// come repliche indipendenti. Le soglie delle celle derivano dal genitore.
function profilo(pool,t,tema,gruppo) {
  const righe=pool.filter(r=>cella(r,t)===gruppo)
  const partite=[...Map.groupBy(righe,r=>r.partita).values()]
  const valori=partite.map(g=>media(g.map(r=>perdita(r,tema))))
  const m=media(valori), n=partite.length
  const erroreStandard=n<2?1:Math.sqrt(somma(valori,x=>(x-m)**2)/(n*(n-1)))
  const frequenza=righe.filter(r=>Math.abs(r.previsione-r[tema])>=.2).length
  const dissenso=media(righe.map(r=>Math.abs(r.seguito-r.esito)))
  return {tema,gruppo,n:righe.length,partite:n,frequenza,gravita:m,erroreStandard,dissenso}
}

function studia(pool,t,tema,profilo) {
  const {gruppo}=profilo
  const rilevanza=r=>perdita(r,tema)+.2*Math.abs(r.ricerca-r.seguito)
  const ordina=lista=>lista.sort((a,b)=>rilevanza(b)-rilevanza(a)||a.partita-b.partita||a.ply-b.ply)
  const risultati=[]
  // Un giro per partita prima di tornare sulla stessa. Si esaurisce prima la cella.
  for(const dentro of [true,false]) {
    const perPartita=Map.groupBy(ordina(pool.filter(r=>(cella(r,t)===gruppo)===dentro)),r=>r.partita)
    for(let i=0;i<32 && risultati.length<96;i++)
      risultati.push(...ordina([...perPartita.values()].map(g=>g[i]).filter(Boolean)))
  }
  return risultati.slice(0,96)
}

export function ipotesi(pool,i,memoria=null) {
  assert([1,2].includes(i) && Boolean(memoria)===(i===2))
  const soglie={pezzi:mediana(pool.map(r=>r.pezzi)),oscillazione:mediana(pool.map(r=>r.oscillazione))}
  const profili=[], proposte=[]
  for(const [j,tema] of temi.entries()) {
    const tutti=codici.map(gruppo=>profilo(pool,soglie,tema,gruppo)).filter(r=>r.partite>=3)
    assert(tutti.length)
    const base=media(tutti.map(x=>x.gravita)) || 1
    for(const x of tutti) {
      const prima=memoria?.variazioni.find(d=>d.tema===tema && d.gruppo===x.gruppo)
      const progresso=prima?.relativo??0
      const cambiamento=memoria?.tema===tema && memoria.punti<12
      const incerto=x.erroreStandard>.15*x.gravita || x.dissenso>.32
      x.intensita=x.frequenza/x.n>.25 && progresso>=0 ? 6 : 2
      x.conserva=cambiamento?(.65-memoria.conserva):(progresso<0 || incerto ? .55 : .10)
      x.conserva=Math.round(x.conserva*100)/100
      x.prima=prima??null
      x.cambioDopoRegressione=Boolean(cambiamento)
      x.valore=(x.gravita-.5*x.erroreStandard)/base * Math.sqrt(x.n/pool.length)
        +2*Math.max(-.5,Math.min(.5,progresso))
        -(cambiamento && memoria.gruppo===x.gruppo?1:0)
    }
    tutti.sort((a,b)=>b.valore-a.valore || a.gruppo-b.gruppo)
    profili.push(...tutti)
    const estrai=(a,seme)=>a[Math.floor(random(seme)()*a.length)]
    const scelte=estrai(tutti.toSorted((a,b)=>a.gruppo-b.gruppo),14010+i*100+j)
    for(const casuale of [false,true]) {
      const x=casuale?scelte:tutti[0], seme=14020+i*100+j
      const conserva=casuale?estrai([.1,.55],seme):x.conserva
      const intensita=casuale?estrai([2,6],seme+15):x.intensita
      const selezione=casuale?permuta(pool,seme+10).slice(0,96):studia(pool,soglie,tema,x)
      assert.equal(new Set(selezione.map(id)).size,96)
      proposte.push({nome:(casuale?'R':'A')+i+(j+1),tema,gruppo:x.gruppo,conserva,intensita,
        motivo:casuale?'Sorteggio uniforme della cella, della conservazione e del peso profondo. Campione uniforme senza reinserimento.':
          'Massimo errore ricorrente corretto per incertezza, copertura e risposta precedente. Priorità ai residui nella cella.',
        previsione:'Ridurre la perdita quadratica rispetto a '+tema+' nella cella '+x.gruppo+' sui turni comuni di validazione.',
        semeTraining:14040+i*100+j, mirati:selezione.filter(r=>cella(r,soglie)===x.gruppo).length,
        scelte:selezione.map(id)})
    }
  }
  return {soglie,memoria,profili,proposte}
}

export function esempi(pool,piano,ipotesi,giudizi,v) {
  const dati=[], perPartita=Map.groupBy(pool,r=>r.partita)
  const {gruppo,tema,conserva}=ipotesi, q=tema==='seguito' ? .1 : .55
  const mescola=(fen,target,peso,ritieni=conserva)=>{
    const obiettivo=ritieni*p(v(fen))+(1-ritieni)*target
    assert(obiettivo>=0 && obiettivo<=1 && peso>0)
    dati.push({fen,obiettivo,peso})
  }
  for(const r of pool) {
    const target=(1-q)*(.4*r.ricerca+.6*r.seguito)+q*r.esito
    const peso=(cella(r,piano.soglie)===gruppo?2:1)*32/perPartita.get(r.partita).length
    mescola(r.fen,target,peso)
  }
  for(const key of ipotesi.scelte) {
    const r=giudizi.get(key)
    for(const [j,f] of r.figli.entries()) {
      const profonda=p(f.cp*r.segno)
      const target=j===0 && !f.prova?profonda*(1-q)+r.esito*q:profonda
      mescola(f.fen,target,f.stabile?ipotesi.intensita:1,f.prova?0:conserva)
    }
  }
  return dati
}

export function errori(pool,piano,v) {
  const pred=pool.map(r=>({...r,nuova:p(v(r.fen))}))
  const dettaglio=[]
  for(const tema of temi) for(const gruppo of codici) {
    const a=pred.filter(r=>cella(r,piano.soglie)===gruppo)
    if(!a.length) continue
    const prima=media(a.map(r=>perdita(r,tema)))
    const dopo=media(a.map(r=>perdita(r,tema,r.nuova)))
    dettaglio.push({tema,gruppo,n:a.length,prima,dopo,delta:prima-dopo,relativo:(prima-dopo)/Math.max(.001,prima)})
  }
  return {n:pred.length,cambi:pred.filter(r=>r.previsione!==r.nuova).length,
    media:media(temi.map(t=>media(pred.map(r=>perdita(r,t,r.nuova))))),dettaglio}
}
