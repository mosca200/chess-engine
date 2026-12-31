import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { punteggio } from '../auto04/esito.mjs'
import { equivalenti } from './alberi.mjs'

const avversari=['C','A','S','R']
const perAvversario=f=>Object.fromEntries(avversari.map(k=>[k,f(k)]))

// I nomi appartengono al calendario e al PGN, mai ai segnali di un albero.
export function sviluppo(gruppi) {
  const strategie={C:'C'}, incontri=[], fonti={}
  for(const {strategie:elenco} of Object.values(gruppi)) {
    assert.equal(elenco.length,5)
    for(const {id,albero} of elenco) {
      if(Object.hasOwn(strategie,id)) assert.deepEqual(strategie[id],albero)
      assert(!equivalenti(albero,'C'))
      const prima=incontri.find(k=>equivalenti(strategie[k],albero))
      strategie[id]=albero
      fonti[id]=prima??id
      if(!prima) incontri.push(id)
    }
    assert.equal(new Set(elenco.map(s=>fonti[s.id])).size,5)
  }
  return {strategie,fonti,incontri:incontri.map(k=>[k,'C'])}
}

export function sfide(vincitori) {
  const strategie={E:vincitori.E.albero,C:'C',A:'A',S:'S',R:vincitori.R.albero}
  const fonti={}, incontri=[]
  for(const k of avversari) {
    if(equivalenti(strategie.E,strategie[k])) fonti[k]=null
    else {
      const prima=incontri.find(([,id])=>equivalenti(strategie[id],strategie[k]))
      fonti[k]=prima?.[1]??k
      if(!prima) incontri.push(['E',k])
    }
  }
  return {strategie,fonti,incontri}
}

export function programma(fase,radici,{incontri}) {
  const calendario=[]
  for(const [chi,avversario] of incontri) for(const bianco of [chi,avversario]) {
    const nero=bianco===chi?avversario:chi
    for(const [i,{famiglia,mosse,fen}] of radici.entries()) {
      calendario.push({id:calendario.length+1,fase,apertura:i+1,famiglia,mosse,fen,chi,avversario,bianco,nero})
    }
  }
  assert.equal(calendario.length,radici.length*2*incontri.length)
  return calendario
}

export function migliore(prove) {
  assert.equal(prove.length,5)
  return [...prove].sort((a,b)=>b.punti-a.punti || Number(b.genitore)-Number(a.genitore) ||
    a.dimensione-b.dimensione || a.ordine-b.ordine)[0]
}

function coppie(giochi,n,chi,altro) {
  assert.equal(giochi.length,n*2)
  const gruppi=Map.groupBy(giochi,g=>g.apertura)
  assert.equal(gruppi.size,n)
  for(const [a,b] of gruppi.values()) {
    assert.deepEqual([a.bianco,b.bianco].sort(),[chi,altro].sort())
    assert.equal(a.bianco,b.nero)
    assert.equal(a.nero,b.bianco)
    assert.deepEqual([a.famiglia,a.fen,a.mosse],[b.famiglia,b.fen,b.mosse])
  }
}

export function seleziona(gruppi,{fonti},partite) {
  const classifiche={}, vincitori={}
  for(const [k,{strategie}] of Object.entries(gruppi)) {
    const prove=strategie.map(({id,dimensione},ordine)=>{
      const fonte=fonti[id]
      const giochi=partite.filter(g=>g.chi===fonte)
      coppie(giochi,24,fonte,'C')
      return {id,fonte,ordine,dimensione,genitore:ordine===0,...punteggio(giochi,fonte)}
    })
    const v=migliore(prove)
    classifiche[k]={prove,vincitore:v.id}
    const {id,albero}=strategie[v.ordine]
    for(const percorso of k==='ER'?['E','R']:[k]) vincitori[percorso]={id,albero}
  }
  return {classifiche,vincitori,partite:partite.length}
}

function contatore() {
  return {turni:0,nodi:0,riusi:0,ricerche:0,nodiFisici:0,nsFisici:0}
}
function contabilizza(x,q,riuso) {
  x.turni++
  x.nodi+=q.nodi
  if(riuso) x.riusi++
  else {
    x.ricerche++
    x.nodiFisici+=q.nodi
    x.nsFisici+=q.ns
  }
  x.nodiPerTurno=x.nodi/x.turni
}
export function costi(giochi,sim) {
  const totale=contatore(), perStrategia={}
  for(const g of giochi) {
    const conti={[g.bianco]:0,[g.nero]:0}, ultime={}
    for(const [i,q] of g.replies.entries()) {
      const {engine:k,tipo:t,nodi}=q, riuso=Boolean(g.tempi[i][3])
      const x=perStrategia[k]??={...contatore(),modalita:{A:contatore(),C:contatore(),S:contatore()},
        cambi:0,creditoFinale:0,piccoCredito:0,estensioni:0,risparmi:0}
      assert.equal(k,(g.mosse.length+i)%2?g.nero:g.bianco)
      assert.equal(q.creditoPrima,conti[k])
      assert(nodi>0 && nodi<=(t==='A' && conti[k]>=262144?524288:262144))
      conti[k]+=262144-nodi
      assert.equal(q.creditoDopo,conti[k])
      assert(conti[k]>=0)
      x.piccoCredito=Math.max(conti[k],x.piccoCredito)
      if(nodi>262144) x.estensioni++
      if(nodi<262144) x.risparmi++
      if(ultime[k] && ultime[k]!==t) x.cambi++
      ultime[k]=t
      for(const y of [totale,x,x.modalita[t]]) contabilizza(y,q,riuso)
    }
    for(const k of [g.bianco,g.nero]) if(perStrategia[k]) perStrategia[k].creditoFinale+=conti[k]
  }
  for(const x of Object.values(perStrategia)) {
    assert.equal(x.creditoFinale,262144*x.turni-x.nodi)
    for(const m of Object.values(x.modalita)) m.frequenza=m.turni/x.turni
  }
  for(const k of ['riusi','turni','ricerche']) assert.equal(totale[k],sim[k])
  return {partite:giochi.length,totale,perStrategia,anomalie:sim.anomalie}
}

export function confronto(partite,{fonti},spesa,anomalieStudio=0) {
  const gruppi=Map.groupBy(partite,g=>g.famiglia)
  const famiglie=[...gruppi.keys()].sort()
  assert.equal(famiglie.length,24)
  const validi=avversari.filter(k=>fonti[k])
  const seleziona=(g,k)=>g.filter(r=>r.avversario===fonti[k])
  const righe={}, prove=perAvversario(k=>{
    if(!fonti[k]) return {identico:true}
    const giochi=seleziona(partite,k)
    coppie(giochi,48,'E',fonti[k])
    return {fonte:fonti[k],...punteggio(giochi,'E')}
  })
  for(const f of famiglie) {
    const giochi=gruppi.get(f)
    assert.equal(new Set(giochi.map(g=>g.apertura)).size,2)
    righe[f]=perAvversario(k=>{
      if(!fonti[k]) return null
      const quattro=seleziona(giochi,k)
      assert.equal(quattro.length,4)
      return punteggio(quattro,'E')
    })
  }
  const seme=18081, repliche=10000, estrai=random(seme), campioni=perAvversario(()=>[])
  for(let i=0;i<repliche;i++) {
    const punti=perAvversario(()=>0)
    for(let j=0;j<24;j++) {
      const gruppo=righe[famiglie[Math.floor(estrai()*24)]]
      for(const k of validi) punti[k]+=gruppo[k].punti
    }
    for(const k of validi) campioni[k].push(100*punti[k]/96)
  }
  for(const k of validi) {
    const v=campioni[k].sort((a,b)=>a-b)
    const ic=[v[249],v[9749]]
    Object.assign(prove[k],{ic,includePareggio:ic[0]<=50 && ic[1]>=50})
  }
  const modalita=Object.entries(spesa.perStrategia.E.modalita).filter(([,x])=>x.turni>0).map(([k])=>k)
  const anomalie=anomalieStudio+spesa.anomalie
  const candidato=modalita.length>=2 && validi.length===4 && validi.every(k=>prove[k].punti>48) && !anomalie
  return {primaria:'R',prove,modalita,anomalie,candidato,partite:partite.length,seme,repliche,righe,
    verdetto:candidato?'E candidato da confermare, C-PVS resta stabile':'E non candidato, si conserva C-PVS'}
}
