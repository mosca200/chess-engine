import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { blocca } from '../pilota/archivio.mjs'
import { bytes, json, leggi, hash, controlloPersonale } from '../auto01/comune.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { out, ramo, git, verifica, registra, manifesto, semi } from './piano.mjs'
import { orologio } from './tempo.mjs'
import { dati } from './dati.mjs'
import { calendario, scegli } from './calendario.mjs'
import { addestra, filesReti, parita } from './reti.mjs'
import { preferenza } from './preferenza.mjs'
import { modelli, verificaMosse } from './mosse.mjs'
import { programma, torneo } from './partite.mjs'
import { confronto, costi, decisione } from './esito.mjs'

const comando=process.argv[2]??'avvia', offline=comando==='verifica'
assert(['avvia','verifica','riprendi'].includes(comando))
const area=join(tmpdir(),'Andrea-AUTO-07-v1','sessione')
const python=join(tmpdir(),'Andrea-AUTO-01-v1/cuda/Scripts/python.exe')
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
  fase('Campioni')
  if(!offline) {
    ramo()
    assert.equal(git('diff','--name-only','HEAD','--','ricerca/runs/AUTO-07/piano.json'),'')
    assert(git('ls-tree','HEAD','--','ricerca/runs/AUTO-07/piano.json'))
    controlloPersonale()
  }
  assert.equal(verifica(offline),impronta)
  const d=dati()
  const elenco=['studio','diagnosi','verifica'].map(k=>conserva(k+'.json.gz',d[k]))
  elenco.push(conserva('controlli.json',d.controlli))
  console.log('Campioni',d.studio.length,d.diagnosi.length,d.verifica.length)
  if(fermo()) return
  fase('Calendario')
  const piano=calendario(d)
  elenco.push(conserva('aperture.json.gz',piano),conserva('calendario.json',programma(piano.radici)))
  congela('congela campioni, esclusioni, calendario e riserve',elenco)
  console.log('Aperture e riserve',piano.radici.length,piano.riserve.length)
  const memoria=new Map(), precedenti=new Map(), esiti=[], iniziali=new Set()
  let congelate
  for(const [j,seme] of semi.entries()) {
    if(fermo()) return
    const nome='seme'+(j+1), path=n=>nome+'/'+n, dir=file(nome)
    const ctx={out:dir,area:join(area,nome),seme,offline,tempo,python,impronta}
    fase(nome+'/addestramento')
    if(!offline) controlloPersonale()
    const log=await addestra(ctx,d.studio)
    if(!log || fermo()) return
    assert(!iniziali.has(log.P.partenza))
    iniziali.add(log.P.partenza)
    congela('congela P e V del seme '+seme,filesReti.map(path))
    fase(nome+'/preferenze')
    const test=parita(ctx,d)
    preferenza(ctx,d.diagnosi)
    console.log('Parità su',test.n,'FEN per modello')
    if(fermo()) return
    fase(nome+'/mosse')
    if(!offline) controlloPersonale()
    const mosse=await verificaMosse(ctx,d.verifica,memoria)
    if(!mosse || fermo()) return
    fase(nome+'/aperture')
    const attivo=scegli(piano,mosse.righe,congelate)
    conserva(path('calendario-attivo.json'),attivo)
    if(attivo.impossibilita.length) return {impronta,arresto:'calendario',seme,
      impossibilita:attivo.impossibilita,completati:esiti.length,...(esiti.length?decisione(esiti):{})}
    assert.equal(attivo.radici.length,48)
    congelate??=attivo.radici
    assert.deepEqual(attivo.radici,congelate)
    const partite=programma(congelate)
    conserva(path('partite/calendario.json'),partite)
    congela('verifica le radici attive prima delle partite '+seme,
      [path('calendario-attivo.json'),path('partite/calendario.json')])
    if(fermo()) return
    fase(nome+'/partite')
    if(!offline) controlloPersonale()
    const giochi=await torneo({out:join(dir,'partite'),area:join(ctx.area,'partite'),offline,
      fermo,progresso:p=>{if(p.concluse%12===0 || !p.attive) progresso(p)},
      calendario:partite,modelli:modelli(dir),impronta,precedenti})
    if(!giochi) return
    fase(nome+'/risultato')
    const sim=leggi(join(dir,'partite/simultaneita.json'))
    conserva(path('partite/costi.json'),costi(giochi,sim))
    const esito=confronto(giochi,sim,seme,j===0)
    conserva(path('esito.json'),esito)
    esiti.push(esito)
    if(j===0) {
      conserva('primaria.json',decisione(esiti))
      congela('registra la decisione primaria prima delle repliche',['primaria.json',path('esito.json')])
    }
    for(const g of giochi) if(g.avversario==='C') precedenti.set(seme+'/'+g.id,g)
    console.log('Punti P su 96 contro C e V',esito.prove.C.punti,esito.prove.V.punti)
  }
  assert.equal(verifica(offline),impronta)
  return {impronta,arresto:'piano completato',completati:esiti.length,...decisione(esiti)}
}

async function avvia() {
  if(existsSync(file('SHA256SUMS'))) manifesto()
  if(offline) {
    const t=leggi(file('tempi.json'))
    assert.equal(t.impronta,impronta)
    assert.equal(t.stato,'conclusa')
    assert.equal(t.avvii[0].prima,0)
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
      console.log('Parziale salvato. Ripresa con node ricerca/auto07/avvia.mjs. Al limite occorre nuova autorizzazione e suffisso riprendi.')
    }
  } catch(e) {
    tempo.chiudi('errore')
    throw e
  } finally {clearInterval(battito)}
}

const rilascia=offline?null:await blocca(area)
try { await avvia() } finally { if(rilascia) await rilascia() }
