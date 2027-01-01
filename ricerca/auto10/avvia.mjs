import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { blocca } from '../pilota/archivio.mjs'
import { bytes, json, leggi, hash, controlloPersonale } from '../auto01/comune.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { out, ramo, git, verifica, registra, manifesto } from './piano.mjs'
import { orologio } from '../auto07/tempo.mjs'
import { genera } from './aperture.mjs'
import { parita } from './modelli.mjs'
import { costi } from '../auto08/esito.mjs'
import { prepara } from './strategie.mjs'
import { programma, flussiB, coordinate, coerenza } from './calendario.mjs'
import { torneo } from './partite.mjs'
import { riepilogo } from './esito.mjs'

const comando=process.argv[2]??'avvia', offline=comando==='verifica'
assert(['avvia','verifica','riprendi'].includes(comando))
const area=join(tmpdir(),'Andrea-AUTO-10-v1','sessione')
const file=n=>join(out,n)
const impronta=hash(file('piano.json'))
function conserva(nome,x) {
  sigilla(file(nome),nome.endsWith('.gz')?bytes(x):json(x),offline)
  return nome
}
function congela(titolo,files) {
  if(!offline) registra(titolo,files)
}

async function esegui(tempo) {
  const {fase,fermo,progresso}=tempo
  fase('Provenienza, controllo B e parità C++20')
  if(!offline) {
    ramo()
    assert.equal(git('diff','--name-only','HEAD','--','ricerca/runs/AUTO-10/piano.json'),'')
    assert(git('ls-tree','HEAD','--','ricerca/runs/AUTO-10/piano.json'))
    controlloPersonale()
  }
  assert.equal(verifica(offline),impronta)
  const {input,strategie,tabella,modelli}=prepara()
  const elenco=[conserva('strategie.json',{strategie,tabella}),conserva('input.json.gz',input)]
  for(const [k,testo] of Object.entries(modelli)) {
    const nome='modelli/'+k+'.txt'
    sigilla(file(nome),Buffer.from(testo),offline)
    elenco.push(nome)
  }
  elenco.push(conserva('parita.json',parita(input,out,offline)))
  console.log('Input verificati',input.length,tabella)
  if(fermo()) return
  fase('Esclusioni e calendario')
  const piano=genera()
  elenco.push(conserva('aperture.json.gz',piano),conserva('controlli.json',piano.controlli))
  if(piano.impossibilita.length) {
    congela('documenta insufficienza delle aperture prima di giocare',elenco)
    return {impronta,arresto:'calendario',partite:0,impossibilita:piano.impossibilita}
  }
  assert.equal(piano.riserve.length,144)
  const calendario=programma(piano.radici)
  elenco.push(conserva('calendario.json',calendario),conserva('coordinate.json',coordinate(input,strategie)))
  congela('congela input, modelli, flussi, esclusioni, riserve e calendario dei cinque confronti',elenco)
  console.log('Radici e riserve',piano.radici.length,piano.riserve.length)
  if(fermo()) return
  fase('Torneo')
  if(!offline) controlloPersonale()
  const giochi=await torneo({out,area,offline,fermo,
    progresso:p=>{if(p.concluse%24===0 || !p.attive) progresso(p)},
    calendario,strategie,impronta,input})
  if(!giochi || fermo()) return
  fase('Verifica flussi e costi')
  assert.equal(giochi.length,1440)
  const sim=leggi(file('simultaneita.json'))
  const flussi=flussiB(giochi,input)
  const spesa=costi(giochi,sim)
  assert.equal(flussi.scelte,spesa.perStrategia.B1.turni+spesa.perStrategia.B2.turni)
  const paragonate=coerenza(giochi)
  assert.equal(paragonate.verifiche+paragonate.gruppi,sim.turni)
  assert((paragonate.confronti['A-B1']??0)>0 && (paragonate.confronti['A-B2']??0)>0)
  conserva('coerenza.json',paragonate)
  conserva('flussi.json',flussi)
  conserva('costi.json',spesa)
  if(fermo()) return
  fase('Confronti e decisione')
  const {esito,...misure}=riepilogo(giochi,sim)
  assert.equal(esito.completa,true)
  assert.equal(esito.partite,giochi.length)
  for(const [k,v] of Object.entries(misure)) conserva(k+'.json',v)
  assert.equal(verifica(offline),impronta)
  return {impronta,arresto:'piano completato',...esito}
}

async function avvia() {
  if(existsSync(file('SHA256SUMS'))) manifesto()
  if(offline) {
    const t=leggi(file('tempi.json'))
    assert.equal(t.impronta,impronta)
    assert.equal(t.stato,'conclusa')
    assert.equal(t.avvii[0].prima,0)
    assert(t.limiteMs>=7200000 && t.limiteMs%7200000===0)
    assert.equal(t.fasi.reduce((s,f)=>s+f.ms,0),t.ms)
    assert(t.ms<=t.limiteMs)
    const esito=await esegui({fase:console.log,progresso:()=>{},fermo:()=>false})
    assert(esito)
    conserva('esito.json',esito)
    console.log('Ricalcolo offline conforme',esito.arresto,esito.verdetto??'')
    return
  }
  if(existsSync(file('esito.json'))) return console.log(leggi(file('esito.json')))
  const tempo=orologio({area,out,impronta,comando})
  process.on('SIGINT',tempo.pausa)
  process.on('SIGTERM',tempo.pausa)
  const battito=setInterval(tempo.salva,5000)
  try {
    const esito=await esegui(tempo)
    if(esito && !tempo.fermo(1000)) {
      conserva('esito.json',esito)
      tempo.chiudi('conclusa')
      console.log(esito.arresto,esito.verdetto??'')
    } else {
      tempo.chiudi('pausa')
      console.log('Parziale salvato. Ripresa con node ricerca/auto10/avvia.mjs. Al limite occorre nuova autorizzazione e suffisso riprendi.')
    }
  } catch(e) {
    tempo.chiudi('errore')
    throw e
  } finally {clearInterval(battito)}
}

const rilascia=offline?null:await blocca(area)
try { await avvia() } finally { if(rilascia) await rilascia() }
