import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { blocca, invariato, json, leggi, sha } from '../pilota/archivio.mjs'
import { bytes, modello, controlloPersonale } from '../auto01/comune.mjs'
import { valuta, orbita } from '../auto04/diagnosi.mjs'
import { lavoro, approfondisci } from '../auto04/analisi.mjs'
import { out, verifica, registra, manifesto } from './piano.mjs'
import { orologio } from './tempo.mjs'
import { genera, scegli, storicoOrbite } from './aperture.mjs'
import { torneo } from './partite.mjs'
import { scegliStorie, proponi, esempi } from './strategia.mjs'
import { campiona, firma, programmaPartite, incontri, registraPosizioni, sintetizza, riscontro } from './percorsi.mjs'
import { addestra } from './rete.mjs'
import { verificaUso } from './uso.mjs'
import { seleziona, decidi, confronti, riepilogo } from './esito.mjs'
import { programma, misura } from './costo.mjs'

const comando=process.argv[2]??'avvia'
assert(['avvia','riprendi','verifica'].includes(comando) && process.argv.length<=3)
const offline=comando==='verifica'
const area=resolve(process.env.ANDREA_AUTO05_HOME??join(tmpdir(),'Andrea-AUTO-05-v1'),'sessione')
const python=process.env.ANDREA_AUTO05_PYTHON??join(tmpdir(),'Andrea-AUTO-01-v1/cuda/Scripts/python.exe')
const file=n=>join(out,n)
function conserva(n,x) {
  invariato(file(n),n.endsWith('.gz')?bytes(x):json(x),offline)
  return n
}
function congela(titolo,files) {
  if(!offline) registra(titolo,files)
}
const percorsi=['D','R']
const perPercorso=f=>Object.fromEntries(percorsi.map(k=>[k,f(k)]))

async function esegui(ctx) {
  const {fase,fermo,impronta}=ctx
  fase('Calendari e storico')
  const piano=leggi(file('aperture.json'))
  if(offline) assert.deepEqual(genera(),piano)
  const vietate=storicoOrbite(), extra=new Set(), sim=[]
  const reti={C:null}, modelli={C:modello('C')}, firme={C:firma('C',reti)}
  const linee=perPercorso(()=>['C']), memoria=perPercorso(()=>[]), feedback=perPercorso(()=>[])
  const cicli=[], indice=perPercorso(()=>[])
  const confronta=()=>assert.deepEqual(firme,Object.fromEntries(Object.keys(reti).map(k=>[k,firma(k,reti)])))
  function collega(nome,sha256) {
    reti[nome]=file(nome+'/rete.bin')
    firme[nome]=sha256
    assert.equal(firma(nome,reti),sha256)
    const m=modello('spento')
    m.args.push('--net',reti[nome])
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
  function calendario(nome,coppie) {
    const scelta=scegli(piano,nome,extra)
    const programma=programmaPartite(scelta.calendario,coppie,reti)
    const registro=conserva(nome+'/calendario.json',{...scelta,...programma})
    return {nome,registro,...programma}
  }
  async function gioca({nome,partite}) {
    if(fermo()) return
    fase(nome)
    confronta()
    if(!offline) controlloPersonale()
    const dati=await torneo({...percorso(nome),calendario:partite,modelli})
    if(!dati || fermo(40000)) return
    const s=leggi(file(nome+'/simultaneita.json'))
    assert(s.massimoRicerche===12 && s.anomalie===0 && s.partite===partite.length)
    sim.push(s)
    return dati
  }
  function registri(nome) {
    return ['eventi.jsonl.gz','partite.pgn.gz','simultaneita.json',
      ...readdirSync(file(nome+'/uci')).filter(n=>n.endsWith('.gz')).map(n=>'uci/'+n)].map(n=>nome+'/'+n)
  }
  function escludi(fen) {
    const k=orbita(fen)
    extra.add(k)
    vietate.add(k)
  }
  let costo
  for(let i=1;i<=6;i++) {
    const ciclo='ciclo'+i+'/', padri=perPercorso(k=>linee[k].at(-1))
    const coppie=perPercorso(k=>[padri[k],padri[k]])
    const studio=calendario('studio'+i,coppie)
    const giochi=await gioca(studio)
    if(!giochi) return
    fase('Scelte '+i)
    const primi=[studio.registro,...registri(studio.nome)]
    const dati={}, gruppi=new Map()
    for(const k of percorsi) {
      const genitore=padri[k], base=reti[genitore], fonte=studio.ruoli[k].fonte
      const partite=incontri(giochi,studio.ruoli[k])
      const campione=fonte===k?campiona(partite,genitore,reti,vietate,i,true):{...dati[fonte].campione,partite}
      const {pool,scarti,seme}=campione
      const scelte=scegliStorie(k,i,pool,memoria[k],feedback[k])
      const campioneFile=ciclo+fonte+'/studio.json.gz'
      if(fonte===k) primi.push(conserva(campioneFile,{genitore,seme,pool,scarti}))
      const scelteFile=conserva(ciclo+k+'/scelte.json',{genitore,sha256:firme[genitore],campioneFile,...scelte})
      primi.push(scelteFile)
      dati[k]={genitore,base,v:valuta(base),campione,scelte,campioneFile,scelteFile}
      if(!gruppi.has(fonte)) gruppi.set(fonte,[])
      gruppi.get(fonte).push(k)
    }
    if(i===1) {
      costo=programma(dati.D.campione)
      primi.push(conserva('storie-costo.json',costo))
    }
    const lotti=[]
    for(const [fonte,nomi] of gruppi) {
      const proposte=nomi.map(nome=>({nome,scelte:dati[nome].scelte.scelte}))
      const radici=lavoro(dati[fonte].campione,{proposte})
      const dir=ciclo+nomi.join('')
      primi.push(conserva(dir+'/radici.json.gz',radici))
      lotti.push({dir,fonte,nomi,radici})
    }
    congela('ciclo '+i+' registra storie e previsioni prima delle rianalisi',primi)
    if(fermo()) return
    if(!offline) controlloPersonale()
    const secondi=[], analisiFisiche=[]
    for(const {dir,fonte,nomi,radici} of lotti) {
      fase('Rianalisi '+dir)
      const analisi=await approfondisci(percorso(dir),modelli[padri[fonte]],radici)
      if(!analisi || fermo()) return
      const archivio=conserva(dir+'/confronti.json.gz',analisi)
      secondi.push(archivio,dir+'/dialoghi.gz')
      analisiFisiche.push(...analisi)
      for(const k of nomi) {
        const {genitore,campione,scelteFile,campioneFile}=dati[k]
        const proprie=analisi.filter(a=>a.richieste.includes(k))
        assert.equal(proprie.length,128)
        memoria[k].push({ciclo:i,genitore,pool:campione.pool,analisi:proprie})
        indice[k].push({ciclo:i,genitore,sha256:firme[genitore],studio:studio.nome,campioneFile,scelteFile,
          archivio,filtro:k,righe:campione.pool.length,rianalisi:sintetizza(proprie)})
      }
    }
    const riusi=256-analisiFisiche.length
    const sintesi={unione:sintetizza(analisiFisiche),riusi,...perPercorso(k=>indice[k].at(-1).rianalisi)}
    secondi.push(conserva(ciclo+'sintesi.json',sintesi),conserva(ciclo+'memoria.json',indice))
    fase('Ipotesi '+i)
    for(const k of percorsi) {
      const x=dati[k]
      x.ipotesi=proponi(k,i,memoria[k],feedback[k],x.v)
      secondi.push(conserva(ciclo+k+'/ipotesi.json',x.ipotesi))
    }
    congela('ciclo '+i+' fissa memoria cumulativa e otto ipotesi prima di addestrare',secondi)
    const varianti={}, terzi=[], viste=new Map()
    for(let j=0;j<4;j++) {
      for(const k of percorsi) {
        if(fermo(40000)) return
        const x=dati[k], h=x.ipotesi.proposte[j]
        assert.equal(h.semeTraining,dati.D.ipotesi.proposte[j].semeTraining)
        fase('Aggiornamento '+h.nome)
        const input=esempi(memoria[k],h,x.v)
        assert.equal(input.length,x.ipotesi.origini.reduce((s,r)=>s+r.ritenute,0))
        const dir=percorso(h.nome)
        const log=await addestra({...dir,python,genitore:x.base,esempi:input,seme:h.semeTraining})
        if(!log || fermo()) return
        collega(h.nome,log.sha256)
        await verificaUso(dir,x.campione,modelli[h.nome],costo,viste,log.sha256)
        varianti[h.nome]={sha256:log.sha256,genitore:x.genitore,n:log.n,seme:log.seme,passi:log.passi,
          esempi:sha(JSON.stringify(input))}
        terzi.push(h.nome+'/rete.bin',h.nome+'/training.json',h.nome+'/uso.json')
      }
    }
    for(const k of percorsi) {
      assert.equal(new Set(dati[k].ipotesi.proposte.map(h=>firme[h.nome])).size,4)
      if(studio.ruoli[k].fonte===k) dati[k].campione.continuazioni.forEach(escludi)
    }
    for(const a of analisiFisiche) for(const f of a.figli) {
      escludi(f.fen)
      if(f.seguito) escludi(f.seguito)
    }
    const controllo=calendario('controllo'+i,coppie)
    terzi.push(controllo.registro,conserva(ciclo+'varianti.json',varianti))
    congela('ciclo '+i+' congela le otto reti prima del controllo',terzi)
    const comuni=await gioca(controllo)
    if(!comuni) return
    fase('Trasferimento '+i)
    const quarti=registri(controllo.nome)
    for(const k of percorsi) {
      const x=dati[k], fonte=controllo.ruoli[k].fonte, partite=incontri(comuni,controllo.ruoli[k])
      x.controllo=fonte===k?campiona(partite,x.genitore,reti,vietate,i,false):{...dati[fonte].controllo,partite}
      const {seme,pool,scarti}=x.controllo
      if(fonte===k) quarti.push(conserva(ciclo+k+'/controllo.json.gz',{genitore:x.genitore,seme,pool,scarti}))
      x.selezione=seleziona(x.genitore,x.ipotesi.proposte,reti,x.campione,x.controllo)
      quarti.push(conserva(ciclo+k+'/selezione.json',x.selezione))
    }
    for(const k of gruppi.keys()) dati[k].controllo.continuazioni.forEach(escludi)
    const sfida=calendario('sfida'+i,perPercorso(k=>[dati[k].selezione.scelta,padri[k]]))
    quarti.push(sfida.registro)
    congela('ciclo '+i+' sceglie i minimi prima delle sfide',quarti)
    const sfide=await gioca(sfida)
    if(!sfide) return
    fase('Decisioni '+i)
    registraPosizioni(sfide,escludi)
    const decisioni={}, quinti=registri(sfida.nome)
    for(const k of percorsi) {
      const x=dati[k], partite=incontri(sfide,sfida.ruoli[k])
      const d=decidi(x.selezione,partite,linee[k],reti)
      decisioni[k]=d
      if(d.accettata) linee[k].push(d.prossimo)
      feedback[k].push(...riscontro(x.ipotesi,x.selezione,d))
      console.log(k,d.genitore,d.scelta,d.punti,d.condizioni,'=>',d.prossimo)
    }
    cicli.push({ciclo:i,padri,decisioni,riusi,orbite:extra.size})
    quinti.push(conserva(ciclo+'decisioni.json',{decisioni,linee,feedback}))
    congela('ciclo '+i+' registra le decisioni e il riscontro di tutte le proposte',quinti)
    if(fermo()) return
  }
  fase('Congelamento finale')
  const prova=confronti(linee.D,linee.R,reti)
  const archivi=[conserva('genealogia.json',{linee,cicli,firme,prova})]
  const finale=prova.coppie.length?calendario('finale',prova.coppie):null
  if(finale) archivi.push(finale.registro)
  congela('congela i genitori definitivi e le coincidenze dei confronti',archivi)
  confronta()
  if(fermo()) return
  fase('Tempi isolati')
  if(!offline) controlloPersonale()
  const tempi=await misura(ctx,costo,modelli,prova.nomi)
  if(!tempi || fermo()) return
  conserva('costo.json',tempi)
  const partite=finale?await gioca(finale):[]
  if(!partite || fermo()) return
  fase('Verdetto')
  confronta()
  assert.equal(verifica(offline),impronta)
  const verdetto=riepilogo(prova,partite,tempi,sim)
  if(fermo()) return
  return {impronta,...verdetto}
}

async function principale() {
  if(existsSync(file('SHA256SUMS'))) manifesto()
  const impronta=verifica(offline)
  const {preparazioneMs}=leggi(file('piano.json'))
  const ctx={offline,area,out,comando,impronta,preparazioneMs}
  if(offline) {
    const tempi=leggi(file('tempi.json'))
    assert.equal(tempi.impronta,impronta)
    assert.equal(tempi.stato,'conclusa')
    assert.equal(tempi.avvii[0].prima,preparazioneMs)
    assert.equal(tempi.fasi.reduce((s,f)=>s+f.ms,preparazioneMs),tempi.ms)
    assert(tempi.ms<=tempi.limiteMs)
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
      console.log('Ripresa con node ricerca/auto05/avvia.mjs (al limite solo con nuova autorizzazione e suffisso riprendi)')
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
