import assert from 'node:assert/strict'
import { join } from 'node:path'
import { existsSync } from 'node:fs'
import { hrtime } from 'node:process'
import { salva, recupera, hash, ora } from '../pilota/archivio.mjs'
import { controlloPersonale } from '../auto01/comune.mjs'
import { compare } from '../banco/risposta.mjs'
import { position } from '../banco/partite.mjs'
import { apri, interroga, motore, quota, valuta } from './ricerca.mjs'

const nomi=['C','I']
export function programma(campione) {
  const {righe,costo}=campione
  assert(costo.length===96 && new Set(costo).size===96)
  return costo.flatMap((id,i)=>{
    const r=righe[id-1]
    assert.equal(r.id,id)
    assert(!r.validazione)
    const credito=[0,quota-1,quota,2*quota][Math.floor(i/2)%4]
    return (i%2?['I','C']:nomi).map(tipo=>({id,tipo,credito:tipo==='C'?0:credito}))
  })
}

export function controllo(dati,campione,model,piano,completo) {
  const lista=programma(campione)
  const misure=[], ns={C:0,I:0}, nodi={C:0,I:0}
  let prima='', inferenze=0
  for (const sessione of dati.sessioni) {
    assert(sessione.utc>=prima && sessione.fine>=sessione.utc)
    prima=sessione.fine
    assert.deepEqual(sessione.binari,{C:piano.eseguibili.C,I:piano.eseguibili.politica})
    let fine=0
    for (const [i,v] of sessione.turni.entries()) {
      const {id,tipo,credito,raw,da,a}=v
      assert(a-da>=raw.ns && da>=fine)
      fine=a
      assert.deepEqual({id,tipo,credito},i<2?{id:0,tipo:nomi[i],credito:0}:lista[misure.length])
      assert.equal(raw.position,position(id?campione.righe[id-1].storia:[]))
      assert.equal(raw.go,'go nodes '+quota)
      const risposta=valuta(raw,tipo,credito,model)
      if (i===1) compare(valuta(sessione.turni[0].raw,'C',0,model).canoniche,risposta.canoniche,0)
      if (!id) continue
      ns[tipo]+=raw.ns
      nodi[tipo]+=risposta.nodes
      if (tipo==='I' && risposta.traccia.s) inferenze++
      if (misure.length%2) compare(misure.at(-1).canoniche,risposta.canoniche,id)
      misure.push(risposta)
    }
  }
  if (completo) {
    assert.equal(misure.length,192)
    assert.equal(nodi.C,nodi.I)
    assert(inferenze>0)
  }
  return {ricerche:misure.length,inferenze,ns,nodi,rapporto:ns.C?ns.I/ns.C:null,
    sessioni:dati.sessioni.length,parita:Math.floor(misure.length/2)}
}

export async function misura({campione,model,piano,impronta,fermo,mostra,offline,area,out}) {
  const path=join(out,'costo.gz'), err=join(area,'errore-costo.gz')
  const modello=hash(join(out,'modello.txt'))
  const dati=offline||existsSync(path)?recupera(path):{impronta,modello,sessioni:[]}
  assert.deepEqual([dati.impronta,dati.modello],[impronta,modello])
  const {ricerche}=controllo(dati,campione,model,piano,false)
  if (offline || ricerche===192) return controllo(dati,campione,model,piano,true)
  assert(!existsSync(err),'Esaminare la diagnosi della misura di costo')
  controlloPersonale()
  const uci={}, sessione={utc:ora(),binari:{},turni:[]}
  try {
    for (const k of nomi) {
      uci[k]=await apri(k)
      sessione.binari[k]=hash(motore(k).exe)
    }
    const zero=hrtime.bigint(), t=()=>Number(hrtime.bigint()-zero)
    const prove=[...nomi.map(tipo=>({id:0,tipo,credito:0})),...programma(campione).slice(ricerche)]
    dati.sessioni.push(sessione)
    let n=ricerche
    for (const {id,tipo,credito} of prove) {
      if (fermo()) return
      const storia=id?campione.righe[id-1].storia:[]
      const da=t(), raw=await interroga(uci[tipo],storia,tipo,credito)
      sessione.turni.push({id,tipo,credito,raw,da,a:t()})
      sessione.fine=ora()
      salva(path,dati)
      valuta(raw,tipo,credito,model)
      if (id && ++n%8===0) mostra({fase:'costo',concluse:n,totali:192})
    }
    return controllo(recupera(path),campione,model,piano,true)
  } catch(e) {
    salva(err,{dati,errore:e.message,scambio:e.exchange})
    throw e
  } finally { await Promise.all(Object.values(uci).map(s=>s.close())) }
}
