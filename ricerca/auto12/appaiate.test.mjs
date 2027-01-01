import assert from 'node:assert/strict'
import test from 'node:test'
import { quota } from '../auto03/ricerca.mjs'
import { appaia } from './appaiate.mjs'

function campione() {
  const partite=[]
  for(const avversario of ['A','C']) for(const chi of ['E','R']) for(const bianco of [chi,avversario]) {
    const e=chi==='E'
    const replies=bianco!==chi?[]:[
      {ply:7,engine:chi,creditoPrima:0,creditoDopo:e?quota/2:0,
        nodi:e?quota/2:quota,effettiva:e?0:1,move:'h2h3'},
      {ply:8,engine:avversario,move:'h7h6'},
      {ply:9,engine:chi,creditoPrima:e?quota/2:0,creditoDopo:e?quota/2:0,
        nodi:quota,effettiva:1,move:e?'a2a3':'g2g3'},
      {ply:10,engine:avversario,move:e?'a7a5':'g7g6'}]
    partite.push({id:partite.length+1,chi,avversario,bianco,apertura:1,
      result:bianco===chi?(e?'1-0':'0-1'):'1/2-1/2',replies})
  }
  return partite
}

test('la prima scelta diversa può precedere la prima mossa diversa',()=>{
  const dati=campione()
  const {riepilogo:{totale:x},dettagli:{A:[c]}}=appaia(dati,1)
  assert.deepEqual([x.sequenzeIdentiche,x.esitiUguali,x.miglioriE,x.peggioriE],[2,2,2,0])
  assert.deepEqual([x.creditoUguale.azioniDiverse,x.creditoDiverso.mosseDiverse],[2,2])
  assert.deepEqual(Object.values(c.prime).map(q=>q.turno),[1,1,2,2])
  assert.equal(c.prime.mossa.stessoCredito,false)
  assert.equal(appaia(dati,1,{R:'E'}).riepilogo.totale.sequenzeIdentiche,4)
  assert.throws(()=>appaia([...dati,dati[0]],1))
  assert.throws(()=>appaia(dati.slice(1),1))
  dati[0].replies[1].move='b7b6'
  assert.throws(()=>appaia(dati,1))
})
