import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { cerca, sha } from '../auto01/comune.mjs'
import { salva, recupera } from '../pilota/archivio.mjs'
import { apri, osserva } from './ricerca.mjs'

const pausa = Symbol('pausa')
const lotto = 128

export async function serie({righe,nome,model,fisso,fermo,mostra,area,out,impronta,offline,costi}) {
  const archivio = i=>join(out,nome,'uci',String(i+1).padStart(4,'0')+'.gz')
  const chiave = sha(JSON.stringify([impronta,nome,righe,model??null,fisso??null]))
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
    if (!offline && existsSync(path(i))) leggi(i,recupera(path(i)))
    const x=record[i]??={id:r.id,chiave,risposte:{}}
    const usate=[]
    let modificate=false
    async function richiedi(k,storia,nodi) {
      assert(!usate.includes(k))
      usate.push(k)
      if (costi?.get(r.id)?.[k]) {
        assert(!Object.hasOwn(x.risposte,k))
        return costi.get(r.id)[k]
      }
      if (!x.risposte[k]) {
        assert(!offline,'Dialogo mancante '+k)
        if (fermo() || errore) throw pausa
        const tipo=k.startsWith('figlio-')?'C':k
        const uci=sessioni[tipo]??=await apri(tipo)
        x.risposte[k]=await cerca(uci,storia,nodi)
        modificate=true
      }
      return x.risposte[k]
    }
    try {
      risultati[i]=await osserva(r,x,model,fisso,richiedi)
      assert(Object.keys(x.risposte).every(k=>usate.includes(k)))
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

export function sintesi(righe,index) {
  const n=righe.length
  const proposte=righe.map(r=>r.risultati[index]).filter(Boolean)
  const conta=f=>proposte.filter(f).length
  const migliori=conta(x=>x.y===1), peggiori=conta(x=>x.y===-1)
  const classi=Object.fromEntries(['invariata','dimostrata','stima','neutra','incerta'].map(c=>
    [c,conta(x=>x.classe===c)+(c==='invariata'?n-proposte.length:0)]))
  return {n,migliori,peggiori,zeri:n-migliori-peggiori,saldo:migliori-peggiori,
    saldo100:100*(migliori-peggiori)/n, classi,
    senzaPunto:righe.filter(r=>!r.d).length,
    astensioni:n-conta(x=>x.a), incomplete:conta(x=>x.verifica==='incompleta'),
    concluse:conta(x=>['superiore','respinta'].includes(x.verifica)),
    superiori:conta(x=>x.verifica==='superiore'), adottateSuLivelloParziale:conta(x=>x.coppia),
    terze:conta(x=>x.terza), livelloPerso:conta(x=>x.livelloPerso),
    dannoConLivelloPerso:conta(x=>x.livelloPerso&&x.y===-1),
    cambiDiGiudizio:conta(x=>x.cambio), inversioni:conta(x=>x.inversione)}
}

export function margine(righe) {
  const train=righe.filter(r=>!r.validazione), n=train.length
  assert(n && new Set(train.map(r=>r.famiglia)).size===8)
  const oracolo=train.filter(r=>r.azioni.some(a=>a.y===1)).length
  const fisse=[0,1,2,3].map(a=>({a,...sintesi(train,a-1)}))
  const migliore=fisse.reduce((a,b)=>a.saldo>=b.saldo?a:b)
  const differenza=oracolo-migliore.saldo
  return {n,oracolo,oracolo100:100*oracolo/n,fisse,migliore:migliore.a,differenza,
    margine100:100*differenza/n,addestrare:100*differenza>=n}
}
