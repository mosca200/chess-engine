import assert from 'node:assert/strict'
import test from 'node:test'
import { programma } from './calendario.mjs'
import { costi, riepilogo } from './esito.mjs'

const patta='1/2-1/2'
const vittoria=g=>g.bianco===g.chi?'1-0':'0-1'
const sconfitta=g=>g.bianco===g.chi?'0-1':'1-0'
const turno=(i,engine,move)=>({engine,move,position:'storia'+i,fen:'stato'+i,ply:3+i,
  nodi:262144,profondita:4+i,cambi:i%2,ns:1e6*(1+i)})

// Solo radici e registri artificiali. Si usa il calendario effettivo.
// Le due reti scelgono mosse distinte al loro secondo turno, poi i
// registri possono divergere anche alle risposte di C.
const radice=i=>{
  const board=Array(64).fill('.')
  board[4]='k'
  board[60]='K'
  board[63]='R'
  board[8+(i>>4)]='p'
  board[40+(i%16)]='P'
  const fen=board.join('').match(/.{8}/g).join('/').replace(/\.+/g,v=>v.length)+' w K - 0 1'
  return {fen,famiglia:'f'+String(i%24).padStart(2,'0'),mosse:['prima',String(i)]}
}
const piano={studio:Array.from({length:96},(_,i)=>radice(i+144)),radici:Array.from({length:144},(_,i)=>radice(i))}

function torneo(coincidenti=false,studio=false) {
  const partite=programma(piano,coincidenti)[studio?'esperienza':'finale']
  for(const g of partite) {
    g.replies=Array.from({length:4},(_,i)=>{
      const engine=i%2?g.nero:g.bianco
      return turno(i,engine,i<2?'comune':engine)
    })
    g.tempi=g.replies.map(()=>[1,0,1e8])
    g.result=patta
  }
  const turni=partite.length*4
  const sim={partite:partite.length,turni,riusi:0,ricerche:turni,anomalie:0,
    massimoPartite:12,massimoRicerche:12,nsDodici:1}
  return {partite,sim}
}

test('96 partite autonome, N0 gioca entrambi i colori e si contano tutti i turni una volta',()=>{
  const {partite,sim}=torneo(false,true)
  const {totale:x,perGiocatore,serie}=costi(partite,sim)
  assert.deepEqual(Object.keys(perGiocatore),['N0'])
  assert.deepEqual(perGiocatore.N0,x)
  assert.deepEqual(serie['N0-N0'].totale,x)
  assert.deepEqual([x.turni,x.cambi,x.nodi,x.msPerRicerca,x.profonditaMedia,x.percentualeConCambi],
    [384,192,384*262144,2.5,5.5,50])
})

test('punteggi, differenze e candidature da 864 registri, colori invertiti e riusi separati',()=>{
  const {partite,sim}=torneo()
  for(const g of partite) g.result=g.chi==='N'?vittoria(g):sconfitta(g)
  const riuso=partite.find(g=>g.bianco==='C' && g.nero==='H')
  const fonte=partite.find(g=>g.bianco==='C' && g.nero==='N' && g.apertura===riuso.apertura)
  riuso.tempi[0]=[1,0,0,fonte.id]
  sim.riusi++
  sim.ricerche--
  const {esito:e,famiglie:f,spesa:s}=riepilogo(partite,sim)
  assert.deepEqual([e.primaria,e.seme,e.repliche],['N-C',23081,10000])
  assert.deepEqual([e.prove['N-C'].vinte,e.prove['H-C'].perse,e.prove['N-H'].punti],[288,288,288])
  assert.deepEqual(e.differenza.ic,[100,100])
  assert(e.beneficio && e.candidatoN)
  for(const x of Object.values(f.perFamiglia)) for(const r of Object.values(x))
    assert.deepEqual([r.n,r.bianco.n,r.nero.n],[12,6,6])
  assert.deepEqual([e.appaiate.miglioriN,e.appaiate.mosseDiverse,e.appaiate.turniComuni],[288,288,576])
  assert.equal(e.appaiate.percentualeMosseDiverse,50)
  assert.equal(s.totale.riusi,1)
  assert.equal(s.totale.nodi-s.totale.nodiFisici,262144)
  assert.equal(s.serie['H-C'].perGiocatore.C.ns-s.serie['H-C'].perGiocatore.C.nsFisici,1e6)
  sim.anomalie++
  const irregolare=riepilogo(partite,sim).esito
  assert(!irregolare.beneficio && !irregolare.candidatoN)
})

test('il ricampionamento comune conserva la dipendenza fra le due serie contro C',()=>{
  const {partite,sim}=torneo()
  for(const g of partite) {
    if(g.avversario==='C') g.result=Number(g.famiglia.slice(1))<12?vittoria(g):sconfitta(g)
    else g.result=g.bianco==='N'?vittoria(g):sconfitta(g)
  }
  const x=riepilogo(partite,sim)
  const {prove:p,differenza:d}=x.esito
  assert(p['N-C'].ic[0]<50 && p['N-C'].ic[1]>50)
  assert.deepEqual(p['N-C'],p['H-C'])
  assert.deepEqual(d.ic,[0,0])
  assert.deepEqual(p['N-H'].ic,[50,50])
  assert.deepEqual(x.famiglie.totale['N-H'].bianco.ic,[100,100])
  assert.deepEqual(x.famiglie.totale['N-H'].nero.ic,[0,0])
  assert(!x.esito.beneficio && !x.esito.candidatoN)
  assert.deepEqual(riepilogo(partite.reverse(),sim),x)
})

test('un diretto incerto o uno scarto nullo impediscono di attribuire un beneficio',()=>{
  const {partite,sim}=torneo()
  for(const g of partite) if(g.chi==='H') g.result=sconfitta(g)
  const x=riepilogo(partite,sim).esito
  assert.deepEqual(x.differenza.ic,[50,50])
  assert.equal(x.prove['N-H'].lettura,'incerto')
  assert(!x.beneficio)
  for(const g of partite) g.result=g.avversario==='H'?vittoria(g):patta
  const y=riepilogo(partite,sim).esito
  assert.equal(y.prove['N-H'].lettura,'favorevole')
  assert.deepEqual(y.differenza.ic,[0,0])
  assert(!y.beneficio)
})

test('pesi identici, una sola serie fisica, nessun diretto e attribuzione indeterminata',()=>{
  const {partite,sim}=torneo(true)
  for(const g of partite) g.result=sconfitta(g)
  const {esito:e,spesa:s}=riepilogo(partite,sim,true)
  assert.deepEqual(Object.keys(s.serie),['N-C'])
  assert.equal(e.prove['N-C'].lettura,'sconfitta')
  assert.deepEqual(e.prove['N-C'],e.prove['H-C'])
  assert.equal(e.prove['N-H'],null)
  assert.equal(e.appaiate.sequenzeIdentiche,288)
  assert.equal(e.appaiate.esitiUguali,288)
  assert.equal(e.beneficio,null)
  assert.equal(e.partite,288)
})

test('rifiuto di archivi parziali, duplicati, costi e storie incoerenti',()=>{
  const {partite,sim}=torneo()
  const check=()=>riepilogo(partite,sim)
  assert.throws(()=>riepilogo(partite.slice(1),sim))
  const g=partite[0]
  g.id=2
  assert.throws(check)
  g.id=1
  const q=g.replies[0]
  q.nodi--
  assert.throws(check)
  q.nodi++
  q.cambi=q.profondita
  assert.throws(check)
  q.cambi=0
  q.position='altra'
  assert.throws(check)
  q.position='storia0'
  g.replies[1].move='diversa per C'
  assert.throws(check)
})
