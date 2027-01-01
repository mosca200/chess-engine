import assert from 'node:assert/strict'
import { p, permuta } from '../auto01/comune.mjs'
import { id, orbita } from '../auto04/diagnosi.mjs'

const somma=(a,f)=>a.reduce((s,x)=>s+f(x),0)
const media=(a,f)=>somma(a,f)/a.length
const limita=(x,m)=>Math.max(-m,Math.min(m,x))
const probabilita=x=>Math.max(0,Math.min(1,x))
const segno=r=>r.colore==='w'?1:-1
const divario=r=>Math.abs(r.ricerca-r.previsione)
const calo=r=>segno(r)*(r.ricerca-r.seguito)
function mediana(a) {
  const b=a.toSorted((x,y)=>x-y), n=b.length
  return (b[Math.floor((n-1)/2)]+b[Math.floor(n/2)])/2
}
function soglie(pool) {
  return {divario:mediana(pool.map(divario)),oscillazione:mediana(pool.map(r=>r.oscillazione))}
}
const cella=(r,t)=>2*Number(divario(r)>t.divario)+Number(r.oscillazione>t.oscillazione)
const classe=(r,t)=>cella(r,t)+4*Number(calo(r)>.05)
const relativo=(prima,dopo)=>(prima-dopo)/Math.max(.001,prima)
const trasferimento=h=>relativo(h.controlloPrima,h.controlloDopo)
const sfida=h=>h.punti==null?0:h.punti/32-.5

// D attribuisce una probabilità alla scoperta di una rivale migliore.
// Il tasso è condizionato alle sue scelte, non all'intera popolazione.
function storie(percorso,ordinate,t,memoria,riscontri) {
  const classi=Array.from({length:8},(_,k)=>({classe:k,n:0,migliori:0}))
  for(const {pool,analisi} of memoria) {
    const s=soglie(pool), indice=new Map(pool.map(r=>[id(r),r]))
    for(const a of analisi) {
      const c=classi[classe(indice.get(a.id),s)]
      c.n++
      c.migliori+=Number(a.confronto.y>0)
    }
  }
  for(const c of classi) {
    const q=(1+c.migliori)/(25+c.n)
    const v=riscontri.filter(h=>h.gruppo===c.classe%4)
    c.tasso=q
    c.incertezza=Math.sqrt(q*(1-q)/(26+c.n))
    c.trasferimento=somma(v,h=>limita(trasferimento(h),.10)+.03*sfida(h))/(2+v.length)
  }
  const elenco=ordinate.map(r=>{
    const c=classi[classe(r,t)]
    const urgenza=.35*Math.max(0,calo(r))+.06*divario(r)+.04*Math.min(1,r.oscillazione/100)
    return {id:id(r),partita:r.partita,classe:c.classe,tasso:c.tasso,urgenza,
      valore:c.tasso+.7*c.incertezza+c.trasferimento+urgenza}
  })
  if(percorso==='D') {
    const viste=new Map()
    for(const x of elenco.toSorted((a,b)=>b.valore-a.valore)) {
      const n=viste.get(x.partita)??0
      x.priorita=x.valore-.015*n
      viste.set(x.partita,n+1)
    }
    elenco.sort((a,b)=>b.priorita-a.priorita)
  }
  const diagnosi=elenco.slice(0,128)
  return {scelte:diagnosi.map(x=>x.id),rivaleMiglioreAttese:somma(diagnosi,x=>x.tasso),classi,diagnosi}
}

export function scegliStorie(percorso,ciclo,pool,memoria,riscontri) {
  assert(['D','R'].includes(percorso) && memoria.length===ciclo-1)
  assert(pool.length>=128 && new Set(pool.map(id)).size===pool.length)
  const seme=15010+100*ciclo, ordinate=permuta(pool,seme), t=soglie(pool)
  const dato=storie(percorso,ordinate,t,memoria,riscontri)
  const senzaRiscontro=storie(percorso,ordinate,t,[],[]).scelte
  const diverse=senzaRiscontro.filter(k=>!dato.scelte.includes(k)).length
  const motivo=percorso==='D'?
    'Stima della frequenza di rivali migliori, incertezza, utilità passata della cella e instabilità presente. Penalità per ripetizioni nella stessa partita.':
    'Permutazione uniforme senza reinserimento. Le stime sono solo diagnostiche.'
  return {percorso,ciclo,seme,soglie:t,motivo,...dato,senzaRiscontro,diverse}
}

// Si tiene separata l'origine di ogni osservazione. Il gruppo di un figlio
// è quello della storia da cui è stata chiesta la rianalisi.
const archivio=new WeakMap()
function prepara(memoria,v) {
  const nota=archivio.get(v)
  if(nota && nota.versioni.length===memoria.length && memoria.every((x,j)=>x===nota.versioni[j])) return nota
  const corrente=memoria.at(-1).genitore
  const uniche=new Map(), titolari=new Map(), partite=new Map(), origini=[], statiche=new Map()
  function stima(fen) {
    if(!statiche.has(fen)) statiche.set(fen,p(v(fen)))
    return statiche.get(fen)
  }
  function registra(x) {
    const k=orbita(x.fen), prima=uniche.get(k)
    // Se una rivale porta a una posizione del campione ordinario di un'altra
    // partita, l'orbita resta nella sola partita titolare anche nell'anteprima.
    if(x.grado===2) {
      assert(!titolari.has(k))
      titolari.set(k,x.partita)
    }
    const partita=titolari.get(k)
    if(partita && partita!==x.partita) return
    if(!prima || (partita && partita!==prima.partita) || prima.grado<x.grado) uniche.set(k,x)
  }
  for(const {ciclo,genitore,pool,analisi} of memoria) {
    const t=soglie(pool), indice=new Map(pool.map(r=>[id(r),r]))
    const fonte={ciclo,genitore,soglie:t,ordinarie:pool.length,figli:analisi.length*2,ritenute:0}
    origini.push(fonte)
    function comune(r,fen,turno) {
      const a=stima(fen), q=turno===1?a:1-a
      return {fen,fonte,r,partita:ciclo+'/'+r.partita,gruppo:cella(r,t),attuale:genitore===corrente,
        a,turno,fascia:Math.min(4,Math.floor(q*5))}
    }
    for(const r of pool) {
      const x={...comune(r,r.fen,segno(r)),grado:2}
      if(!partite.has(x.partita)) partite.set(x.partita,{test:[],righe:[]})
      partite.get(x.partita).test.push(x)
      registra(x)
    }
    for(const {id:key,figli} of analisi) {
      const r=indice.get(key)
      assert(r && figli.length===2)
      for(const [j,f] of figli.entries()) {
        const profonda=p(segno(r)*f.cp)
        registra({...comune(r,f.fen,-segno(r)),profonda,giocata:j===0,grado:f.prova?4:f.stabile?3:1})
      }
    }
  }
  for(const x of uniche.values()) {
    x.fonte.ritenute++
    partite.get(x.partita).righe.push(x)
  }
  const gruppi=[0,1,2,3].filter(g=>
    new Set([...uniche.values()].filter(x=>x.gruppo===g).map(x=>x.partita)).size>=3)
  gruppi.push(4) // Tutte le celle senza enfasi locale.
  const dati={versioni:[...memoria],partite:[...partite.values()],gruppi,origini,
    duplicati:somma(origini,x=>x.ordinarie+x.figli-x.ritenute)}
  archivio.set(v,dati)
  return dati
}

// Proporzioni del segnale da esito, quota corrente nella componente PVS,
// peso relativo di un figlio stabile. Nessun esito attribuito alla rivale.
const segnali={
  seguito:{esito:0,corrente:.25,figlio:1},
  misto:{esito:.45,corrente:.10,figlio:1},
  profondo:{esito:.10,corrente:.65,figlio:4}
}
const correzioni=[.10,.25,.50]
function bersaglio(x,h) {
  const {esito,corrente,figlio}=segnali[h.segnale]
  const {a,r,grado}=x
  const quota=grado===2 || x.giocata?esito:0
  const ricerca=grado===2?corrente*r.ricerca+(1-corrente)*r.seguito:x.profonda
  const residuo=quota*(r.esito-a)+(1-quota)*(x.attuale?1:.7)*(ricerca-a)
  const obiettivo=grado===4?x.profonda:probabilita(a+h.correzione*limita(residuo,.35))
  const peso=(x.gruppo===h.gruppo?2.5:1)*(grado===2?1:grado===1 ? .25 : figlio)
  return {fen:x.fen,obiettivo,peso}
}
function bilancia(g,h) {
  const a=g.righe.map(x=>bersaglio(x,h)), totale=somma(a,x=>x.peso)
  for(const x of a) x.peso/=totale
  return a
}
export function esempi(memoria,h,v) {
  return prepara(memoria,v).partite.flatMap(g=>bilancia(g,h))
}

// Una stima economica prima di toccare la rete. In ogni fascia di probabilità
// si simula una correzione appresa dagli altri incontri, con segno del tratto.
// Le etichette della partita tenuta fuori entrano solo nel conteggio dell'errore.
function anteprima(dati,h) {
  function accumulatore() {
    return Array.from({length:5},()=>({peso:0,delta:0}))
  }
  const tutte=accumulatore()
  const singole=dati.partite.map(g=>{
    const celle=accumulatore()
    const esempi=bilancia(g,h)
    for(const [j,x] of g.righe.entries()) {
      const {peso,obiettivo}=esempi[j]
      for(const a of [celle[x.fascia],tutte[x.fascia]]) {
        a.peso+=peso
        a.delta+=peso*x.turno*(obiettivo-x.a)
      }
    }
    return celle
  })
  const errore=(r,q)=>((r.esito-q)**2+(r.seguito-q)**2)/2
  let prima=0, dopo=0
  for(const [i,g] of dati.partite.entries()) {
    prima+=media(g.test,x=>errore(x.r,x.a))
    dopo+=media(g.test,x=>{
      const s=tutte[x.fascia], u=singole[i][x.fascia]
      const salto=.5*(s.delta-u.delta)/(2+s.peso-u.peso)
      return errore(x.r,probabilita(x.a+x.turno*salto))
    })
  }
  const n=dati.partite.length
  return relativo(prima/n,dopo/n)
}

// Regressione ridge su indicatori di gruppo, segnale e correzione, con
// interazioni. Risoluzione in forma duale, al massimo 23 righe nel ciclo 6.
function kernel(a,b) {
  const g=Number(a.gruppo===b.gruppo), s=Number(a.segnale===b.segnale)
  const c=Number(a.correzione===b.correzione)
  return .25+.5*g+.75*s+.5*c+.25*(g*s+g*c+s*c)+.25*g*s*c
}
const prodotto=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
function stimaStorica(osservate,y) {
  // L L^T = K+I. L'incertezza dipende solo dalle proposte già sondate.
  const L=[]
  function risolvi(valori) {
    const z=[]
    for(const [i,r] of L.entries()) z.push((valori[i]-prodotto(z,r))/r[i])
    return z
  }
  for(const a of osservate) {
    const r=risolvi(osservate.slice(0,L.length).map(b=>kernel(a,b)))
    L.push([...r,Math.sqrt(1+kernel(a,a)-prodotto(r,r))])
  }
  const z=risolvi(osservate.map(y))
  return a=>{
    const q=risolvi(osservate.map(b=>kernel(a,b)))
    return {media:prodotto(q,z),incertezza:.01*Math.sqrt(Math.max(0,kernel(a,a)-prodotto(q,q)))}
  }
}

function scegliRicette(percorso,ciclo,spazio,riscontri) {
  const casuale=percorso==='R'
  const trasferisci=stimaStorica(riscontri,h=>limita(trasferimento(h)-h.anteprima,.15))
  const gioco=stimaStorica(riscontri.filter(h=>h.punti!=null),sfida)
  const previsioni=spazio.map(x=>{
    const {media:appreso,incertezza}=trasferisci(x)
    const previsione=x.anteprima+appreso
    const riscontroSfida=gioco(x).media
    assert(Number.isFinite(previsione+riscontroSfida))
    return {...x,appreso,previsione,incertezza,riscontroSfida,merito:previsione+.03*riscontroSfida}
  })
  const rimaste=[...previsioni], proposte=[]
  for(let j=1;j<=4;j++) {
    // L'esplorazione condiziona soltanto la varianza sulle proposte già
    // scelte per questo lotto. Nessun esito ipotetico modifica la media.
    const sigma=stimaStorica([...riscontri,...proposte],()=>0)
    const motivo=casuale?'Uniforme':j===1?'Merito':j===2?'Incertezza':'Merito più incertezza'
    const priorita=x=>casuale?0:j===1?x.merito:j===2?sigma(x).incertezza:x.merito+sigma(x).incertezza
    const scelta=rimaste.reduce((a,b)=>priorita(b)>priorita(a)?b:a)
    rimaste.splice(rimaste.indexOf(scelta),1)
    proposte.push({nome:percorso+ciclo+j,semeTraining:15040+100*ciclo+j,...scelta,
      motivo,incertezzaCondizionata:sigma(scelta).incertezza})
  }
  return {previsioni,proposte}
}

const stessa=(a,b)=>a.gruppo===b.gruppo && a.segnale===b.segnale && a.correzione===b.correzione
export function proponi(percorso,ciclo,memoria,riscontri,v) {
  assert(['D','R'].includes(percorso) && memoria.length===ciclo)
  const dati=prepara(memoria,v), spazio=[]
  for(const gruppo of dati.gruppi) for(const segnale of Object.keys(segnali)) for(const correzione of correzioni) {
    const x={gruppo,segnale,correzione}
    spazio.push({...x,anteprima:anteprima(dati,x)})
  }
  const seme=15020+100*ciclo, ordinate=permuta(spazio,seme)
  const senza=scegliRicette(percorso,ciclo,ordinate,[])
  const con=percorso==='D'?scegliRicette(percorso,ciclo,ordinate,riscontri):senza
  const diverse=con.proposte.filter(x=>!senza.proposte.some(y=>stessa(x,y))).length
  const postiCambiati=con.proposte.filter((x,j)=>!stessa(x,senza.proposte[j])).length
  return {percorso,ciclo,seme,origini:dati.origini,duplicati:dati.duplicati,riscontri:riscontri.map(h=>h.nome),
    previsione:'Riduzione relativa della media dei due errori quadratici rispetto al genitore sulle nuove partite di controllo.',
    ...con,senzaRiscontro:senza.proposte,diverse,postiCambiati}
}
