import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { punteggio } from '../auto04/esito.mjs'
import { controllo } from '../pilota/partite.mjs'

const avversari=['C','V']
const perAvversario=f=>Object.fromEntries(avversari.map(k=>[k,f(k)]))
const percento=punti=>100*punti/96
const semeBootstrap=17081, repliche=10000

function percentili(v) {
  v.sort((a,b)=>a-b)
  const ic=[v[249],v[9749]]
  return {ic,includePareggio:ic[0]<=50 && ic[1]>=50}
}

export function confronto(partite,controlli,seme,primaria) {
  assert.equal(partite.length,192)
  assert.equal(new Set(partite.map(g=>g.id)).size,192)
  const gruppi=Map.groupBy(partite,g=>g.famiglia)
  const famiglie=[...gruppi.keys()].sort()
  assert.equal(famiglie.length,24)
  const contro=(a,k)=>a.filter(g=>g.avversario===k)
  const punteggi=a=>perAvversario(k=>punteggio(contro(a,k),'P'))
  const righe={}, radici=new Set()
  for(const f of famiglie) {
    const dati=gruppi.get(f)
    const aperture=Map.groupBy(dati,g=>g.apertura)
    assert.equal(aperture.size,2)
    for(const [id,g] of aperture) {
      assert(!radici.has(id))
      radici.add(id)
      assert.equal(g.length,4)
      for(const r of g) {
        assert.deepEqual([r.fen,r.mosse],[g[0].fen,g[0].mosse])
        assert.deepEqual([r.bianco,r.nero].sort(),['P',r.avversario].sort())
      }
      for(const k of avversari) assert.deepEqual(contro(g,k).map(r=>r.bianco).sort(),['P',k].sort())
    }
    righe[f]=punteggi(dati)
  }
  const prove=punteggi(partite), estrai=random(semeBootstrap)
  const campioni={C:[],V:[],minimo:[]}
  for(let i=0;i<repliche;i++) {
    const punti={C:0,V:0}
    for(let j=0;j<24;j++) {
      const gruppo=righe[famiglie[Math.floor(estrai()*24)]]
      for(const k of avversari) punti[k]+=gruppo[k].punti
    }
    for(const k of avversari) campioni[k].push(percento(punti[k]))
    campioni.minimo.push(percento(Math.min(punti.C,punti.V)))
  }
  for(const k of avversari) {
    assert.equal(prove[k].n,96)
    Object.assign(prove[k],percentili(campioni[k]))
  }
  const minimo={percentuale:Math.min(prove.C.percentuale,prove.V.percentuale),...percentili(campioni.minimo)}
  const regolare=controlli.anomalie===0 && controlli.partite===192 && controlli.massimoPartite===12 &&
    controlli.massimoRicerche===12 && controlli.nsDodici>0
  const superaEntrambi=minimo.percentuale>50
  const candidato=primaria && regolare && superaEntrambi
  return {seme,primaria,prove,minimo,regolare,superaEntrambi,candidato,semeBootstrap,repliche,famiglie:righe}
}

export function costi(giochi,sim) {
  const motori={}
  let turni=0,riusi=0
  for(const g of giochi) for(const [i,q] of g.replies.entries()) {
    turni++
    const v=controllo(q), fonte=g.tempi[i][3]
    assert.equal(v.ttbytes,125829120)
    assert.equal(v.move,q.move)
    const a=motori[q.engine]??={n:0,riusiInterni:0,riusiPrecedenti:0,nodi:0,ns:0,livelli:0,protezioni:0}
    if(fonte) {
      riusi++
      if(typeof fonte==='string') a.riusiPrecedenti++
      else a.riusiInterni++
    } else {
      a.n++
      a.nodi+=v.nodes
      a.ns+=q.ns
      a.livelli+=v.decisions
      a.protezioni+=Number(v.nodes<262144)
    }
  }
  assert.deepEqual([turni,riusi,turni-riusi],[sim.turni,sim.riusi,sim.ricerche])
  return {motori,turni,riusi,ricerche:turni-riusi}
}

// Le repliche non possono cambiare la candidatura né aumentare il numero di famiglie.
export function decisione(esiti) {
  const [primo,...repliche]=esiti
  assert(primo.primaria && repliche.length<=2 && repliche.every(e=>!e.primaria && !e.candidato))
  return {semePrimario:primo.seme,candidato:primo.candidato,
    verdetto:primo.candidato?'P del primo seme candidato da confermare':'Nessuna candidatura, conservare C',
    risultati:esiti.map(({seme,prove,minimo,regolare,superaEntrambi})=>({seme,prove,minimo,regolare,superaEntrambi})),
    ripetutoInEntrambe:repliche.length===2?esiti.every(e=>e.regolare && e.superaEntrambi):null}
}
