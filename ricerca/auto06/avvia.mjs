import assert from 'node:assert/strict'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { existsSync } from 'node:fs'
import { setTimeout as attendi } from 'node:timers/promises'
import { blocca } from '../pilota/archivio.mjs'
import { bytes, json, leggi, hash, controlloPersonale } from '../auto01/comune.mjs'
import { out, ramo, git, verifica, registra, manifesto } from './piano.mjs'
import { sigilla, orologio } from './archivio.mjs'
import { controlli } from './controlli.mjs'
import { diagnosi } from './diagnosi.mjs'
import { studio, margine } from './studio.mjs'
import { serie } from './serie.mjs'

const area=join(tmpdir(),'Andrea-AUTO-06-v1','sessione')
const comando=process.argv[2]??'avvia', offline=comando==='verifica'
assert(['avvia','verifica','riprendi'].includes(comando))
const file=nome=>join(out,nome)
const conserva=(nome,x)=>sigilla(file(nome),nome.endsWith('.gz')?bytes(x):json(x),offline)
const impronta=hash(file('piano.json'))

// Il tempo di sviluppo è separato e ammesso solo a una soglia superata.
// Si entra nel modulo successivo solo dopo il suo commit locale.
async function successiva(ctx,nome,dati) {
  if(!offline) {
    const path='ricerca/auto06/'+nome+'.mjs'
    ctx.tempo.sviluppo(true)
    console.log('Attesa del codice congelato per',nome)
    while(!git('ls-tree','--name-only','HEAD','--',path)) {
      if(ctx.tempo.fermo()) return
      await attendi(5000)
    }
    assert.equal(git('diff','--name-only','HEAD','--','ricerca/auto06'),'')
    ctx.tempo.sviluppo(false)
    ctx.tempo.fase(nome)
    assert.equal(verifica(false),impronta)
    controlloPersonale()
  }
  const modulo=await import('./'+nome+'.mjs')
  return modulo.esegui(ctx,dati,successiva)
}

async function esegui(ctx) {
  const {tempo}=ctx
  tempo.fase('Campioni')
  if(!offline) {
    ramo()
    assert.equal(git('diff','--name-only','HEAD','--','ricerca/runs/AUTO-06/piano.json'),'')
    assert(git('ls-tree','HEAD','--','ricerca/runs/AUTO-06/piano.json'))
    controlloPersonale()
  }
  assert.equal(verifica(offline),impronta)
  const dati=controlli()
  const {storie,costo}=studio()
  const blocchi=dati.cicli.map(c=>({nome:'D'+c.i,genitore:c.genitore,variante:c.scelta,storie:c.storie}))
  blocchi.push({nome:'R6',variante:'D51',storie:dati.comune})
  const campioni=['controlli.json.gz','studio.json.gz','costo-prefissato.json','sfide.json']
  conserva(campioni[0],blocchi)
  conserva(campioni[1],storie)
  conserva(campioni[2],costo)
  conserva(campioni[3],dati.cicli.map(({i,genitore,scelta,sfida})=>({i,genitore,scelta,sfida})))
  if(!offline) registra('congela campioni e coppie prima delle ricerche',campioni)

  const memoria=new Map(), risultati=[]
  for(const blocco of blocchi) {
    if(tempo.fermo()) return
    tempo.fase(blocco.nome)
    if(!offline) controlloPersonale()
    const righe=await serie(ctx,blocco,memoria)
    if(!righe) return
    risultati.push(...righe)
  }
  tempo.fase('Diagnosi')
  const dettagli=[]
  const esito=diagnosi(dati,risultati,x=>dettagli.push(x))
  assert.equal(dettagli.length,2657)
  conserva('previsioni.json.gz',dettagli)
  conserva('diagnosi.json',esito)
  console.log('Diagnosi riprodotta',esito.totale.n,esito.comune.n)

  if(tempo.fermo()) return
  tempo.fase('Studio')
  if(!offline) controlloPersonale()
  const righe=await serie(ctx,{nome:'studio',storie})
  if(!righe) return
  tempo.fase('Margine')
  const m=margine(storie,righe)
  assert.equal(m.soglia,60)
  conserva('margine.json',m)
  console.log('Massimo, miglior fisso, margine, soglia',m.massimo,m.migliorFisso,m.margine,m.soglia)
  assert.equal(verifica(offline),impronta)
  if(!m.prosegue) return {impronta,arresto:'margine',margine:m.margine,soglia:m.soglia}
  if(!tempo.fermo()) return successiva(ctx,'apprendimento',{storie,righe,costo})
}

async function avvia() {
  const base={area,out,impronta,comando,offline}
  if(existsSync(file('SHA256SUMS'))) manifesto()
  if(offline) {
    const t=leggi(file('tempi.json'))
    assert.equal(t.impronta,impronta)
    assert.equal(t.stato,'conclusa')
    assert.equal(t.avvii[0].prima,0)
    assert.equal(t.fasi.reduce((s,f)=>s+f.ms,0),t.ms)
    assert(t.ms<=t.limiteMs)
    const tempo={fase:console.log,progresso:()=>{},fermo:()=>false}
    const esito=await esegui({...base,tempo})
    assert(esito)
    conserva('esito.json',esito)
    console.log('Ricalcolo offline conforme',JSON.stringify(esito))
    return
  }
  if(existsSync(file('esito.json'))) return console.log(leggi(file('esito.json')))
  const tempo=orologio(base)
  process.on('SIGINT',tempo.pausa)
  process.on('SIGTERM',tempo.pausa)
  const battito=setInterval(tempo.salva,5000)
  try {
    const esito=await esegui({...base,tempo})
    if(esito && !tempo.fermo(1000)) {
      conserva('esito.json',esito)
      tempo.chiudi('conclusa')
    } else {
      tempo.chiudi('pausa')
      console.log('Parziale salvato. Ripresa con node ricerca/auto06/avvia.mjs. Al limite occorre nuova autorizzazione e suffisso riprendi.')
    }
  } catch(e) {
    tempo.chiudi('errore')
    throw e
  } finally {clearInterval(battito)}
}

const rilascia=offline?null:await blocca(area)
try { await avvia() } finally { if(rilascia) await rilascia() }
