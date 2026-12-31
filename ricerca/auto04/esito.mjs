import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { errori, valuta } from './diagnosi.mjs'

export function punteggio(partite,chi) {
  let vinte=0,patte=0,perse=0
  for(const g of partite) {
    assert(g.bianco===chi || g.nero===chi)
    assert(['1-0','0-1','1/2-1/2'].includes(g.result))
    if(g.result==='1/2-1/2') patte++
    else if((g.result==='1-0')===(chi===g.bianco)) vinte++
    else perse++
  }
  const punti=vinte+patte/2
  return {n:partite.length,vinte,patte,perse,punti,percentuale:100*punti/partite.length}
}

export function seleziona(partite,pool,piano,varianti) {
  const prove=piano.proposte.map(({nome,tema,gruppo,conserva,intensita})=>{
    const giochi=partite.filter(g=>g.bianco===nome || g.nero===nome)
    assert.equal(giochi.length,24)
    const v=errori(pool,piano,valuta(varianti[nome]))
    assert(v.cambi>0,'Modello inattivo in validazione')
    const mirato=v.dettaglio.find(r=>r.tema===tema && r.gruppo===gruppo)
    assert(mirato,'Nessuna osservazione nella cella prevista')
    return {nome,tema,gruppo,conserva,intensita,...punteggio(giochi,nome),errore:v,mirato,
      previsioneRiuscita:mirato.delta>0}
  })
  const migliore=k=>prove.filter(r=>r.nome.startsWith(k)).sort((a,b)=>
    b.punti-a.punti || a.errore.media-b.errore.media || (a.nome<b.nome?-1:1))[0]
  const g=migliore('A'), r=migliore('R')
  const memoria={tema:g.tema,gruppo:g.gruppo,conserva:g.conserva,punti:g.punti,variazioni:g.errore.dettaglio}
  return {prove,autonomo:g.nome,casuale:r.nome,regressione:g.punti<12,memoria}
}

export const coppie=['G2-C','G1-C','G2-G1','G1-R1','G2-R2']
const seme=14081
function intervallo(a) {
  a.sort((a,b)=>a-b)
  const ic=[a[249],a[9749]]
  return {ic,pareggio:ic[0]<=50 && ic[1]>=50,nonDegenere:ic[0]!==ic[1]}
}
export function riepilogo(partite,costo,sim) {
  assert.equal(partite.length,480)
  const famiglie=[...new Set(partite.map(g=>g.famiglia))].sort()
  assert.equal(famiglie.length,12)
  const prove={}, gruppi={}
  for(const f of famiglie) gruppi[f]={}
  for (const k of coppie) {
    const [giocatore,rivale]=k.split('-')
    const serie=partite.filter(g=>[g.bianco,g.nero].includes(giocatore) && [g.bianco,g.nero].includes(rivale))
    assert.equal(serie.length,96)
    prove[k]=punteggio(serie,giocatore)
    for(const f of famiglie) {
      const a=serie.filter(g=>g.famiglia===f)
      assert.equal(a.length,8)
      const radici=Map.groupBy(a,g=>g.apertura)
      assert.equal(radici.size,4)
      for (const c of radici.values()) {
        assert(c.length===2 && c[0].bianco===c[1].nero && c[0].fen===c[1].fen)
      }
      gruppi[f][k]=punteggio(a,giocatore)
    }
  }
  const estrai=random(seme), medie=[], distribuzioni=coppie.map(()=>[])
  for(let i=0;i<10000;i++) {
    const punti=coppie.map(()=>0)
    for(let j=0;j<12;j++) {
      const g=gruppi[famiglie[Math.floor(estrai()*12)]]
      for(const [a,k] of coppie.entries()) punti[a]+=g[k].punti
    }
    for (const [a,x] of punti.entries()) distribuzioni[a].push(x*100/96)
    medie.push((punti[3]+punti[4])*100/192)
  }
  coppie.forEach((k,i)=>Object.assign(prove[k],intervallo(distribuzioni[i])))
  const media={percentuale:(prove['G1-R1'].punti+prove['G2-R2'].punti)*100/192,...intervallo(medie)}
  const controlli=sim.length===5 && sim.every(x=>x.anomalie===0 && x.massimoPartite===12 &&
    x.massimoRicerche===12 && x.nsDodici>0) && sim.reduce((s,x)=>s+x.partite,0)===768
  assert(controlli)
  const rapporto=costo.misure.G2.ns/costo.misure.C.ns
  const condizioni=Object.fromEntries(coppie.map(k=>[k,prove[k].punti>48]))
  const candidato=controlli && rapporto<=1.10 && coppie.slice(0,3).every(k=>condizioni[k])
  const autonomia=coppie.slice(3).every(k=>condizioni[k]) && media.nonDegenere && media.ic[0]>50
  return {prove,media,gruppi,seme,repliche:10000,controlli,condizioni,rapporto,costoAmmesso:rapporto<=1.10,
    candidato,autonomia,verdetto:candidato?'G2 candidato da confermare':'Fermare la linea e conservare C',
    sulCaso:autonomia?'Criterio di autonomia superato':'Vantaggio sul caso da dimostrare'}
}
