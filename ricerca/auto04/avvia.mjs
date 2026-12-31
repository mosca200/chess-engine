import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { blocca, invariato, json, leggi, hash, sha } from '../pilota/archivio.mjs'
import { bytes, modello, controlloPersonale } from '../auto01/comune.mjs'
import { out, verifica, registra, manifesto } from './piano.mjs'
import { orologio } from './tempo.mjs'
import { genera, scegli, storicoOrbite } from './aperture.mjs'
import { torneo } from './partite.mjs'
import { osservazioni, ipotesi, valuta, esempi, orbita } from './diagnosi.mjs'
import { lavoro, approfondisci, riepilogo as conta } from './analisi.mjs'
import { addestra } from './rete.mjs'
import { seleziona, riepilogo } from './esito.mjs'
import { programma, misura } from './costo.mjs'

const comando=process.argv[2]??'avvia'
assert(['avvia','riprendi','verifica'].includes(comando) && process.argv.length<=3)
const offline=comando==='verifica'
const area=resolve(process.env.ANDREA_AUTO04_HOME??join(tmpdir(),'Andrea-AUTO-04-v1'),'sessione')
const python=process.env.ANDREA_AUTO04_PYTHON??join(tmpdir(),'Andrea-AUTO-01-v1/cuda/Scripts/python.exe')
const file=n=>join(out,n)
const impronta=verifica(offline)
function conserva(n,x) {
  invariato(file(n),n.endsWith('.gz')?bytes(x):json(x),offline)
  return n
}
function congela(titolo,files) {
  if(!offline) registra(titolo,files)
}

async function esegui(ctx) {
  const {fase,fermo}=ctx
  fase('Calendari e storico')
  const piano=leggi(file('aperture.json'))
  if(offline) assert.deepEqual(genera(),piano)
  const vietate=storicoOrbite(), extra=[], sim=[], genealogia=[]
  const reti={C:null}, modelli={C:modello('C')}
  function collega(nome,rete) {
    reti[nome]=rete
    const m=modello('spento')
    m.args.push('--net',rete)
    modelli[nome]=m
  }
  function percorso(nome) {
    const dir={out:file(nome),area:join(area,nome)}
    if(!offline) {
      mkdirSync(dir.out,{recursive:true})
      mkdirSync(dir.area,{recursive:true})
    }
    return {...ctx,...dir}
  }
  function calendario(nome) {
    const d=scegli(piano,nome,extra)
    conserva(nome+'/calendario.json',d)
    return d.calendario
  }
  async function gioca(nome,righe) {
    if(fermo()) return
    fase(nome)
    if(!offline) controlloPersonale()
    const dati=await torneo({...percorso(nome),calendario:righe,modelli})
    if(!dati || fermo()) return
    const s=leggi(file(nome+'/simultaneita.json'))
    assert(s.massimoRicerche===12 && s.anomalie===0 && s.partite===righe.length)
    sim.push(s)
    return dati
  }
  function escludi(fen) {
    extra.push(fen)
    vietate.add(orbita(fen))
  }
  let memoria=null, campioneCosto
  for(const i of [1,2]) {
    const nome='gen'+i, genitore=i===1?'C':'G1', g='G'+i, r='R'+i
    const studio='studio'+i, validazione='verifica'+i, base=reti[genitore]
    const partite=await gioca(studio,calendario(studio))
    if(!partite || fermo(40000)) return
    fase('Diagnosi '+i)
    const dati=osservazioni(partite,genitore,base,vietate,14000+i*1000,true)
    const {pool,scarti}=dati
    const scelte=ipotesi(pool,i,memoria)
    const radici=lavoro(dati,scelte)
    const elenco=[
      conserva(nome+'/campione.json.gz',{pool,scarti}),
      conserva(nome+'/ipotesi.json',{genitore,n:pool.length,scarti,...scelte}),
      conserva(nome+'/radici.json.gz',radici),studio+'/calendario.json',studio+'/simultaneita.json'
    ]
    if(i===1) {
      campioneCosto=programma(dati)
      elenco.push(conserva('storie-costo.json',campioneCosto))
    }
    if(i===2) elenco.push('gen1/selezione.json','verifica1/simultaneita.json')
    congela('sceglie le quattro ipotesi della generazione '+i+' prima delle rianalisi',elenco)
    if(fermo()) return
    fase('Rianalisi '+i)
    if(!offline) controlloPersonale()
    const analisi=await approfondisci(percorso(nome),modelli[genitore],radici)
    if(!analisi || fermo()) return
    const giudizi=new Map(analisi.map(r=>[r.id,r]))
    const firme=[conserva(nome+'/confronti.json.gz',analisi),conserva(nome+'/sintesi.json',conta(analisi,scelte))]
    const training={}
    for(const h of scelte.proposte) {
      if(fermo(30000)) return
      fase('Aggiornamento '+h.nome)
      const input=esempi(pool,scelte,h,giudizi,valuta(base))
      assert.equal(input.length,pool.length+192)
      assert(input.every(x=>!vietate.has(orbita(x.fen))))
      const log=await addestra({...percorso(h.nome),python,genitore:base,esempi:input,seme:h.semeTraining})
      if(!log || fermo()) return
      training[h.nome]={sha256:log.sha256,n:log.n,seme:log.seme,passi:log.passi,esempi:sha(JSON.stringify(input))}
      collega(h.nome,file(h.nome+'/rete.bin'))
      firme.push(h.nome+'/rete.bin',h.nome+'/training.json')
    }
    assert.equal(new Set(Object.values(training).map(t=>t.sha256)).size,4)
    dati.continuazioni.forEach(escludi)
    for(const x of analisi) for(const f of x.figli) {
      escludi(f.fen)
      if(f.seguito) escludi(f.seguito)
    }
    const turni=calendario(validazione)
    firme.push(validazione+'/calendario.json',conserva(nome+'/varianti.json',training))
    congela('congela le quattro reti prima della validazione '+i,firme)
    const giochi=await gioca(validazione,turni)
    if(!giochi || fermo(40000)) return
    fase('Confronto e selezione '+i)
    const comuni=osservazioni(giochi,genitore,base,vietate,16000+i*1000,false)
    conserva(nome+'/validazione.json.gz',{pool:comuni.pool,scarti:comuni.scarti})
    comuni.continuazioni.forEach(escludi)
    const esito=seleziona(giochi,comuni.pool,scelte,reti)
    conserva(nome+'/selezione.json',esito)
    memoria=esito.memoria
    collega(g,reti[esito.autonomo])
    collega(r,reti[esito.casuale])
    const selezione={genitore,base:hash(modelli[genitore].args.at(-1)),discendenti:{
      [g]:{da:esito.autonomo,sha256:hash(reti[g])},[r]:{da:esito.casuale,sha256:hash(reti[r])}
    },regressione:esito.regressione}
    genealogia.push(selezione)
    console.log(g,esito.autonomo,r,esito.casuale,esito.prove.map(x=>[x.nome,x.punti]))
    if(fermo()) return
  }
  fase('Congelamento finale')
  const finale=calendario('finale')
  congela('congela G1 R1 G2 R2 e il calendario della prova separata',[
    conserva('genealogia.json',genealogia),'gen2/selezione.json','verifica2/simultaneita.json','finale/calendario.json'])
  function controlla() {
    assert.equal(verifica(offline),impronta)
    for(const g of genealogia) for(const [k,v] of Object.entries(g.discendenti)) assert.equal(hash(reti[k]),v.sha256)
  }
  controlla()
  if(fermo()) return
  fase('Tempi isolati')
  if(!offline) controlloPersonale()
  const tempi=await misura(ctx,campioneCosto,modelli)
  if(!tempi || fermo()) return
  conserva('costo.json',tempi)
  const partite=await gioca('finale',finale)
  if(!partite || fermo()) return
  fase('Verdetto')
  controlla()
  const verdetto=riepilogo(partite,tempi,sim)
  if(fermo()) return
  return {impronta,...verdetto}
}

async function principale() {
  if(existsSync(file('SHA256SUMS'))) manifesto()
  const ctx={offline,area,out,comando,impronta}
  if(offline) {
    const risultato=await esegui({...ctx,...orologio(ctx)})
    assert(risultato)
    conserva('esito.json',risultato)
    console.log('Ricalcolo offline conforme',risultato.verdetto,risultato.sulCaso)
    return
  }
  if(existsSync(file('esito.json'))) {
    console.log(json(leggi(file('esito.json'))))
    return
  }
  controlloPersonale()
  invariato(join(area,'piano.txt'),impronta)
  const timer=orologio(ctx)
  process.on('SIGINT',timer.pausa)
  process.on('SIGTERM',timer.pausa)
  const battito=setInterval(timer.salva,5000)
  try {
    const esito=await esegui({...ctx,...timer})
    if(esito && !timer.fermo(1000)) {
      conserva('esito.json',esito)
      console.log(esito.verdetto,esito.sulCaso)
      timer.chiudi(true)
    } else {
      timer.chiudi(false)
      console.log('Stato salvato. Nessun verdetto o riavvio automatico.')
    }
  } catch(e) {
    timer.chiudi(false,true)
    throw e
  } finally {clearInterval(battito)}
}

const rilascia=offline?null:await blocca(area)
try { await principale() }
finally { if(rilascia) await rilascia() }
