import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { blocca } from '../pilota/archivio.mjs'
import { bytes, json, leggi, hash, controlloPersonale } from '../auto01/comune.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { out, ramo, git, verifica, registra, manifesto } from './piano.mjs'
import { orologio } from '../auto07/tempo.mjs'
import { genera, scegli } from './aperture.mjs'
import { comportamento, popola, apri, decidi } from './alberi.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { torneo } from './partite.mjs'
import { programma, sviluppo, sfide, seleziona, costi, confronto } from './esito.mjs'

const comando=process.argv[2]??'avvia', offline=comando==='verifica'
assert(['avvia','verifica','riprendi'].includes(comando))
const area=join(tmpdir(),'Andrea-AUTO-08-v1','sessione')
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
    assert.equal(git('diff','--name-only','HEAD','--','ricerca/runs/AUTO-08/piano.json'),'')
    assert(git('ls-tree','HEAD','--','ricerca/runs/AUTO-08/piano.json'))
    controlloPersonale()
  }
  assert.equal(verifica(offline),impronta)
  const campione=comportamento()
  assert.equal(campione.length,23680)
  const elenco=[conserva('comportamento.json.gz',campione)]
  if(fermo()) return
  fase('Calendari e riserve')
  const piano=genera()
  elenco.push(conserva('aperture.json.gz',piano),conserva('controlli.json',piano.controlli))
  congela('congela campione di comportamento, esclusioni, calendari e riserve',elenco)
  console.log('Casi di studio',campione.length,'radici e riserve',piano.controlli.radici.numero)
  const viste=new Set(), generazioni=[]
  let vincitori, giocate=0, anomalie=0
  for(let i=1;i<=4;i++) {
    if(fermo()) return
    const finale=i===4, nome=finale?'finale':'gen'+i
    const path=n=>nome+'/'+n, dir=file(nome)
    fase(nome+'/preparazione')
    if(!offline) controlloPersonale()
    const attivo=scegli(piano,nome,viste)
    const files=[conserva(path('aperture.json'),attivo)]
    if(attivo.impossibilita.length) return {impronta,arresto:'calendario',fase:nome,
      impossibilita:attivo.impossibilita,giocate,generazioni}
    assert.equal(attivo.radici.length,finale?48:24)
    if(!finale) assert.deepEqual([...new Set(attivo.radici.map(r=>r.famiglia))].sort(),piano.controlli.famiglieStudio)
    const gruppi=finale?null:i===1?{ER:popola(1,'ER',{id:'A',albero:'A'},campione)}:
      {E:popola(i,'E',vincitori.E,campione),R:popola(i,'R',vincitori.R,campione)}
    const pianoFase=finale?sfide(vincitori):sviluppo(gruppi)
    const calendario=programma(nome,attivo.radici,pianoFase)
    if(i===1) assert.equal(calendario.length,240)
    assert(finale?calendario.length<=384:giocate+calendario.length<=1200)
    if(gruppi) files.push(conserva(path('popolazione.json'),gruppi))
    files.push(conserva(path('strategie.json'),pianoFase),conserva(path('calendario.json'),calendario))
    congela('congela strategie e partite di '+nome,files)
    if(fermo()) return
    fase(nome+'/partite')
    const interprete=offline?null:await apri()
    let giochi
    try {
      giochi=await torneo({out:dir,area:join(area,nome),offline,fermo,
        progresso:p=>{if(p.concluse%12===0 || !p.attive) progresso(p)},
        calendario,strategie:pianoFase.strategie,impronta,decidi:interprete?.decidi,controlla:decidi})
    } finally {if(interprete) await interprete.close()}
    if(!giochi || fermo()) return
    fase(nome+'/decisione')
    assert.equal(giochi.length,calendario.length)
    const spesa=costi(giochi,leggi(join(dir,'simultaneita.json')))
    const salvati=[conserva(path('costi.json'),spesa),
      ...['simultaneita.json','partite.pgn.gz','eventi.jsonl.gz'].map(path),
      ...readdirSync(join(dir,'uci')).filter(n=>n.endsWith('.jsonl.gz')).map(n=>path('uci/'+n))]
    if(finale) {
      const risultato=confronto(giochi,pianoFase,spesa,anomalie)
      salvati.push(conserva(path('esito.json'),risultato))
      congela('registra la prova separata e il verdetto',salvati)
      assert.equal(verifica(offline),impronta)
      return {impronta,arresto:'piano completato',sviluppo:giocate,generazioni,vincitori,
        finale:risultato.partite,prove:risultato.prove,candidato:risultato.candidato,verdetto:risultato.verdetto}
    }
    const scelta=seleziona(gruppi,pianoFase,giochi)
    vincitori=scelta.vincitori
    giocate+=giochi.length
    anomalie+=spesa.anomalie
    generazioni.push(scelta)
    salvati.push(conserva(path('selezione.json'),scelta))
    if(i===3) salvati.push(conserva('finalisti.json',vincitori))
    congela('registra partite e selezione di '+nome+(i===3?' e congela i finalisti':''),salvati)
    console.log('Selezione',nome,JSON.stringify(vincitori))
    for(const g of giochi) {
      for(const q of g.replies) viste.add(keys(q.fen).orbit)
      viste.add(keys(g.final).orbit)
    }
  }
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
      console.log('Parziale salvato. Ripresa con node ricerca/auto08/avvia.mjs. Al limite occorre nuova autorizzazione e suffisso riprendi.')
    }
  } catch(e) {
    tempo.chiudi('errore')
    throw e
  } finally {clearInterval(battito)}
}

const rilascia=offline?null:await blocca(area)
try { await avvia() } finally { if(rilascia) await rilascia() }
