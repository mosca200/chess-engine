import assert from 'node:assert/strict'
import test from 'node:test'
import { migliore, seleziona, programma, sfide, sviluppo, confronto, costi } from './esito.mjs'

const radici=n=>Array.from({length:n},(_,i)=>({famiglia:'g'+(i%(n/((n===48)?2:3))),fen:String(i),mosse:['e2e4']}))
const e=['pezzi',4,'S','C'], r=['saldo',0,'C','A']
const partita=g=>({...g,result:'1/2-1/2'})
const spesa={perStrategia:{E:{modalita:{A:{turni:10},C:{turni:0},S:{turni:25}}}},anomalie:0}

test('parità a punti, genitore, poi dimensione poi ordine',()=>{
  const prove=[3,2,2,1,1].map((dimensione,ordine)=>({genitore:!ordine,dimensione,ordine,punti:24}))
  assert.equal(migliore(prove).ordine,0)
  prove[0].punti=20
  assert.equal(migliore(prove).ordine,3)
  prove[1].punti=24.5
  assert.equal(migliore(prove).ordine,1)
  assert.equal(migliore(prove.reverse()).ordine,1)
})

test('prima generazione comune e identità fra percorsi con punteggi separati',()=>{
  const strategie=['A',e,r,['stasi',1,'S','A'],['donne',0,'A','S']].map((albero,i)=>
    ({id:i?'X'+i:'A',albero,dimensione:Number(i>0)}))
  const gruppi={ER:{strategie}}, piano=sviluppo(gruppi)
  const giochi=programma('gen1',radici(24),piano).map(partita)
  assert.equal(giochi.length,240)
  const risultato=seleziona(gruppi,piano,giochi)
  assert.deepEqual(risultato.vincitori,{E:{id:'A',albero:'A'},R:{id:'A',albero:'A'}})
  const altri={E:{strategie},R:{strategie:strategie.map(x=>({...x,id:'R'+x.id}))}}
  const p=sviluppo(altri)
  assert.equal(p.incontri.length,5)
  assert.equal(p.fonti.RX3,'X3')
  giochi.find(g=>g.bianco==='X1').result='1-0'
  const esito=seleziona(altri,p,giochi)
  assert.equal(esito.vincitori.E.id,'X1')
  assert.equal(esito.vincitori.R.id,'RX1')
  assert.equal(esito.classifiche.R.prove[1].punti,24.5)
  assert.throws(()=>sviluppo({ER:{strategie:[...strategie.slice(0,4),strategie[0]]}}))
})

test('finale appaiata, fonti condivise, identità senza punti e nessuna candidatura artificiale',()=>{
  const gioco=(E,R)=>{
    const p=sfide({E:{albero:E},R:{albero:R}})
    const giochi=programma('finale',radici(48),p).map(g=>({...g,result:g.bianco==='E'?'1-0':'0-1'}))
    return {p,giochi,esito:confronto(giochi,p,spesa)}
  }
  const comune=gioco(e,'A').esito
  assert.equal(comune.partite,288)
  assert.deepEqual(comune.prove.R,comune.prove.A)
  assert.equal(comune.prove.R.fonte,'A')
  for(const [a,b,k] of [[e,e,'R'],['A',e,'A'],['A','A','R']]) {
    const esito=gioco(a,b).esito
    assert.deepEqual(esito.prove[k],{identico:true})
    assert(!esito.candidato)
  }
  const {p,giochi,esito}=gioco(e,r)
  assert.equal(giochi.length,384)
  assert(esito.candidato)
  assert(!confronto(giochi,p,spesa,1).candidato)
  const unica=structuredClone(spesa)
  unica.perStrategia.E.modalita.S.turni=0
  assert(!confronto(giochi,p,unica).candidato)
  for(const g of giochi) g.result=Number(g.famiglia.slice(1))%2===0?'1-0':'0-1'
  const pari=confronto(giochi,p,spesa)
  assert(!pari.candidato)
  assert.deepEqual(pari.prove.R.ic,[50,50])
  assert(pari.prove.R.includePareggio)
  for(const g of giochi) if(g.bianco==='E') g.result='1-0'
  const altro=confronto(giochi,p,spesa)
  assert.deepEqual(altro.prove.C.ic,altro.prove.R.ic)
  assert(altro.prove.R.ic[1]>75 && altro.prove.R.ic[0]<75)
})

test('nodi addebitati, nodi fisici, credito riportato e modalità effettive',()=>{
  const g={bianco:'E',nero:'R',mosse:[],tempi:[[1,1,3],[1,4,4,2],[1,5,8]],replies:[
    {engine:'E',tipo:'A',nodi:65536,creditoPrima:0,creditoDopo:196608,ns:2},
    {engine:'R',tipo:'C',nodi:262144,creditoPrima:0,creditoDopo:0,ns:3},
    {engine:'E',tipo:'S',nodi:262144,creditoPrima:196608,creditoDopo:196608,ns:3}]}
  const sim={riusi:1,turni:3,ricerche:2,anomalie:0}
  const c=costi([g],sim)
  assert.equal(c.totale.nodiFisici,327680)
  assert.equal(c.totale.nodi,589824)
  assert.equal(c.perStrategia.E.cambi,1)
  assert.equal(c.perStrategia.E.modalita.S.frequenza,.5)
  g.replies[2].creditoPrima=0
  assert.throws(()=>costi([g],sim))
})
