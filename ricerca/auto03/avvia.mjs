import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join,resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { blocca, atomico, invariato, json, leggi, ora, sha, hash } from '../pilota/archivio.mjs'
import { bytes, modello, controlloPersonale } from '../auto01/comune.mjs'
import { motore, quota } from './ricerca.mjs'
import { out, verifica, manifesto, registraTorneo } from './piano.mjs'
import { prepara, riepilogo } from './campione.mjs'
import { serie } from './serie.mjs'
import { addestra, predici, scegli } from './modello.mjs'
import { genera } from './aperture.mjs'
import { gioca, rileggi, esportaPausa } from './partite.mjs'
import { misura } from './costo.mjs'
import { esito } from './statistiche.mjs'

const comando=process.argv[2]??'avvia'
assert(['avvia','riprendi','verifica'].includes(comando) && process.argv.length<=3)
const offline=comando==='verifica'
const area=resolve(process.env.ANDREA_AUTO03_HOME??join(tmpdir(),'Andrea-AUTO-03-v1'),'sessione')
const python=process.env.ANDREA_AUTO03_PYTHON??join(tmpdir(),'Andrea-AUTO-01-v1/cuda/Scripts/python.exe')
const file=n=>join(out,n)
const impronta=verifica(offline)
const conserva=(n,x)=>invariato(file(n),n.endsWith('.gz')?bytes(x):json(x),offline)
const cronologia=file('tempi.json'), stato=join(area,'progresso.json')
let stop=false, avvio, limite, tempo, corrente, prima, aggiornato
process.on('SIGINT',()=>{ stop=true })
process.on('SIGTERM',()=>{ stop=true })

const usati=()=>prima+Math.round(performance.now()-avvio)
let scadenza=false
const fermo=(riserva=12000)=>!offline && (stop ||= (scadenza=usati()>=limite-riserva) || existsSync(join(area,'ARRESTA')))
function registra(dati) {
  const ms=usati()
  corrente.ms=ms-corrente.inizioMs
  tempo.ms=ms
  tempo.utc=ora()
  tempo.avanzamento=dati
  const b=json(tempo)
  for (let i=0;;i++) {
    try { atomico(stato,b); break }
    catch (e) {
      if (!['EPERM','EBUSY'].includes(e.code) || i>=5) throw e
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,20)
    }
  }
  return ms
}

function fase(nome) {
  if (offline) { console.log(ora(),nome); return }
  const inizioMs=usati()
  if (corrente) corrente.ms=inizioMs-corrente.inizioMs
  corrente={nome,inizioMs,ms:0,utc:ora()}
  tempo.fasi.push(corrente)
  aggiornato=registra({fase:nome})
  console.log(ora(),nome,aggiornato,'ms')
}
function mostra(dati) {
  if (offline) return
  const ms=registra(dati)
  if (ms-aggiornato>=15000 || dati.concluse===dati.totali) {
    aggiornato=ms
    console.log(ora(),JSON.stringify(dati),ms,'ms')
  }
}

function parita(righe,t) {
  const punti=righe.filter(r=>r.x)
  const crediti=[0,quota-1,quota,quota+1,2*quota,3*quota,8*quota]
  const azioni=[0,0,0], input=[], previsti=[]
  for (const {x} of punti) {
    const s=predici(t.modello,x)
    for (const c of crediti) {
      input.push([c,...x].join(' '))
      const a=scegli(t.modello,x,c)
      azioni[a]++
      previsti.push([...s,a].join(' '))
    }
  }
  assert.equal(punti.length,t.parita.n)
  const bytes=previsti.join('\n')+'\n'
  if (!offline && !existsSync(file('parita.json'))) {
    const cpp=execFileSync(modello('spento').exe,['--forecast',file('modello.txt')],
      {windowsHide:true,encoding:'utf8',input:input.join('\n')+'\n',maxBuffer:32*1024**2})
    assert.equal(sha(cpp.replaceAll('\r\n','\n')),sha(bytes))
  }
  conserva('parita.json',{...t.parita,modello:t.sha256,cpp:leggi(file('piano.json')).eseguibili.politica,
    crediti,azioni,prove:previsti.length,shaAzioni:sha(bytes)})
}

async function esegui() {
  const piano=leggi(file('piano.json'))
  const ctx={area,out,impronta,offline,fermo,mostra,piano}
  if (fermo()) return
  const dati=prepara(fermo)
  if (!dati) return
  const {campione,originali}=dati, {righe,prefissi}=campione
  conserva('sviluppo/campione.json.gz',campione)
  fase('Tracce estese, prefissi e rianalisi')
  if (!offline) controlloPersonale()
  const risultati=await serie({...ctx,righe,preferite:new Set(prefissi),originali})
  if (!risultati || fermo()) return
  conserva('sviluppo/confronti.json.gz',risultati)
  const sintesi=riepilogo(risultati)
  conserva('sviluppo/sintesi.json',sintesi)
  console.log('Riscontro AUTO-02',JSON.stringify(sintesi.retro))
  if (fermo(140000)) return
  fase('Apprendimento, validazione e parità')
  if (!offline) controlloPersonale()
  const t=addestra({righe:risultati,python,out,area,offline})
  parita(risultati,t)
  const model=t.modello
  console.log('Prezzo selezionato',t.prezzo,'modello',t.sha256)
  if (fermo(120000)) return
  fase('Aperture e congelamento')
  const extra=risultati.flatMap(r=>[...r.dopo,...Object.values(r.figli).map(f=>f.seguito).filter(Boolean)])
  const {calendario,aperture,separazione}=genera(extra)
  conserva('calendario.json',calendario)
  conserva('aperture.json',aperture)
  conserva('separazione.json',separazione)
  conserva('congelamento.json',{impronta,modello:t.sha256,prezzo:t.prezzo,
    sha256:Object.fromEntries(['sviluppo/campione.json.gz','sviluppo/confronti.json.gz',
      'sviluppo/sintesi.json','training.json','parita.json','simulazione.json.gz',
      'aperture.json','calendario.json','separazione.json'].map(n=>[n,hash(file(n))]))})
  if (!offline) registraTorneo()
  if (fermo()) return
  fase('Costo isolato a nodi uguali')
  const costo=await misura({...ctx,campione,model})
  if (!costo || fermo()) return
  conserva('costo.json',costo)
  fase('Torneo A contro C e H')
  if (!offline) controlloPersonale()
  assert.equal(verifica(offline),impronta)
  assert.equal(hash(file('modello.txt')),t.sha256)
  const cfg={...ctx,calendario,model}
  const modelli=Object.fromEntries(['A','C','H'].map(k=>[k,motore(k)]))
  const games=offline?rileggi(cfg):await gioca({...cfg,modelli})
  if (!games || fermo()) return
  fase('Contabilità, ricampionamento e verdetto')
  const sim=leggi(file('partite/simultaneita.json'))
  const v=esito(games,sim.anomalie)
  assert.equal(sim.turni,v.uso.A.turni+v.uso.C.turni+v.uso.H.turni)
  assert.equal(sim.massimoRicerche,12)
  assert(v.uso.A.turni>v.uso.A.senzaPunto)
  assert.equal(hash(file('modello.txt')),t.sha256)
  assert.equal(verifica(offline),impronta)
  console.log('Punti A',v.C.punti,'contro C e',v.H.punti,'contro H')
  return {fase:'torneo completo',impronta,modello:t.sha256,...v}
}

async function principale() {
  if (existsSync(file('SHA256SUMS'))) manifesto()
  if (offline) {
    const risultato=await esegui()
    assert(risultato)
    conserva('esito.json',risultato)
    console.log('Ricalcolo offline conforme',risultato.fase)
    return
  }
  if (existsSync(file('esito.json'))) {
    console.log(json(leggi(file('esito.json'))))
    return
  }
  controlloPersonale()
  invariato(join(area,'piano.txt'),impronta)
  tempo=existsSync(stato)?leggi(stato):existsSync(cronologia)?leggi(cronologia):
    {impronta,ms:0,limiteMs:3600000,fasi:[],avvii:[]}
  assert.equal(tempo.impronta,impronta)
  prima=tempo.ms
  if (tempo.stato==='limite' || prima>=tempo.limiteMs) {
    assert.equal(comando,'riprendi','Limite raggiunto. Serve una ripresa esplicita.')
    tempo.limiteMs+=3600000
  }
  limite=tempo.limiteMs
  tempo.avvii.push({utc:ora(),prima})
  tempo.stato='in corso'
  avvio=performance.now()
  fase('Preparazione del campione S/S')
  let risultato
  try {
    risultato=await esegui()
    if (risultato && usati()<limite) {
      tempo.stato='conclusa'
      registra({fase:risultato.fase})
      atomico(cronologia,json(tempo))
      conserva('esito.json',risultato)
      console.log(ora(),risultato.fase,'ms',tempo.ms,'candidato',risultato.candidato)
    } else {
      tempo.stato=scadenza||usati()>=limite?'limite':'pausa'
      registra(tempo.avanzamento)
      atomico(cronologia,json(tempo))
      esportaPausa({area,out})
      console.log('Campagna sospesa',tempo.stato,tempo.ms,'ms')
    }
  } catch (e) {
    tempo.stato='errore'
    registra(tempo.avanzamento)
    atomico(join(area,'diagnosi.json'),json({utc:ora(),stack:e.stack,scambio:e.exchange}))
    throw e
  }
}

const unlock=offline?null:await blocca(area)
try { await principale() } finally { if (unlock) await unlock() }
