import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve, relative } from 'node:path'
import { tmpdir } from 'node:os'
import { parseArgs } from 'node:util'
import { blocca } from '../pilota/archivio.mjs'
import { bytes,root,json,sha,leggi,hash,controlloPersonale } from '../auto01/comune.mjs'
import { sigilla,scrivi } from '../auto06/archivio.mjs'
import { orologio } from '../auto07/tempo.mjs'
import { congela,out as ufficiali,ramo,git,verifica,registra,manifesto } from './piano.mjs'
import { fonte,directory,mese,importaMese,impronta as digestFile } from './fonte.mjs'
import { dati,python,rete,invoca } from './processi.mjs'
import { programma,lista,sonde,posizioni } from './calendario.mjs'
import { torneo } from './partite.mjs'
import { riepilogo,costi } from './esito.mjs'
import { dettaglio } from './dettaglio.mjs'
import { rapporto } from './rapporto.mjs'

const {values:opzioni,positionals}=parseArgs({allowPositionals:true,options:{
  mese:{type:'string',default:mese},directory:{type:'string'},base:{type:'string'},recupera:{type:'boolean'}
}})
const [comando]=positionals
assert(positionals.length===1 && ['esegui','verifica','replica','riprendi'].includes(comando),
  'Uso node ricerca/auto13/avvia.mjs esegui|verifica|replica [--mese AAAA-MM] [--directory cartella] [--base file.wdl]')
const replica=comando==='replica', offline=replica || comando==='verifica'
assert(!offline || !opzioni.recupera)
const db=resolve(opzioni.directory??directory()), origine=fonte(db,opzioni.mese)
const base=opzioni.base?resolve(opzioni.base):null
const spec={origine,base:base?hash(base):null}
const ufficiale=!base && origine.month===mese
const nome=ufficiale?'AUTO-13':'CICLO-13-'+origine.month+'-'+(spec.base?.slice(0,20)??'casuale')
const out=ufficiale?ufficiali:join(root,'runs',nome)
const area=join(tmpdir(),'Andrea-'+nome+'-v3',offline?comando:'sessione')
const corpus=join(area,'dati',origine.month), cuda=join(area,'cuda'), exportDir=join(area,'export')
const file=n=>join(out,n)
const modo=offline&&!replica?out:exportDir
const binario=join(root,'build/wdl.exe')
const dataSet=(k)=>join(corpus,k+'.bin')
const stopFile=join(area,'ARRESTA')
const guasto=()=>Object.assign(Error('Pausa richiesta'),{pausa:true})
let impronta,piano
function conserva(n,v) {
  const b=Buffer.isBuffer(v) || typeof v==='string'?v:n.endsWith('.gz')?bytes(v):json(v)
  sigilla(file(n),b,offline)
  return n
}
function blocco(titolo,files) {
  if(!offline && ufficiale) registra(titolo,files)
}
function elenco(dir) {
  return readdirSync(file(dir),{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
    .map(x=>relative(out,join(x.parentPath,x.name)).replaceAll('\\','/'))
    .filter(n=>!n.includes('/pausa/')&&!n.endsWith('.tmp'))
}
function conferma() {
  assert.equal(verifica(offline,out,spec),impronta)
  assert.equal(hash(dati),piano.eseguibili.dati)
  if(!offline || replica) assert.equal(hash(binario),piano.eseguibili.wdl)
  if(base) assert.equal(hash(base),spec.base)
}

async function esegui(tempo) {
  const {fase,fermo,progresso}=tempo
  function attivo(ms=30000) { if(fermo(ms)) throw guasto() }
  function inizia(titolo) { attivo(); fase(titolo) }
  async function apprendi(tappa) {
    const ms=offline?[]:['--ms',String(leggi(join(area,'tempo.json')).limiteMs-leggi(join(area,'tempo.json')).ms-50000)]
    const extra=tappa==='iniziale' && base?['--base',base]:[]
    await invoca(python,[...rete,tappa,corpus,cuda,modo,'--offline','--stop',stopFile,...ms,...extra],
      {fermo,log:true})
  }
  async function modello(tappa,nomi) {
    const n=tappa+'.json'
    if(!offline || replica) await apprendi(tappa)
    const b=readFileSync(join(modo,n)), info=JSON.parse(b)
    const files=[conserva(n,b)]
    assert.deepEqual(info.piano,piano.rete)
    for(const k of nomi) {
      const nome='modelli/'+k+(k==='L'?'.bin':'.wdl')
      files.push(conserva(nome,readFileSync(join(modo,nome))))
      const h=hash(file(nome)), m=info.modelli[k]
      assert.equal(h,m.sha256)
      if(tappa==='iniziale') {
        assert.equal(m.cronologia.length,piano.rete.epoche)
        for(const e of m.cronologia) assert.equal(e.righeDistinte,info.train.righe)
        assert.equal(m.perditaVal,Math.min(...m.cronologia.map(e=>e.perditaVal)))
      } else {
        assert.equal(m.partenza,hash(file('modelli/N0.wdl')))
        assert.equal(m.lotti,piano.rete.passi)
        assert.equal(m.righe,piano.rete.passi*piano.rete.lotto)
      }
      if(k==='L') continue
      const par='parita-'+k+'.json'
      const v=offline&&!replica?leggi(file(par)):await invoca(python,
        [...rete,'parita','--fen',file('sonde.fen'),'--exe',binario,file(nome)],{fermo})
      assert.equal(v.motore,piano.eseguibili.wdl)
      assert.equal(v.sha256,h)
      assert.equal(v.posizioni,hash(file('sonde.fen')))
      assert(v.n===100 && v.erroreMassimo<=1e-5 && v.scartoPunteggio<=1)
      files.push(conserva(par,v))
    }
    for(const [k,v] of [['train',info.train],['val',info.val],['self',info.esperienza]]) if(v) {
      assert.equal(v.sha256,await digestFile(dataSet(k)))
      assert.equal(v.righe,statSync(dataSet(k)).size/80)
    }
    blocco(tappa==='iniziale'?'congela N0 e il controllo lineare prima delle partite autonome':
      'congela le continuazioni N e H prima di aprire il test',files)
    return info
  }
  async function gioca(nome,calendario,strategie) {
    inizia('Partite '+nome)
    if(!offline) controlloPersonale()
    const giochi=await torneo({area:join(area,nome),out:file(nome),impronta,strategie,calendario,offline,fermo,
      progresso:x=>{if(x.concluse%24===0 || !x.attive) progresso({...x,fase:nome})}})
    if(!giochi) throw guasto()
    assert.equal(giochi.length,calendario.length)
    const sim=leggi(file(nome+'/simultaneita.json'))
    assert.equal(sim.partite,giochi.length)
    assert.equal(sim.anomalie,0)
    return {giochi,sim}
  }

  inizia('Verifica consegna AUTO-12 e piano')
  if(!offline) {
    if(ufficiale) {
      ramo()
      const p='ricerca/runs/AUTO-13/piano.json'
      assert.equal(git('diff','--name-only','HEAD','--',p),'')
      assert(git('ls-tree','HEAD','--',p))
    }
    controlloPersonale()
  }
  conferma()
  assert.deepEqual(await invoca(python,[...rete,'--piano'],{fermo}),piano.rete)
  inizia('Esclusioni storiche, riserve e calendario')
  const {aperture,calendario}=await invoca(process.execPath,['auto13/radici.mjs'],{fermo})
  const {studio,radici,riserve,controlli}=aperture
  assert.deepEqual(calendario,programma(aperture))
  assert.equal(controlli.seme,piano.semeAperture)
  assert.equal(calendario.esperienza.length,piano.esperienza)
  assert.equal(calendario.finale.length,piano.finale)
  assert.equal(riserve.length,144)
  const files=[conserva('aperture.json.gz',aperture),conserva('calendario.json',calendario),
    conserva('controlli.json',controlli),conserva('studio.fen',lista(studio)),
    conserva('protette.fen',lista([...radici,...riserve])),conserva('sonde.fen',sonde(studio)),
    conserva('coincidenti.json',programma(aperture,true).finale)]
  blocco('congela le 96 radici di sviluppo, le 288 protette e il calendario prima dei dati',files)
  console.log('Radici',studio.length,radici.length,riserve.length)
  inizia('Archivio mensile, legalità, duplicati e partizioni')
  const protette=file('protette.fen')
  const archivio=await importaMese(db,origine,corpus,
    input=>invoca(dati,['umano',corpus,protette,file('studio.fen')],{input,fermo}),
    fermo,p=>{if(p.blocchi%5===0 || p.completo) progresso(p)},opzioni.recupera)
  const a=archivio.aggregati
  assert.equal(a.bytePGN,archivio.lettura.pgn)
  assert.equal(a.protette,288)
  assert.equal(a.studio,96)
  assert.equal(a.partiteUsate,a.train.partite+a.val.partite+a.test.partite)
  const partizioni={}
  for(const k of ['train','val','test']) {
    assert(a[k].partite>0 && a[k].righe>=a[k].partite)
    assert.equal(statSync(dataSet(k)).size,a[k].righe*80)
    partizioni[k]={...a[k],sha256:await digestFile(dataSet(k))}
  }
  blocco('registra il censimento completo e le partizioni prima di apprendere',
    [conserva('corpus.json',archivio),conserva('partizioni.json',partizioni)])
  console.log('Partite lette, usate ed esempi',a.partite,a.partiteUsate,a.righe)
  inizia('N0 e modello lineare')
  const iniziale=await modello('iniziale',['N0','L'])
  for(const k of ['train','val']) {
    assert.equal(iniziale[k].sha256,partizioni[k].sha256)
    assert.deepEqual(iniziale[k].etichette,partizioni[k].WDL)
    assert.equal(iniziale[k].partite,partizioni[k].partite)
  }
  const n0=iniziale.modelli.N0.sha256
  const auto=await gioca('esperienza',calendario.esperienza,{N0:n0})
  inizia('Controllo delle posizioni autonome')
  const spesa0=costi(auto.giochi,auto.sim)
  const self=await invoca(dati,['self',corpus,protette],{input:posizioni(auto.giochi),fermo})
  assert.equal(self.partite,96)
  assert.equal(self.self.partite,96)
  assert.equal(self.self.righe+self.esclusiPerProtezione+self.esclusiPerValidazione+self.esclusiPerTest,auto.sim.turni)
  const esiti=Object.fromEntries(['1-0','1/2-1/2','0-1'].map(k=>[k,auto.giochi.filter(g=>g.result===k).length]))
  const esperienza={...self,esiti,sha256:await digestFile(dataSet('self'))}
  conserva('esperienza/spesa.json',spesa0)
  conserva('esperienza/separazione.json',esperienza)
  blocco('chiude le 96 partite autonome e verifica la separazione prima di aggiornare',elenco('esperienza'))
  inizia('Due continuazioni da N0')
  const aggiorna=await modello('aggiorna',['N','H'])
  assert.equal(aggiorna.esperienza.sha256,esperienza.sha256)
  assert.deepEqual(aggiorna.esperienza.etichette,self.self.WDL)
  const {N,H}=aggiorna.modelli
  const coincidenti=N.sha256===H.sha256
  inizia('Test di previsione fuori campione')
  if(!offline || replica) await apprendi('test')
  if(offline) await apprendi('verifica')
  const previsione=leggi(join(modo,'previsione.json'))
  assert.equal(previsione.test.sha256,partizioni.test.sha256)
  assert.deepEqual(previsione.test.etichette,partizioni.test.WDL)
  blocco('archivia il test di previsione a pesi fissi',
    [conserva('previsione.json',readFileSync(join(modo,'previsione.json')))])
  const incontri=coincidenti?programma(aperture,true).finale:calendario.finale
  const {giochi,sim}=await gioca('finale',incontri,{N:N.sha256,H:H.sha256})
  inizia('Controllo incrociato delle posizioni finali')
  const separazione=await invoca(dati,['finale',corpus,protette],{input:posizioni(giochi),fermo})
  assert.equal(separazione.partite,giochi.length)
  assert.equal(separazione.radice.protette,giochi.length)
  for(const k of ['train','val','test','self']) assert.equal(separazione.radice[k],0)
  conserva('finale/separazione.json',separazione)
  inizia('Ricampionamento appaiato e decisione')
  const {esito,famiglie,spesa}=riepilogo(giochi,sim,coincidenti)
  assert.equal(esito.seme,piano.semeIntervalli)
  assert.equal(esito.repliche,piano.repliche)
  assert(esito.completa && esito.partite+auto.sim.partite<=piano.massimo)
  conserva('famiglie.json',famiglie)
  conserva('spesa.json',spesa)
  conferma()
  const v={schema:'andrea.auto13.verdetto',versione:1,piano:impronta,ufficiale,...esito,
    partiteAutonome:auto.sim.partite,totale:auto.sim.partite+esito.partite,
    modelli:{N0:n0,L:iniziale.modelli.L.sha256,N:N.sha256,H:H.sha256},
    corpus:hash(file('corpus.json')),partizioni:hash(file('partizioni.json')),
    previsione:hash(file('previsione.json')),spesa:hash(file('spesa.json'))}
  const testo=rapporto({v,archivio,iniziale,esperienza,aggiorna,previsione,spesa,spesa0,separazione,sim,controlli})
  const tabelle=dettaglio(famiglie,spesa)
  attivo(1000)
  conserva('DETTAGLIO.md',tabelle)
  conserva('RAPPORTO.md',testo)
  conserva('verdetto.json',v)
  return v
}

async function avvia() {
  if(ufficiale && existsSync(file('SHA256SUMS'))) manifesto()
  if(!offline && !ufficiale && !existsSync(file('piano.json'))) congela(spec,out)
  impronta=hash(file('piano.json'))
  piano=leggi(file('piano.json'))
  if(offline) {
    const t=leggi(file('tempi.json'))
    assert.equal(t.impronta,impronta)
    assert.equal(t.stato,'conclusa')
    assert.equal(t.avvii[0].prima,0)
    assert(t.limiteMs>=piano.limiteMs && t.limiteMs%piano.limiteMs===0)
    assert.equal(t.fasi.reduce((s,f)=>s+f.ms,0),t.ms)
    assert(t.ms<=t.limiteMs)
    const v=await esegui({fase:console.log,progresso:()=>{},fermo:()=>false})
    console.log('Ricalcolo offline conforme',hash(file('verdetto.json')),v.verdetto)
    return
  }
  if(existsSync(file('tempi.json')) && leggi(file('tempi.json')).stato==='conclusa') {
    assert.equal(leggi(file('verdetto.json')).piano,impronta)
    return console.log('Prova già conclusa. Usare verifica per il ricalcolo offline.')
  }
  const tempo=orologio({area,out,impronta,comando})
  process.on('SIGINT',tempo.pausa)
  process.on('SIGTERM',tempo.pausa)
  const battito=setInterval(tempo.salva,5000)
  try {
    const v=await esegui(tempo)
    tempo.chiudi('conclusa')
    console.log('Piano completato',v.totale,v.verdetto)
  } catch(e) {
    if(!e.pausa) {
      tempo.chiudi('errore')
      throw e
    }
    tempo.fermo(70000)
    tempo.chiudi('pausa')
    const parziale={impronta,stato:leggi(file('tempi.json')).stato}
    for(const n of [join(cuda,'copertura.json'),join(corpus,'avanzamento.json')])
      if(existsSync(n)) Object.assign(parziale,{[n.includes('copertura')?'rete':'dati']:leggi(n)})
    parziale.comando='node ricerca/auto13/avvia.mjs '+(parziale.stato==='limite'?'riprendi':'esegui')
    scrivi(file('parziale.json'),json(parziale))
    console.log('Parziale locale. Ripetere le stesse opzioni. Al limite serve nuova autorizzazione.',parziale)
  } finally {clearInterval(battito)}
}

const rilascia=await blocca(area)
try { await avvia() } finally { await rilascia() }
