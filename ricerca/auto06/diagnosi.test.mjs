import assert from 'node:assert/strict'
import { test } from 'node:test'
import { p } from '../auto01/comune.mjs'
import { prepara, statistiche, sovrapposizioni } from './diagnosi.mjs'

const m='e2e4', d='d2d4', a='g1f3', b='c2c4'
const giudizio=(mossa,y)=>({
  classe:mossa===m?'invariata':y==='?'?'incerta':y==='='?'dimostrata':y===0?'neutra':'stima',
  y:typeof y==='number'?y:0
})
function riga(id,rete,y,A=m,ya=0,S=m,ys=0) {
  return {id,mosse:{PVS:m,rete,AlphaBeta:A,SogliaConferma:S},giudizi:{
    rete:giudizio(rete,y),AlphaBeta:giudizio(A,ya),SogliaConferma:giudizio(S,ys)}}
}

test('I contributi mantengono il peso di ciascun turno entro partita e famiglia',()=>{
  const righe=[riga(1,m,0),riga(2,d,1),riga(3,d,-1),riga(4,d,'?'),riga(5,d,0),riga(6,d,'=')]
  const indice=new Map(righe.map(r=>[r.id,r]))
  const storie=righe.map(({id})=>({id,fen:id,famiglia:id<6?'A':'B',partita:id<5?1:id,
    giocata:m,previsione:p(0),seguito:id===1?0:1,esito:id===3?0:1}))
  const viste=[]
  const osservazioni=prepara(storie,indice,()=>0,fen=>fen===4?0:180,false,x=>viste.push(x))
  assert.deepEqual(viste.map(r=>r.id),[1,2,3,4,5,6])
  assert.deepEqual(viste[0],{id:1,peso:1/16,cpPrima:0,cpDopo:180,probabilitaPrima:.5,
    probabilitaDopo:p(180),delta:osservazioni[0].delta})
  assert.deepEqual(osservazioni.map(r=>r.peso),[1/16,1/16,1/16,1/16,1/4,1/2])
  const s=statistiche(osservazioni)
  assert.equal(s.n,6)
  assert.equal(s.statiche,5)
  assert.equal(s.probabilita,5)
  assert.equal(s.perStatica.invariata.diverse,1)
  assert.equal(s.perStatica.variata.uguali,1)
  const {seguito,esito,media}=s.errori
  const guadagno=.25-(p(180)-1)**2, perdita=.25-p(180)**2
  assert.equal(seguito.uguali,perdita/16)
  assert(Math.abs(seguito.diverse-14*guadagno/16)<1e-14)
  assert.equal(esito.uguali,guadagno/16)
  assert(Math.abs(esito.diverse-(13*guadagno+perdita)/16)<1e-14)
  assert.equal(seguito.incrocio.migliora.regressioni,1)
  assert.equal(esito.incrocio.peggiora.regressioni,1)
  assert.equal(media.incrocio.pari.incerti,1)
  assert.equal(media.incrocio.migliora.guadagni,1)
  assert.equal(media.incrocio.migliora.neutri,2)
  assert.equal(media.incrocio.peggiora.uguali,1)
  assert.deepEqual(s.mosse.classi,{invariata:1,incerta:1,neutra:1,stima:2,dimostrata:1})
  assert.equal(s.mosse.saldo,0)
})

test('Un comune bersaglio di terzi non sostituisce la previsione del riferimento C',()=>{
  const q=riga(1,m,0)
  const storie=[{id:1,fen:'x',famiglia:'A',partita:1,giocata:d,previsione:p(100),seguito:1,esito:0}]
  const dati=prepara(storie,new Map([[1,q]]),()=>0,()=>180,true)
  const s=statistiche(dati)
  assert.equal(s.errori.media.prima,.25)
  assert.equal(s.errori.media.diverse,0)
  assert(s.errori.media.uguali<0)
  assert.throws(()=>prepara(storie,new Map([[1,q]]),()=>0,()=>180))
})

test('Nel confronto comune contare una sola volta le alternative condivise',()=>{
  const righe=[
    riga(1,d,1,d,1,d,1),
    riga(2,d,-1,d,-1,b,1),
    riga(3,m,0,a,1,a,1),
    riga(4,d,'?',a,1,b,1),
    riga(5,d,1,a,1,b,0),
    riga(6,d,1),
    riga(7,m,0)
  ]
  const storie=righe.map(r=>({id:r.id,fen:r.id,partita:1,famiglia:'f',seguito:1,esito:.5}))
  const indice=new Map(righe.map(r=>[r.id,r]))
  const dati=prepara(storie,indice,()=>0,()=>0,true)
  const s=sovrapposizioni(dati)
  assert.equal(s.guadagniCondivisi.storie,1)
  assert.equal(s.guadagniCondivisi.entrambeStessa,1)
  assert.equal(s.regressioniCondivise.soloAlphaBeta,1)
  assert.equal(s.miglioriRicerche.storie,5)
  assert.equal(s.sfuggite.storie,3)
  assert.equal(s.sfuggite.figli,4)
  assert.equal(s.sfuggiteConMossaInvariata.storie,1)
  assert.equal(s.sfuggiteConRegressione.storie,1)
  assert.equal(s.altreMigliori.storie,4)
  assert.equal(s.guadagniSoloRete,1)
  assert.equal(s.tutteUguali,1)
  indice.get(1).giudizi.AlphaBeta.y=-1
  assert.throws(()=>prepara(storie,indice,()=>0,()=>0,true))
})

test('Cambi in centesimi distinti anche a probabilità satura',()=>{
  const storie=[{id:1,fen:'f',famiglia:'A',partita:1,giocata:m,previsione:p(28000),seguito:1,esito:1}]
  const s=statistiche(prepara(storie,new Map([[1,riga(1,d,1)]]),()=>28000,()=>27999))
  assert.equal(s.statiche,1)
  assert.equal(s.probabilita,0)
  assert.equal(s.errori.media.incrocio.pari.guadagni,1)
})
