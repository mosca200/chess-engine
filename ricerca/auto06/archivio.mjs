import assert from 'node:assert/strict'
import { existsSync, renameSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { performance } from 'node:perf_hooks'
import { sha, hash, json, leggi, ora, recupera } from '../pilota/archivio.mjs'

const attendi=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms)
function riprova(operazione) {
  for(let tentativo=0;;tentativo++) {
    try {return operazione()} catch(e) {
      if(!['EPERM','EBUSY','EACCES'].includes(e.code) || tentativo>=7) throw e
      attendi(Math.min(250,10*2**tentativo))
    }
  }
}

// Dopo un blocco del rename non si interroga di nuovo il motore.
// La sorgente già sincronizzata rimane disponibile per la ripresa.
export function scrivi(path,bytes,rinomina=renameSync) {
  mkdirSync(dirname(path),{recursive:true})
  const tmp=path+'.tmp'
  riprova(()=>writeFileSync(tmp,bytes,{flush:true}))
  riprova(()=>rinomina(tmp,path))
}
export function sigilla(path,bytes,offline) {
  if(!offline && !existsSync(path)) scrivi(path,bytes)
  assert.equal(hash(path),sha(bytes),'Archivio diverso '+path)
}
export function pacchetto(x) {
  const b=JSON.stringify(x)
  return gzipSync(sha(b)+'\n'+b,{level:4})
}
export function ripristina(path,verifica) {
  const tmp=path+'.tmp'
  const prima=existsSync(path)?recupera(path):null
  if(prima) verifica(prima)
  if(!existsSync(tmp)) return prima
  const dopo=recupera(tmp)
  verifica(dopo)
  if(prima) assert.deepEqual(dopo.risposte.slice(0,prima.risposte.length),prima.risposte)
  riprova(()=>renameSync(tmp,path))
  return dopo
}

export function orologio({area,out,impronta,comando},adesso=()=>performance.now(),log=console.log) {
  const file=join(area,'tempo.json'), archivio=join(out,'tempi.json'), segnale=join(area,'ARRESTA')
  const stati=[file+'.tmp',file,archivio].filter(existsSync).map(leggi)
  for(const s of stati) assert.equal(s.impronta,impronta)
  const dati=stati.sort((a,b)=>b.ms-a.ms)[0]??{impronta,ms:0,limiteMs:2400000,avvii:[],fasi:[]}
  assert(!existsSync(segnale),'Sospensione ancora richiesta')
  assert.notEqual(dati.stato,'conclusa')
  if(dati.stato==='limite' || dati.ms>=dati.limiteMs) {
    assert.equal(comando,'riprendi','Limite raggiunto. Serve una nuova autorizzazione.')
    dati.limiteMs+=2400000
  }
  let pausa=false, limite=false, corrente, inizio=adesso(), base=dati.ms, sospeso=false
  const ms=()=>base+(sospeso?0:Math.round(adesso()-inizio))
  dati.avvii.push({utc:ora(),prima:base})
  dati.stato='in corso'
  const fermo=(riserva=15000)=>{
    if(ms()>=dati.limiteMs-riserva) limite=true
    return pausa ||= limite || existsSync(segnale)
  }
  const salva=()=>{
    dati.ms=ms()
    dati.utc=ora()
    if(corrente) corrente.ms=dati.ms-corrente.inizioMs
    scrivi(file,json(dati))
  }
  function fase(nome) {
    const t=corrente?ms():base
    if(corrente) corrente.ms=t-corrente.inizioMs
    corrente={nome,inizioMs:t,ms:0,utc:ora()}
    dati.fasi.push(corrente)
    dati.progresso=null
    salva()
    log(dati.utc,nome,dati.ms,'ms')
  }
  function progresso(p) {
    dati.progresso=p
    salva()
    log(dati.utc,corrente.nome,JSON.stringify(p),dati.ms,'ms')
  }
  // Il mandato esclude il tempo di sviluppo delle sole fasi raggiunte.
  function sviluppo(attivo) {
    assert.notEqual(attivo,sospeso)
    if(attivo) base=ms()
    else inizio=adesso()
    sospeso=attivo
    dati.stato=attivo?'sviluppo':'in corso'
    salva()
  }
  function chiudi(stato) {
    dati.stato=limite?'limite':stato
    salva()
    scrivi(archivio,json(dati))
    log(dati.utc,dati.stato,dati.ms,'ms')
  }
  return {fermo,fase,salva,progresso,sviluppo,chiudi,pausa:()=>{pausa=true}}
}
