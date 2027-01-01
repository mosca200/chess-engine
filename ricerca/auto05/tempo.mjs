import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { atomico, leggi, json, ora } from '../pilota/archivio.mjs'

const isolamento=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms)
function scrivi(path,record) {
  for(let i=0;;i++) {
    try {atomico(path,json(record));return}
    catch(e) {
      if(!['EPERM','EBUSY'].includes(e.code) || i===5) throw e
      isolamento(20)
    }
  }
}

export function orologio({area,out,impronta,offline,comando,preparazioneMs=0},adesso=()=>performance.now(),log=console.log) {
  const pausa=join(area,'ARRESTA'), stato=join(area,'progresso.json'), archivio=join(out,'tempi.json')
  let stop=false, limite=false, faseCorrente, scorso=0
  if(offline) return {fase:n=>log(ora(),n),fermo:()=>false,progresso:()=>{}}
  const dati=existsSync(stato)?leggi(stato):existsSync(archivio)?leggi(archivio):
    {impronta,ms:preparazioneMs,preparazioneMs,limiteMs:7200000,fasi:[],avvii:[]}
  assert.equal(dati.impronta,impronta)
  assert.equal(dati.preparazioneMs,preparazioneMs)
  assert.notEqual(dati.stato,'conclusa')
  if(dati.stato==='limite' || dati.ms>=dati.limiteMs) {
    assert.equal(comando,'riprendi','Limite raggiunto. Richiesta una nuova autorizzazione.')
    dati.limiteMs+=7200000
  }
  assert(!existsSync(pausa),'Sospensione ancora richiesta')
  const prima=dati.ms,avvio=adesso()
  dati.avvii.push({utc:ora(),prima})
  dati.stato='in corso'
  const ms=()=>prima+Math.round(adesso()-avvio)
  const fermo=(riserva=20000)=>{
    if(ms()>=dati.limiteMs-riserva) limite=true
    return stop ||= limite || existsSync(pausa)
  }
  const salva=()=>{
    dati.ms=ms()
    dati.utc=ora()
    if(faseCorrente) faseCorrente.ms=dati.ms-faseCorrente.inizioMs
    scrivi(stato,dati)
  }
  function fase(nome) {
    const inizioMs=faseCorrente?ms():prima
    if(faseCorrente) faseCorrente.ms=inizioMs-faseCorrente.inizioMs
    faseCorrente={nome,inizioMs,ms:0,utc:ora()}
    dati.fasi.push(faseCorrente)
    dati.avanzamento={fase:nome}
    salva()
    scorso=dati.ms
    log(dati.utc,nome,dati.ms,'ms')
  }
  function progresso(p) {
    dati.avanzamento=p
    salva()
    if(dati.ms-scorso>=30000 || p.concluse===p.totali) {
      scorso=dati.ms
      log(dati.utc,faseCorrente.nome,JSON.stringify(p),dati.ms,'ms')
    }
  }
  function chiudi(successo,errore=false) {
    dati.stato=errore?'errore':successo?'conclusa':limite?'limite':'pausa'
    salva()
    scrivi(archivio,dati)
    log(dati.utc,dati.stato,dati.ms,'ms')
  }
  return {fase,fermo,progresso,chiudi,pausa:()=>{stop=true},salva}
}
