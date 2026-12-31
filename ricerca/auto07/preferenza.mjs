import assert from 'node:assert/strict'
import { join } from 'node:path'
import { p, bytes, json } from '../auto01/comune.mjs'
import { valuta } from '../auto04/diagnosi.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { perMetodo, perConfronto } from './mosse.mjs'

const divario=cp=>p(cp[0])-p(cp[1])
export function misura({id,famiglia,fen,figli},predittori) {
  assert.equal(figli.length,2)
  const lato=fen.split(' ')[1]
  assert(['w','b'].includes(lato))
  const segno=lato==='w'?1:-1
  const profondo=figli.map(x=>x.cp)
  const scarto=profondo[0]-profondo[1], bersaglio=divario(profondo)
  const valutazioni=perMetodo(k=>{
    const cp=figli.map(x=>segno*predittori[k](x.fen))
    const previsto=divario(cp), errore=(previsto-bersaglio)**2
    // L'ordine usa i cp interi anche quando la logistica è satura.
    const delta=cp[0]-cp[1]
    const ordine=Math.abs(scarto)<40?null:!delta?'pari':scarto*delta>0?'corretta':'errata'
    return {cp,previsto,errore,ordine}
  })
  return {id,famiglia,lato,profondo,scarto,bersaglio,valutazioni}
}

export function sintesi(righe) {
  const n=righe.length
  assert(n)
  const ordinate=righe.filter(r=>Math.abs(r.scarto)>=40)
  const metodi=perMetodo(k=>{
    const eqm=righe.reduce((s,r)=>s+r.valutazioni[k].errore,0)/n
    const conta=x=>ordinate.filter(r=>r.valutazioni[k].ordine===x).length
    const corrette=conta('corretta'), errate=conta('errata'), pari=conta('pari')
    assert.equal(corrette+errate+pari,ordinate.length)
    return {eqm,perditaP:eqm/4,corrette,errate,pari}
  })
  const confronti=perConfronto((a,b)=>{
    const stati=['corretta','pari','errata']
    const matrice=Object.fromEntries(stati.map(x=>[x,Object.fromEntries(stati.map(y=>[y,0]))]))
    for(const r of ordinate) matrice[r.valutazioni[b].ordine][r.valutazioni[a].ordine]++
    const correzioni=matrice.errata.corretta, regressioni=matrice.corretta.errata
    const daPari=matrice.pari.corretta+matrice.pari.errata
    const aPari=matrice.corretta.pari+matrice.errata.pari
    return {riduzione:metodi[b].eqm-metodi[a].eqm,correzioni,regressioni,
      saldo:correzioni-regressioni,daPari,aPari,ancoraPari:matrice.pari.pari,matrice}
  })
  return {n,ordinate:ordinate.length,metodi,confronti}
}

export function preferenza(ctx,coppie) {
  const predittori=perMetodo(k=>valuta(k==='C'?null:join(ctx.out,k,'rete.bin')))
  const righe=coppie.map(r=>misura(r,predittori))
  const gruppi=f=>Object.fromEntries([...Map.groupBy(righe,f)].map(([k,v])=>[k,sintesi(v)]))
  const esito={seme:ctx.seme,...sintesi(righe),famiglie:gruppi(r=>r.famiglia),
    blocchi:gruppi(r=>r.id.split('/')[0]),tratto:gruppi(r=>r.lato)}
  sigilla(join(ctx.out,'preferenze.json.gz'),bytes(righe),ctx.offline)
  sigilla(join(ctx.out,'preferenze.json'),json(esito),ctx.offline)
  return esito
}
