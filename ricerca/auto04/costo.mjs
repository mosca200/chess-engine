import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { hrtime } from 'node:process'
import { open } from '../banco/sessione.mjs'
import { salva, recupera } from '../pilota/archivio.mjs'
import { ricostruisci } from '../auto01/scelte.mjs'
import { controlla, cerca, hash, ora, go, permuta } from '../auto01/comune.mjs'
import { id } from './diagnosi.mjs'

const nomi=['C','G1','G2','R1','R2']
export function programma({pool,storie}) {
  const partite=permuta([...Map.groupBy(pool,r=>r.partita).values()],14071)
  const turni=[]
  for(let j=0;turni.length<60;j++) {
    assert(j<32)
    for(const g of partite) if(g[j] && turni.length<60) turni.push(g[j])
  }
  return turni.map((r,i)=>{
    const a=[0,1,4,2,3].map(x=>nomi[(x+i)%5])
    return {id:id(r),fen:r.fen,storia:storie.get(id(r)),ordine:i%10<5?a:a.reverse()}
  })
}
const coda=programma=>programma.flatMap(r=>r.ordine.map(tipo=>({id:r.id,tipo,storia:r.storia})))
const riscalda=nomi.map(tipo=>({id:null,tipo,storia:[]}))

function controlli(dati,calendario,completo) {
  const lista=coda(calendario)
  assert.equal(lista.length,300)
  let n=0
  const misure=Object.fromEntries(nomi.map(k=>[k,{ns:0,nodi:0,turni:0,differenti:0}]))
  for(const s of dati.sessioni) {
    let fine=0
    for(const [i,t] of s.turni.entries()) {
      const r=i<5?riscalda[i]:lista[n++]
      assert.deepEqual([t.id,t.tipo],[r.id,r.tipo])
      assert(t.da>=fine && t.a-t.da>=t.raw.ns)
      fine=t.a
      const x=controlla(t.raw,ricostruisci(r.storia),go)
      if(!r.id) continue
      assert.equal(x.nodes,go)
      const m=misure[r.tipo]
      m.turni++
      m.nodi+=x.nodes
      m.ns+=t.raw.ns
      r.traccia=JSON.stringify(x.levels.map(l=>[l.move,l.lower,l.nodes]))
    }
  }
  if(completo) {
    assert.equal(n,300)
    for(const k of nomi) {
      const m=misure[k]
      assert.equal(m.turni,60)
      m.rapporto=m.ns/misure.C.ns
      m.differenti=calendario.filter(r=>{
        const partita=lista.filter(x=>x.id===r.id)
        return partita.find(x=>x.tipo===k).traccia!==partita.find(x=>x.tipo==='C').traccia
      }).length
      if(k!=='C') assert(m.differenti>0)
    }
  }
  return {n,sessioni:dati.sessioni.length,misure}
}

export async function misura({out,offline,fermo,progresso,impronta},calendario,modelli) {
  const path=join(out,'costo.gz')
  const firme=Object.fromEntries(nomi.map(k=>[k,hash(modelli[k].args.at(-1))]))
  const dati=offline || existsSync(path)?recupera(path):{impronta,firme,sessioni:[]}
  assert.deepEqual([dati.impronta,dati.firme],[impronta,firme])
  const {n}=controlli(dati,calendario,false)
  if(offline || n===300) return controlli(dati,calendario,true)
  const uci={}, sessione={utc:ora(),turni:[]}
  dati.sessioni.push(sessione)
  try {
    for(const tipo of nomi) {
      const {exe,args}=modelli[tipo]
      uci[tipo]=await open(exe,{args,timeoutMs:120000})
    }
    const base=hrtime.bigint(), t=()=>Number(hrtime.bigint()-base)
    let cnt=n
    for(const {id,tipo,storia} of [...riscalda,...coda(calendario).slice(n)]) {
      if(fermo()) return
      const da=t(), raw=await cerca(uci[tipo],storia,go)
      sessione.turni.push({id,tipo,raw,da,a:t()})
      salva(path,dati)
      if(id && ++cnt%10===0) progresso({fase:'costo',concluse:cnt,totali:300})
    }
    return controlli(recupera(path),calendario,true)
  } finally {await Promise.all(Object.values(uci).map(x=>x.close()))}
}
