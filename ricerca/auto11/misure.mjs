import assert from 'node:assert/strict'
import { scegli } from '../auto03/modello.mjs'
import { quota } from '../auto03/ricerca.mjs'
import { coerenza } from '../auto10/calendario.mjs'
import { costi } from '../auto08/esito.mjs'

const azioni=['arresti','ordinarie','estensioni']

// Il confronto con A sulla stessa traccia riguarda solo l'azione. Non richiede
// un'altra ricerca e non attribuisce al modello una mossa ipotetica.
function profilo(giochi,id,A) {
  const x={turni:0,nodi:0,utili:0,senzaPunto:0,arresti:0,ordinarie:0,estensioni:0,
    diversiDaA:id==='C'?null:0,residuo:0,partite:0}
  for(const g of giochi) {
    if(g.bianco!==id && g.nero!==id) continue
    x.partite++
    let saldo=0
    for(const q of g.replies) if(q.engine===id) {
      assert.equal(q.creditoPrima,saldo)
      assert.equal(q.processo,id)
      assert.equal(q.tipo,id==='C'?'C':'A')
      assert([0,1,2].includes(q.effettiva))
      if(id==='C') assert.equal(q.effettiva,1)
      if(!q.utile) {
        assert.equal(q.effettiva,1)
        x.senzaPunto++
      } else {
        x.utili++
        x[azioni[q.effettiva]]++
        if(id!=='C') {
          assert.equal(q.effettiva,q.traccia.a)
          if(scegli(A,q.traccia.x,saldo)!==q.effettiva) x.diversiDaA++
        }
      }
      if(q.effettiva===2) assert(saldo>=quota)
      saldo+=quota-q.nodi
      assert.equal(saldo,q.creditoDopo)
      assert(saldo>=0)
      x.nodi+=q.nodi
      x.turni++
    }
    x.residuo+=saldo
  }
  assert.equal(x.residuo,x.turni*quota-x.nodi)
  assert.equal(x.turni,x.senzaPunto+x.utili)
  if(id==='A') assert.equal(x.diversiDaA,0)
  return {...x,nodiPerTurno:x.turni?x.nodi/x.turni:null}
}

// Una sola osservazione per coppia, radice, colore e avversario. Confronta
// tutta la sequenza fino alla prima mossa diversa, senza contare due volte
// il seguito di partite che hanno già preso direzioni diverse.
export function diversita(giochi) {
  const candidati=[...new Set(giochi.map(g=>g.chi))].sort()
  const indice=new Map(candidati.map(k=>[k,new Map()]))
  for(const g of giochi) {
    const k=[g.apertura,g.avversario,g.bianco===g.chi].join('/')
    assert(!indice.get(g.chi).has(k))
    indice.get(g.chi).set(k,g)
  }
  const coppie={}
  for(const [i,p] of candidati.entries()) for(const q of candidati.slice(i+1)) {
    const a=indice.get(p), b=indice.get(q)
    assert.equal(a.size,b.size)
    const x={partite:0,sequenzeUguali:0,primaDifferenzaCandidato:0,primaDifferenzaAvversario:0,
      turniPropriAppaiati:0,azioniDiverse:0,saldiUguali:0,mosseDiverseASaldoUguale:0}
    for(const [k,g] of a) {
      const h=b.get(k)
      assert.equal(g.fen,h.fen)
      assert.deepEqual(g.mosse,h.mosse)
      x.partite++
      let diversa=false
      for(const [j,l] of g.replies.entries()) {
        const r=h.replies[j]
        assert(r && r.position===l.position)
        const proprio=l.engine===p
        assert.equal(proprio,r.engine===q)
        if(proprio) {
          x.turniPropriAppaiati++
          if(l.effettiva!==r.effettiva) x.azioniDiverse++
          if(l.creditoPrima===r.creditoPrima) {
            x.saldiUguali++
            if(l.move!==r.move) x.mosseDiverseASaldoUguale++
          }
        }
        if(l.move!==r.move) {
          if(proprio) x.primaDifferenzaCandidato++
          else x.primaDifferenzaAvversario++
          diversa=true
          break
        }
      }
      if(!diversa) {
        assert.equal(h.replies.length,g.replies.length)
        assert.equal(h.result,g.result)
        x.sequenzeUguali++
      }
    }
    // A o C hanno visto la stessa storia dall'inizio e hanno lo stesso saldo.
    assert.equal(x.primaDifferenzaAvversario,0)
    coppie[p+'-'+q]=x
  }
  return coppie
}

export function misura(giochi,sim,A) {
  assert.equal(sim.anomalie,0)
  const spesa=costi(giochi,sim)
  const profili={}
  for(const [id,x] of Object.entries(spesa.perStrategia)) {
    const p=profilo(giochi,id,A)
    assert.deepEqual([p.turni,p.nodi,p.residuo],[x.turni,x.nodi,x.creditoFinale])
    profili[id]=p
  }
  const verifica=coerenza(giochi)
  assert.equal(verifica.gruppi+verifica.verifiche,sim.turni)
  return {costi:spesa,profili,coerenza:verifica,diversita:diversita(giochi)}
}
