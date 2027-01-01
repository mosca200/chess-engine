import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { cerca, sha } from '../auto01/comune.mjs'
import { salva, recupera } from '../pilota/archivio.mjs'
import { apri } from './ricerca.mjs'
import { osserva } from './campione.mjs'

const pausa = Symbol('pausa')
const lotto = 128

export async function serie({righe,preferite,originali,fermo,mostra,area,out,impronta,offline}) {
  const nome="sviluppo"
  const archivio = i=>join(out,nome,'uci',String(i+1).padStart(4,'0')+'.gz')
  const chiave = sha(JSON.stringify([impronta,nome,righe,[...preferite]]))
  const risultati = [], record = [], path = i=>join(area,nome,i+'.gz')
  function leggi(i, x) {
    assert.equal(x.id,righe[i].id)
    assert.equal(x.chiave,chiave)
    record[i]=x
  }
  for (let i=0;i<righe.length;i+=lotto) {
    if (offline || existsSync(archivio(i))) {
      const lista=recupera(archivio(i))
      assert.equal(lista.length,Math.min(lotto,righe.length-i))
      lista.forEach((x,j)=>leggi(i+j,x))
    }
  }
  const sospeso=join(out,nome,'pausa.gz')
  if (existsSync(sospeso)) for (const x of recupera(sospeso)) {
    if (!record[x.id-1]) leggi(x.id-1,x)
  }
  let indice=0, n=0, errore
  async function esegui(i,sessioni) {
    const r=righe[i]
    if (!offline && !record[i]?.completo && existsSync(path(i))) leggi(i,recupera(path(i)))
    const x=record[i]??={id:r.id,chiave,risposte:{}}
    const usate=[]
    let modificate=false
    async function richiedi(k,storia,nodi) {
      assert(!usate.includes(k))
      usate.push(k)
      if (!x.risposte[k]) {
        assert(!offline,'Dialogo mancante '+k)
        if (fermo() || errore) throw pausa
        const tipo='C'
        const uci=sessioni[tipo]??=await apri(tipo)
        x.risposte[k]=await cerca(uci,storia,nodi)
        modificate=true
      }
      return x.risposte[k]
    }
    try {
      risultati[i]=await osserva(r,preferite.has(r.id),originali[i],richiedi)
      assert(Object.keys(x.risposte).every(k=>usate.includes(k)))
      x.completo=true
    } finally {
      if (modificate) salva(path(i),x)
    }
  }
  async function worker() {
    const sessioni={}
    try {
      while (!errore && indice<righe.length && !fermo()) {
        const i=indice++
        await esegui(i,sessioni)
        n++
        if (!(n%48) || n===righe.length) mostra({fase:nome,concluse:n,totali:righe.length})
      }
    } catch (e) { if(e!==pausa) errore??=e }
    finally {
      for (const uci of Object.values(sessioni)) await uci.close().catch(e=>{errore??=e})
    }
  }
  await Promise.all(Array.from({length:offline?1:12},worker))
  if (errore || n!==righe.length) {
    if (!offline) salva(sospeso,record.filter(Boolean))
    if (errore) throw errore
    return null
  }
  if (!offline) for (let i=0;i<righe.length;i+=lotto) {
    const lista=record.slice(i,i+lotto)
    if (!existsSync(archivio(i))) salva(archivio(i),lista)
    assert.deepEqual(recupera(archivio(i)),lista)
  }
  return risultati
}
