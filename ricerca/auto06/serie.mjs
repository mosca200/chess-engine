import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { bytes, sha, json } from '../auto01/comune.mjs'
import { recupera } from '../pilota/archivio.mjs'
import { parse } from '../banco/risposta.mjs'
import { scrivi, sigilla, pacchetto, ripristina } from './archivio.mjs'
import { interroga, osserva } from './ricerca.mjs'

const pausa=Symbol('pausa'), lotto=128
const chiave=x=>sha(JSON.stringify(x))
function richiesta({lines,ns,fonte,...q}) {return q}

export function costo(record) {
  const misure={}
  for(const x of record) for(const raw of x.risposte) {
    const v=parse(raw,raw.modo)
    const k=raw.go==='go nodes 2097152'?'figlio':raw.tipo+'-'+raw.modo
    const a=misure[k]??={n:0,riusi:0,nodi:0,livelli:0,ns:0,msMotore:0,protezioni:0}
    if(raw.fonte) {a.riusi++; continue}
    a.n++
    a.nodi+=v.nodes
    a.livelli+=v.levels.length
    a.ns+=raw.ns
    a.msMotore+=v.time
    if(v.nodes<Number(raw.go.split(' ').at(-1))) a.protezioni++
  }
  return misure
}

// I blocchi sono seriali. Uno stesso quesito in blocchi della diagnosi
// diversi può avere come fonte solo una risposta già chiusa e verificata.
export async function serie(ctx,blocco,memoria=new Map(),banco={osserva,interroga,costo}) {
  const {area,out,offline,impronta,tempo}=ctx
  const {nome,storie}=blocco
  const firma=chiave([impronta,blocco])
  const dir=join(out,nome), nomeLotto=i=>join(dir,'uci',String(i+1).padStart(4,'0')+'.gz')
  const sospeso=join(dir,'pausa.gz'), file=i=>join(area,nome,i+'.gz')
  const indici=new Map(storie.map((r,i)=>[r.id,i]))
  assert.equal(indici.size,storie.length)
  assert.equal(new Set(storie.map(r=>r.storia.join(' '))).size,storie.length)
  const record=[], righe=[]
  function verifica(i,x) {
    assert.equal(x.id,storie[i].id)
    assert.equal(x.firma,firma)
    assert(Array.isArray(x.risposte))
  }
  function integra(i,x) {
    verifica(i,x)
    const prima=record[i]
    if(prima) {
      const n=Math.min(prima.risposte.length,x.risposte.length)
      assert.deepEqual(prima.risposte.slice(0,n),x.risposte.slice(0,n))
      if(prima.risposte.length>=x.risposte.length) return
    }
    record[i]=x
  }
  for(let i=0;i<storie.length;i+=lotto) {
    if(!offline && !existsSync(nomeLotto(i))) continue
    const lista=recupera(nomeLotto(i))
    assert.equal(lista.length,Math.min(lotto,storie.length-i))
    lista.forEach((x,j)=>integra(i+j,x))
  }
  if(!offline && existsSync(sospeso)) for(const x of recupera(sospeso)) integra(indici.get(x.id),x)
  let indice=0,concluse=0,errore
  async function esegui(i,sessioni) {
    const r=storie[i]
    if(!offline && !record[i]?.completo) {
      const x=ripristina(file(i),x=>verifica(i,x))
      if(x) integra(i,x)
    }
    const x=record[i]??={id:r.id,firma,risposte:[]}
    let cursore=0
    async function richiedi(q) {
      const prec=memoria.get(chiave(q))
      if(cursore===x.risposte.length) {
        assert(!offline && !x.completo,'Scambio assente '+r.id)
        if(tempo.fermo() || errore) throw pausa
        const risposta=prec??await banco.interroga(sessioni,q)
        x.risposte.push(risposta)
        scrivi(file(i),pacchetto(x))
      }
      const raw=x.risposte[cursore++]
      assert.deepEqual(richiesta(raw),q)
      if(prec) assert.deepEqual(raw,prec)
      else assert(!raw.fonte)
      return raw
    }
    righe[i]=await banco.osserva(r,blocco,richiedi)
    assert.equal(cursore,x.risposte.length)
    x.completo=true
  }
  async function worker() {
    const sessioni={}
    try {
      while(!errore && indice<storie.length && !tempo.fermo()) {
        await esegui(indice++,sessioni)
        concluse++
        if(concluse%128===0 || concluse===storie.length)
          tempo.progresso({concluse,totali:storie.length})
      }
    } catch(e) {if(e!==pausa) errore??=e}
    finally {
      for(const {uci} of Object.values(sessioni)) await uci.close().catch(e=>{errore??=e})
    }
  }
  await Promise.all(Array.from({length:offline?1:12},worker))
  if(errore || concluse!==storie.length) {
    if(!offline) scrivi(sospeso,pacchetto(record.filter(Boolean)))
    if(errore) throw errore
    return null
  }
  for(let i=0;i<record.length;i+=lotto)
    sigilla(nomeLotto(i),pacchetto(record.slice(i,i+lotto)),offline)
  const misure=banco.costo(record)
  sigilla(join(dir,'costi.json'),json(misure),offline)
  sigilla(join(dir,'giudizi.json.gz'),bytes(righe),offline)
  if(blocco.variante) for(const x of record) for(const raw of x.risposte) {
    if(!raw.fonte) memoria.set(chiave(richiesta(raw)),{...raw,fonte:x.id})
  }
  return righe
}
