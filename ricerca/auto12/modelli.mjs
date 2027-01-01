import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { hash, sha } from '../pilota/archivio.mjs'
import { leggiModello, predici, scegli } from '../auto03/modello.mjs'
import { motore as originale, quota as T } from '../auto03/ricerca.mjs'

const nomi=['A','E','R','K0','K1','K2']
export function motore(id,out) {
  if(id==='C') return originale('C')
  assert(nomi.includes(id))
  const m=originale('A')
  m.args[3]=join(out,'modelli',id+'.txt')
  return m
}
export function carica(out) {
  return Object.fromEntries(nomi.map(k=>[k,leggiModello(motore(k,out).args[3])]))
}

// Una riga per ingresso e saldo. Il confronto include tutte le uscite
// intere, anche quando saldi differenti producono la stessa decisione.
export function parita(input,out,offline) {
  const crediti=[0,T-1,T,T+1,2*T-1,2*T,2*T+1,3*T-1,3*T,3*T+1,4*T,64*T]
  const modelli=carica(out), verifiche={}
  let richieste=''
  for(const {x} of input) for(const c of crediti) richieste+=c+' '+x.join(' ')+'\n'
  for(const k of nomi) {
    const {exe,args}=motore(k,out), m=modelli[k]
    let atteso=''
    for(const {x,azioni} of input) {
      const uscite=predici(m,x).join(' ')
      for(const c of crediti) {
        const a=scegli(m,x,c)
        const costante=k==='K2' && c<T ? 1 : Number(k[1])
        if(k==='E') assert.equal(a,azioni[Math.min(3,Math.floor(c/T))])
        if(k.startsWith('K')) assert.equal(a,costante)
        atteso+=uscite+' '+a+'\n'
      }
    }
    if(!offline) {
      const risposte=execFileSync(exe,['--forecast',args[3]],{windowsHide:true,
        input:richieste,encoding:'utf8',maxBuffer:32*1024*1024}).replaceAll('\r\n','\n')
      assert.equal(sha(risposte),sha(atteso),k)
      assert(risposte===atteso)
    }
    verifiche[k]={modello:hash(args[3]),prezzo:m.prezzo,righe:input.length*crediti.length,risposte:sha(atteso)}
  }
  return {crediti,ingressi:input.length,richieste:sha(richieste),verifiche}
}
