import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { json, leggi, ora } from '../pilota/archivio.mjs'
import { scrivi } from '../auto06/archivio.mjs'

export function orologio({area,out,impronta,comando},adesso=()=>performance.now(),log=console.log) {
  const file=join(area,'tempo.json'), archivio=join(out,'tempi.json'), segnale=join(area,'ARRESTA')
  const stati=[file+'.tmp',file,archivio].filter(existsSync).map(leggi)
  for(const s of stati) assert.equal(s.impronta,impronta)
  const dati=stati.sort((a,b)=>b.ms-a.ms)[0]??{impronta,ms:0,limiteMs:7200000,avvii:[],fasi:[]}
  assert(!existsSync(segnale),'Sospensione ancora richiesta')
  assert.notEqual(dati.stato,'conclusa')
  if(dati.stato==='limite' || dati.ms>=dati.limiteMs) {
    assert.equal(comando,'riprendi','Limite raggiunto. Serve una nuova autorizzazione.')
    dati.limiteMs+=7200000
  }
  let pausa=false, limite=false, corrente, inizio=adesso(), base=dati.ms
  const ms=()=>base+Math.round(adesso()-inizio)
  dati.avvii.push({utc:ora(),prima:base})
  dati.stato='in corso'
  const fermo=(riserva=30000)=>{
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
  function chiudi(stato) {
    dati.stato=limite?'limite':stato
    salva()
    scrivi(archivio,json(dati))
    log(dati.utc,dati.stato,dati.ms,'ms')
  }
  return {fermo,fase,salva,progresso,chiudi,pausa:()=>{pausa=true}}
}
