import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { blocca } from '../pilota/archivio.mjs'
import { root, json, leggi, hash, sha, controlloPersonale } from '../auto01/comune.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { orologio } from '../auto07/tempo.mjs'
import { out as ufficiale, ramo, git, verifica, registra, manifesto } from './piano.mjs'
import { genera } from './aperture.mjs'
import { configurazione } from './protocollo.mjs'
import { studio } from './politiche.mjs'
import { ciclo, pubblica } from './ciclo.mjs'

const args=process.argv.slice(2)
const comando=args[0] && args[0]!=='--config'?args.shift():'avvia'
assert(['avvia','verifica','riprendi'].includes(comando))
const offline=comando==='verifica', esterno=args.length>0
if(esterno) assert(args.length===2 && args[0]==='--config')
const base=leggi(join(root,'auto11/config.json'))
const config=esterno?leggi(resolve(args[1])):base
const protocollo=configurazione(config)
if(esterno) assert.notDeepEqual(config,base,'La configurazione ufficiale ha già una propria sessione')
const nome=esterno?'EV-'+sha(json([config.iniziale,config.seme,config.semeAperture])).slice(0,20):'AUTO-11'
const out=esterno?join(root,'runs',nome):ufficiale
const area=join(tmpdir(),'Andrea-'+nome+'-v1','sessione')
const file=n=>join(out,n)
const storico=leggi(join(root,'runs/AUTO-10/piano.json')).eseguibili

// Il profilo esterno usa lo stesso ciclo con un modello iniziale e semi
// forniti dal chiamante. Non crea commit e non tocca la prova ufficiale.
function pianoEsterno() {
  const eseguibili={...storico,modello:hash(join(root,config.iniziale))}
  const piano={...protocollo,eseguibili,collaudo:false}
  sigilla(file('piano.json'),json(piano),offline)
}
function controlla() {
  if(!offline) controlloPersonale()
  assert.equal(hash(join(root,'runs/P03-01/C.pesi')),storico.pesi)
  if(!offline) for(const [k,s] of [['C',storico.C],['motore',storico.politica]])
    assert.equal(hash(join(root,'build',k+'.exe')),s)
}

async function esegui(tempo,impronta) {
  tempo.fase('Provenienza e segnali di studio')
  if(!esterno) {
    if(!offline) {
      ramo()
      for(const f of ['piano.json','aperture.json','calendario.json'])
        assert(git('ls-tree','HEAD','--','ricerca/runs/AUTO-11/'+f))
      assert.equal(git('diff','--name-only','HEAD','--','ricerca/auto11','ricerca/runs/AUTO-11/piano.json'),'')
    }
    assert.equal(verifica(offline),impronta)
  }
  controlla()
  const piano=leggi(file('piano.json'))
  const aperture=genera(piano.semi.aperture)
  const input=studio()
  console.log('Ingressi',input.length,'radici',aperture.generazioni.map(g=>g.radici.length))
  const risultato=await ciclo({out,area,piano,aperture,input,offline,tempo,controlla,
    congela:esterno||offline?undefined:registra})
  if(risultato && !esterno) assert.equal(verifica(offline),impronta)
  return risultato
}

async function avvia() {
  if(esterno) pianoEsterno()
  else if(existsSync(file('SHA256SUMS'))) manifesto()
  const impronta=hash(file('piano.json'))
  console.log('Archivio runs/'+nome,'piano',impronta)
  if(offline) {
    const t=leggi(file('tempi.json'))
    assert.equal(t.impronta,impronta)
    assert.equal(t.stato,'conclusa')
    assert.equal(t.avvii[0].prima,0)
    assert.equal(t.fasi.reduce((s,f)=>s+f.ms,0),t.ms)
    assert(t.ms<=t.limiteMs && t.limiteMs===7200000)
    const risultato=await esegui({fase:console.log},impronta)
    pubblica(out,risultato,true)
    console.log('Ricalcolo offline conforme',risultato.esito.totali,risultato.esito.vincitori)
    return
  }
  if(existsSync(file('finalisti.json'))) {
    assert.equal(leggi(file('finalisti.json')).piano.sha256,impronta)
    return console.log('Ciclo già concluso',leggi(file('esito.json')).vincitori)
  }
  if(existsSync(file('diagnosi.json'))) throw Error('Filtro esaurito, vedere diagnosi.json')
  const t=orologio({area,out,impronta,comando})
  process.on('SIGINT',t.pausa)
  process.on('SIGTERM',t.pausa)
  const battito=setInterval(t.salva,5000)
  try {
    const risultato=await esegui({...t,progresso:p=>{
      if(p.concluse%32===0 || !p.attive) t.progresso(p)
    }},impronta)
    if(risultato && !t.fermo(1000)) {
      pubblica(out,risultato)
      t.chiudi('conclusa')
      console.log('Ciclo completo',risultato.esito.totali,risultato.esito.vincitori)
    } else {
      t.chiudi('pausa')
      console.log('Parziale salvato. Ripetere lo stesso comando. Al limite serve una nuova autorizzazione e il suffisso riprendi.')
    }
  } catch(e) {
    if(e.code==='ESAURITO') sigilla(file('diagnosi.json'),json({impronta,...e.diagnosi}),false)
    t.chiudi('errore')
    throw e
  } finally {clearInterval(battito)}
}

const rilascia=offline?null:await blocca(area)
try { await avvia() } finally { if(rilascia) await rilascia() }
