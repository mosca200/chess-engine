import assert from 'node:assert/strict'
import { existsSync,readFileSync } from 'node:fs'
import { join,resolve,dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { blocca } from '../pilota/archivio.mjs'
import { bytes, json, leggi, hash, controlloPersonale } from '../auto01/comune.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { config, standard, congela, out as ufficiali, ramo, git, verifica, registra, manifesto } from './piano.mjs'
import { orologio } from '../auto07/tempo.mjs'
import { genera } from './aperture.mjs'
import { parita } from './modelli.mjs'
import { costi } from '../auto08/esito.mjs'
import { prepara } from './strategie.mjs'
import { programma, flussiB, coordinate } from './calendario.mjs'
import { torneo } from './partite.mjs'
import { riepilogo } from './esito.mjs'

import { coerenza } from '../auto10/calendario.mjs'
import { importa } from './importa.mjs'
import { collaudoG3, appaia } from './appaiate.mjs'
import { rapporto } from './rapporto.mjs'
import { root } from '../pilota/archivio.mjs'

const comando=process.argv[2], offline=comando==='verifica'
assert(['prepara','esegui','verifica','riprendi'].includes(comando) && process.argv.length<=4,
  'Uso node ricerca/auto12/avvia.mjs prepara|esegui|verifica [percorso/finalisti.json]')
const ingresso=resolve(process.argv[3]??standard)
const id=hash(ingresso)
if(ingresso.toLowerCase()===standard.toLowerCase()) assert.equal(id,config().attese.sha256)
const ufficiale=id===config().attese.sha256
const nome=ufficiale?'AUTO-12':'VAL-'+id.slice(0,20)
const out=ufficiale?ufficiali:join(root,'runs',nome)
const area=join(tmpdir(),'Andrea-'+nome+'-v1','sessione')
const file=n=>join(out,n)
let impronta
function conserva(nome,x) {
  sigilla(file(nome),nome.endsWith('.gz')?bytes(x):json(x),offline)
  return nome
}

async function esegui(tempo) {
  const {fase,fermo,progresso}=tempo
  fase('Importazione, classifiche e collaudo G3')
  if(!offline) {
    if(ufficiale) {
      ramo()
      const nome='ricerca/runs/AUTO-12/piano.json'
      assert.equal(git('diff','--name-only','HEAD','--',nome),'')
      assert(git('ls-tree','HEAD','--',nome))
    }
    controlloPersonale()
  }
  assert.equal(verifica(offline,ingresso,out),impronta)
  const piano=leggi(file('piano.json'))
  const {rapporto:origine,percorsi,g3}=importa(ingresso,{offline,attese:piano.attese})
  assert.equal(origine.sha256,piano.manifesto)
  const {coincidenti,finalisti}=origine
  assert.equal(coincidenti,piano.coincidenti)
  const prova=collaudoG3(g3,origine,piano.attese)
  const elenco=[conserva('importazione.json',origine),conserva('collaudo-g3.json',prova)]
  console.log('Collaudo G3',JSON.stringify(prova.riepilogo.totale))
  if(fermo()) return
  fase('Controlli B e parità C++20')
  const {input,strategie,tabella,modelli}=prepara(percorsi,origine)
  elenco.push(conserva('strategie.json',{strategie,tabella}),conserva('input.json.gz',input))
  for(const [k,v] of Object.entries(piano.eseguibili.modelli)) {
    const n='modelli/'+k+'.txt'
    const dati=k.startsWith('K')?Buffer.from(modelli['B'+k[1]]):readFileSync(percorsi[k])
    sigilla(file(n),dati,offline)
    assert.equal(hash(file(n)),v)
    elenco.push(n)
  }
  elenco.push(conserva('parita.json',parita(input,out,offline)))
  console.log('Input verificati',input.length,tabella)
  if(fermo()) return
  fase('Esclusioni e calendario')
  const aperture=genera(ufficiale?undefined:dirname(ingresso))
  elenco.push(conserva('aperture.json.gz',aperture),conserva('controlli.json',aperture.controlli))
  if(aperture.impossibilita.length) {
    if(!offline && ufficiale) registra('documenta insufficienza delle aperture prima di giocare',elenco)
    throw Error('Aperture insufficienti, consultare controlli.json e aperture.json.gz')
  }
  assert.equal(aperture.riserve.length,144)
  assert.equal(aperture.controlli.seme,piano.semi.aperture)
  const calendario=programma(aperture.radici,coincidenti)
  const comuni=calendario.filter(r=>r.chi==='E' && r.avversario==='A' && r.comune).map(r=>r.id)
  assert.equal(comuni.length,192)
  for(const [k,n] of Object.entries(piano.partite))
    assert.equal(calendario.filter(r=>r.chi+'-'+r.avversario===k).length,n)
  for(const k of ['B1','B2']) assert.equal(strategie[k].seme,piano.semi[k])
  elenco.push(conserva('calendario.json',calendario),conserva('comuni.json',comuni),
    conserva('coordinate.json',coordinate(input,strategie)))
  if(!offline && ufficiale) registra('congela modelli, collaudo, tabella, flussi, aperture e calendario prima del torneo',elenco)
  console.log('Radici e riserve',aperture.radici.length,aperture.riserve.length)
  if(fermo() || comando==='prepara') return
  fase('Torneo')
  if(!offline) controlloPersonale()
  const giochi=await torneo({out,area,offline,fermo,
    progresso:p=>{if(p.concluse%24===0 || !p.attive) progresso(p)},
    calendario,strategie,impronta,input})
  if(!giochi || fermo()) return
  fase('Verifica flussi e costi')
  assert.equal(giochi.length,calendario.length)
  const sim=leggi(file('simultaneita.json'))
  const flussi=flussiB(giochi,input)
  const spesa=costi(giochi,sim)
  assert.equal(flussi.scelte,spesa.perStrategia.B1.turni+spesa.perStrategia.B2.turni)
  const paragonate=coerenza(giochi)
  assert.equal(paragonate.verifiche+paragonate.gruppi,sim.turni)
  conserva('coerenza.json',paragonate)
  conserva('flussi.json',flussi)
  conserva('costi.json',spesa)
  if(fermo()) return
  fase('Confronti e decisione')
  const {esito,...misure}=riepilogo(giochi,sim,coincidenti)
  assert.equal(esito.completa,true)
  assert.equal(esito.partite,giochi.length)
  for(const [k,v] of Object.entries(misure)) conserva(k+'.json',v)
  const coppie=appaia(giochi,piano.comuni,{R:coincidenti?'E':'R'})
  conserva('appaiate.json',coppie)
  for(const [k,d] of Object.entries(esito.differenze)) {
    const x=coppie.riepilogo[k==='media'?'totale':k]
    assert.equal(x.n,d.n)
    assert(Math.abs(x.pp-d.pp)<1e-10)
  }
  assert.equal(esito.seme,piano.semi.ricampionamento)
  assert.equal(esito.repliche,piano.repliche)
  assert.equal(verifica(offline,ingresso,out),impronta)
  return {schema:'andrea.auto12.verdetto',versione:1,stato:'completo',ufficiale,
    manifesto:origine.sha256,piano:impronta,finalisti,...esito,tabella,collaudoG3:prova.riepilogo,
    appaiate:coppie.riepilogo,confronto:misure.confronto,spesa:spesa.totale}
}

function chiusura(v) {
  sigilla(file('RAPPORTO.md'),rapporto(v),offline)
  conserva('verdetto.json',v)
}
async function avvia() {
  if(ufficiale && existsSync(file('SHA256SUMS'))) manifesto()
  if(!offline && !ufficiale && !existsSync(file('piano.json'))) congela(ingresso,out)
  impronta=hash(file('piano.json'))
  if(offline) {
    const t=leggi(file('tempi.json'))
    assert.equal(t.impronta,impronta)
    assert.equal(t.stato,'conclusa')
    assert.equal(t.avvii[0].prima,0)
    assert(t.limiteMs>=7200000 && t.limiteMs%7200000===0)
    assert.equal(t.fasi.reduce((s,f)=>s+f.ms,0),t.ms)
    assert(t.ms<=t.limiteMs)
    const v=await esegui({fase:console.log,progresso:()=>{},fermo:()=>false})
    assert(v)
    chiusura(v)
    console.log('Ricalcolo offline conforme',hash(file('verdetto.json')),v.verdetto)
    return
  }
  if(existsSync(file('verdetto.json')) && leggi(file('tempi.json')).stato==='conclusa') {
    assert.equal(leggi(file('verdetto.json')).piano,impronta)
    return console.log('Prova già conclusa. Usare verifica per il ricalcolo offline.')
  }
  const tempo=orologio({area,out,impronta,comando})
  process.on('SIGINT',tempo.pausa)
  process.on('SIGTERM',tempo.pausa)
  const battito=setInterval(tempo.salva,5000)
  try {
    const v=await esegui(tempo)
    if(v && !tempo.fermo(1000)) {
      chiusura(v)
      tempo.chiudi('conclusa')
      console.log('Piano completato',v.verdetto)
    } else if(comando==='prepara' && !tempo.fermo()) {
      tempo.chiudi('pronta')
    } else {
      tempo.chiudi('pausa')
      console.log('Parziale salvato. Ripresa con node ricerca/auto12/avvia.mjs esegui e lo stesso manifesto.')
      console.log('Al limite occorre nuova autorizzazione esplicita e comando riprendi.')
    }
  } catch(e) {
    tempo.chiudi('errore')
    throw e
  } finally {clearInterval(battito)}
}

const rilascia=offline?null:await blocca(area)
try { await avvia() } finally { if(rilascia) await rilascia() }
