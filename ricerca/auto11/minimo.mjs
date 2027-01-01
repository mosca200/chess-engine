// Prova reale dell'intera catena su ingressi artificiali, con tre matti
// in una. Nessun input di studio e nessun record del torneo ufficiale.
import assert from 'node:assert/strict'
import { existsSync, mkdtempDisposableSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { startBoard } from '../banco/partite.mjs'
import { json, leggi, root, controlloPersonale, hash, sha } from '../auto01/comune.mjs'
import { scrivi } from '../auto06/archivio.mjs'
import { configurazione } from './protocollo.mjs'
import { sintetici } from './politiche.mjs'
import { ciclo, pubblica } from './ciclo.mjs'

const config={versione:1,seme:11991,semeAperture:113,iniziale:'runs/AUTO-03/modello.txt'}
const eseguibili=leggi(join(root,'runs/AUTO-10/piano.json')).eseguibili
const piano={...configurazione(config),eseguibili,collaudo:true,partitePerModello:4,radici:1,riserve:0}
const aperture={generazioni:[['f2f3','e7e5','g2g4'],['f2f4','e7e5','g2g4'],['g2g4','e7e6','f2f3']]
  .map((mosse,i)=>({generazione:i+1,radici:[{famiglia:'sintetica',mosse,fen:startBoard(mosse).fen()}],riserve:[]}))}
const input=sintetici()
async function esegui(dir,pausa) {
  const out=join(dir,'archivio'),area=join(dir,'sessione')
  scrivi(join(out,'piano.json'),json(piano))
  const opzioni={out,area,piano,aperture,input}
  if(pausa) {
    let stop=false
    const parziale=await ciclo({...opzioni,tempo:{fermo:()=>stop,progresso:p=>{if(p.concluse>=1) stop=true}}})
    assert.equal(parziale,undefined)
    assert(!existsSync(join(out,'finalisti.json')))
    assert(existsSync(join(out,'G1/pausa/stato.json.gz')))
    // Trasferiamo la copia della pausa in una nuova area, senza il vecchio stato.
    opzioni.area=join(dir,'ripresa')
  }
  const completo=await ciclo({...opzioni,inverti:pausa})
  pubblica(out,completo)
  const offline=await ciclo({...opzioni,offline:true})
  pubblica(out,offline,true)
  assert.deepEqual(completo,offline)
  const nomi=readdirSync(join(out,'modelli')).sort()
  assert.equal(nomi.length,21)
  const selezioni=[]
  for(const g of ['G1','G2','G3']) {
    const sim=leggi(join(out,g,'simultaneita.json'))
    assert.equal(sim.sessioni,pausa && g==='G1'?2:1)
    assert.equal(sim.anomalie,0)
    assert.equal(sim.turni,sim.partite)
    selezioni.push(leggi(join(out,g,'selezione.json')))
  }
  return {partite:completo.doc.partite,turni:completo.esito.totali.turni,
    selezioni:sha(json(selezioni)),finalisti:sha(json(completo.doc)),
    modelli:nomi.map(n=>[n,hash(join(out,'modelli',n))])}
}

if(import.meta.main) {
  controlloPersonale()
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto11-minimo-'))
  try {
    const a=await esegui(join(tmp.path,'continuo'),false)
    const b=await esegui(join(tmp.path,'interrotto'),true)
    assert.deepEqual(b,a)
    console.log(JSON.stringify({config,ingressi:input.length,esecuzioni:2,pausaTrasferita:true,
      ordineInversoAllaRipresa:true,duplicati:0,ricalcoliOffline:2,...a},null,2))
  } finally {tmp.remove()}
}
