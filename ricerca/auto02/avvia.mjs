import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join,resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { blocca, atomico, invariato, json, leggi, ora, sha, hash } from '../pilota/archivio.mjs'
import { bytes, modello, controlloPersonale } from '../auto01/comune.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { out, verifica, manifesto } from './piano.mjs'
import { sviluppo, campiona } from './campione.mjs'
import { serie, sintesi, margine } from './serie.mjs'
import { addestra } from './modello.mjs'
import { genera } from './aperture.mjs'
import { gioca, rileggi, esportaPausa } from './partite.mjs'
import { misura, risposteCosto } from './costo.mjs'
import { esito } from './statistiche.mjs'

const comando=process.argv[2]??'avvia'
assert(['avvia','riprendi','verifica'].includes(comando) && process.argv.length<=3)
const offline=comando==='verifica'
const area=resolve(process.env.ANDREA_AUTO02_HOME??join(tmpdir(),'Andrea-AUTO-02-v1'),'sessione')
const python=process.env.ANDREA_AUTO02_PYTHON??join(tmpdir(),'Andrea-AUTO-01-v1/cuda/Scripts/python.exe')
const file=n=>join(out,n)
const impronta=verifica(offline)
const conserva=(n,x)=>invariato(file(n),n.endsWith('.gz')?bytes(x):json(x),offline)
const cronologia=file('tempi.json'), stato=join(area,'progresso.json')
let stop=false, avvio, limite, tempo, corrente, prima, aggiornato
process.on('SIGINT',()=>{ stop=true })
process.on('SIGTERM',()=>{ stop=true })

const usati=()=>prima+Math.round(performance.now()-avvio)
const fermo=(riserva=10000)=>!offline && (stop ||= usati()>=limite-riserva || existsSync(join(area,'ARRESTA')))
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
  const azioni=righe.flatMap(r=>r.azioni)
  if (!offline && !existsSync(file('parita.json'))) {
    const input=azioni.map(z=>z.x.join(' ')).join('\n')+'\n'
    const s=execFileSync(modello('spento').exe,['--predict',file('modello.txt')],
      {windowsHide:true,encoding:'utf8',input}).trimEnd().split(/\r?\n/)
    assert.equal(s.length,azioni.length)
    const b=Buffer.alloc(8*s.length)
    s.forEach((v,i)=>b.writeBigInt64LE(BigInt(v),8*i))
    assert.equal(sha(b),t.parita.sha256)
  }
  conserva('parita.json',{...t.parita,modello:t.sha256,cpp:leggi(file('piano.json')).eseguibili.selettore})
}

async function esegui() {
  const ctx={area,out,impronta,offline,fermo,mostra}
  if (fermo()) return
  const storie=sviluppo(fermo)
  if (!storie) return
  const dev=campiona(storie,false,[],fermo)
  if (!dev) return
  const {righe,validazione,famiglie}=dev
  conserva('sviluppo/campione.json.gz',{righe,validazione,famiglie})
  fase('Sviluppo e rianalisi')
  if (!offline) controlloPersonale()
  const risultati=await serie({...ctx,nome:'sviluppo',righe})
  if (!risultati || fermo()) return
  conserva('sviluppo/confronti.json.gz',risultati)
  fase('Verifica del margine')
  const gate=margine(risultati)
  conserva('margine.json',gate)
  conserva('sviluppo/sintesi.json',{n:righe.length,validazione,famiglie,
    azioni:[0,1,2].map(i=>sintesi(risultati,i))})
  console.log('Margine per 100',gate.margine100,'addestrare',gate.addestrare)
  if (!gate.addestrare) return {fase:'arresto prima del modello',impronta,gate,provaFinale:false}
  if (fermo(30000)) return
  fase('Apprendimento, validazione e parità')
  if (!offline) controlloPersonale()
  const t=addestra({righe:risultati,python,out,area,offline})
  parita(risultati,t)
  const model=t.modello, fisso=t.controllo
  conserva('congelamento.json',{impronta,modello:t.sha256,controllo:fisso,soglia:t.soglia,
    training:hash(file('training.json')),parita:hash(file('parita.json'))})
  if (fermo(120000)) return
  fase('Calendario ed esclusioni')
  const extra=risultati.flatMap(r=>Object.values(r.figli).flatMap(f=>[f.fen,f.seguito].filter(Boolean)))
  const {calendario,separazione}=genera(extra)
  conserva('calendario.json',calendario)
  conserva('separazione.json',separazione)
  if (fermo()) return
  fase('192 partite C contro C')
  if (!offline) controlloPersonale()
  const cfg={...ctx,calendario}
  const games=offline?rileggi(cfg):await gioca({...cfg,modello:modello('C')})
  if (!games || fermo()) return
  fase('Campionamento finale')
  const escluse=dev.storiche.union(new Set(extra.map(f=>keys(f).orbit)))
  const prova=campiona(games,true,escluse,fermo)
  if (!prova) return
  assert(!prova.famiglie.some(f=>famiglie.includes(f)))
  conserva('finale/campione.json.gz',{famiglie:prova.famiglie,righe:prova.righe})
  fase('Costo isolato')
  const parametri={...ctx,righe:prova.righe,model,fisso}
  const costo=await misura(parametri)
  if (!costo || fermo()) return
  fase('Verifica appaiata e rianalisi')
  if (!offline) controlloPersonale()
  const finale=await serie({...parametri,nome:'finale',costi:risposteCosto(out)})
  if (!finale || fermo()) return
  fase('Ricampionamento e controlli')
  conserva('finale/confronti.json.gz',finale)
  conserva('finale/sintesi.json',{attivo:sintesi(finale,0),fisso:sintesi(finale,1)})
  assert.equal(hash(file('modello.txt')),t.sha256)
  const v=esito(finale,costo.rapporto)
  assert.equal(verifica(offline),impronta)
  return {fase:'verifica completa',impronta,provaFinale:true,modello:t.sha256,controllo:fisso,...v}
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
  if (tempo.stato==='limite') {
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
      console.log(ora(),risultato.fase,'ms',tempo.ms,'promettente',risultato.promettente??'non valutato')
    } else {
      tempo.stato=usati()>=limite-120000?'limite':'pausa'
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
