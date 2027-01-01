import assert from 'node:assert/strict'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { hash, sha, root, json, leggi } from '../pilota/archivio.mjs'
import { motore } from '../auto03/ricerca.mjs'
import { configurazione, calendarioBase } from '../auto11/protocollo.mjs'
import { sintetici, studio, iniziale, proponi } from '../auto11/politiche.mjs'
import { descrivi, esporta } from '../auto11/finalisti.mjs'
import { gruppi, programma, seleziona } from '../auto11/selezione.mjs'

// Risoluzione confinata alla cartella fisica del manifesto. Anche un percorso
// con sintassi relativa può uscire tramite un collegamento o una giunzione.
function archivio(file) {
  const base=dirname(realpathSync.native(resolve(file)))
  function apri(nome,cartella=false) {
    assert(typeof nome==='string' && nome.split('/').every(k=>/^[\w.-]+$/.test(k) && !k.endsWith('.')),
      'Percorso non relativo o non canonico')
    const percorso=realpathSync.native(join(base,nome)), s=relative(base,percorso)
    assert(s && s!=='..' && !s.startsWith('..'+sep) && !isAbsolute(s),'Percorso esterno al manifesto')
    const info=statSync(percorso)
    assert(cartella?info.isDirectory():info.isFile())
    return percorso
  }
  function verifica({percorso,sha256}) {
    const p=apri(percorso)
    assert.equal(hash(p),sha256,'Impronta diversa per '+percorso)
    return p
  }
  const testo=n=>gunzipSync(readFileSync(apri(n))).toString('utf8')
  return {apri,verifica,leggi:n=>leggi(apri(n)),testo,righe:n=>testo(n).trimEnd().split('\n')}
}

function verificaMotore(doc,piano,arch,offline) {
  // Gli eseguibili sono quelli locali del banco. Non si esegue codice
  // proveniente dal manifesto, neppure per risolvere percorsi.
  const riferimento=join(root,'runs/AUTO-10/piano.json')
  assert.equal(hash(riferimento),'66649034e641f1161a11588775d3a5c365205fd421c833f44679be47c2f182eb')
  const v=leggi(riferimento).eseguibili
  assert.deepEqual(piano.eseguibili,{...v,modello:doc.A.sha256})
  assert.equal(hash(motore('C').args[1]),v.pesi)
  assert.equal(doc.C.pesi.sha256,v.pesi)
  arch.verifica(doc.C.pesi)
  if(!offline) {
    assert.equal(hash(motore('A').exe),v.politica)
    assert.equal(hash(motore('C').exe),v.C)
  }
}

function popolazione(arch,nome,elenco,piano,politiche,input) {
  // Rigeneriamo le proposte e gli scarti con il genitore ricavato dai
  // vincitori ricalcolati. Controlliamo anche le firme di tutti i concorrenti.
  const attesa=elenco.map(gruppo=>{
    const {ramo,genitore,uscente,nuove}=gruppo
    const seme=piano.semi.mutazioni[ramo+nome[1]]
    const escludi=uscente?[politiche.A,politiche[uscente]]:[politiche.A]
    const {proposte,scarti}=proponi({genitore:politiche[genitore],seme,input,ids:nuove,escludi})
    for(const p of proposte) {
      arch.verifica(descrivi(p))
      politiche[p.id]=p
    }
    return {...gruppo,seme,proposte:proposte.map(descrivi),scarti}
  })
  assert.deepEqual(arch.leggi(nome+'/popolazione.json'),attesa,'Mutazioni o genitori incoerenti in '+nome)
}

// Leggiamo un lotto alla volta. I risultati provengono dai registri UCI,
// verificati contro le chiusure della coda e il PGN, mai dalla classifica.
function registri(arch,nome,calendario,impronta,eseguibili,firme) {
  const dir=nome+'/uci/'
  const lotti=calendario.filter((_,i)=>!(i%32)).map(r=>String(r.id).padStart(4,'0')+'.jsonl.gz')
  assert.deepEqual(readdirSync(arch.apri(nome+'/uci',true)).sort(),lotti,'Lotti incompleti in '+nome)
  const chiusure=new Map()
  for(const s of arch.righe(nome+'/eventi.jsonl.gz')) {
    const e=JSON.parse(s)
    if(e.tipo!=='chiusura') continue
    assert(!chiusure.has(e.id),'Chiusura duplicata')
    chiusure.set(e.id,e.digest)
  }
  assert.equal(chiusure.size,calendario.length)
  const pgn=[],partite=[],digestCalendario=sha(JSON.stringify(calendario))
  const candidati=[...new Set(calendario.map(r=>r.chi)),'A','C']
  const modelli=Object.fromEntries(candidati.map(k=>[k,k==='C'?null:firme[k]]))
  const binari=Object.fromEntries(candidati.map(k=>[k,k==='C'?eseguibili.C:eseguibili.politica]))
  for(const lotto of lotti) {
    const righe=arch.righe(dir+lotto)
    assert.equal(righe.length,Math.min(32,calendario.length-partite.length),'Partita mancante in '+nome)
    for(const s of righe) {
      const g=JSON.parse(s)
      assert.equal(g.id,partite.length+1)
      assert.equal(sha(s),chiusure.get(g.id),'Digest della chiusura incoerente')
      assert.equal(g.impronta,impronta)
      assert.equal(g.calendario,digestCalendario)
      assert.equal(g.pesi,eseguibili.pesi)
      assert.deepEqual(g.modello,modelli)
      assert.deepEqual(g.eseguibili,binari)
      assert(g.replies.length && g.replies.length===g.tempi.length)
      assert(g.pgn.includes('[Result "'+g.result+'"]') && g.pgn.trimEnd().endsWith(g.result))
      pgn.push(g.pgn)
      partite.push(g)
    }
  }
  assert.equal(sha(arch.testo(nome+'/partite.pgn.gz')),sha(pgn.join('\n\n')+'\n'))
  return partite
}

export function importa(file,{offline=false,attese=null,collaudo=false}={}) {
  assert(!(attese && collaudo),'Il campione sintetico è riservato ai test')
  const raw=readFileSync(file),sha256=sha(raw)
  if(attese) assert.equal(sha256,attese.sha256,'Manifesto inatteso')
  const doc=JSON.parse(raw),arch=archivio(file)
  assert.equal(doc.schema,'andrea.auto11.finalisti')
  assert.equal(doc.versione,1)
  assert.equal(doc.stato,'completo')
  assert.equal(doc.ambito,collaudo?'collaudo sintetico':'sviluppo')
  assert.equal(doc.generazioni,3)
  const piano=leggi(arch.verifica(doc.piano)),impronta=doc.piano.sha256
  const regole=configurazione(piano.config)
  if(collaudo) Object.assign(regole,{partitePerModello:4,radici:1,riserve:0})
  assert.equal(piano.collaudo,collaudo)
  for(const [k,v] of Object.entries(regole)) assert.deepEqual(piano[k],v,k)
  verificaMotore(doc,piano,arch,offline)
  const esito=arch.leggi('esito.json')
  assert(esito.completo===true && esito.stato==='ciclo completo' && esito.testFinale===false)
  assert.equal(esito.impronta,impronta)
  assert.equal(esito.totali.anomalie,0)
  assert.equal(esito.generazioni.length,3)
  if(!collaudo) {
    const tempi=arch.leggi('tempi.json')
    assert(tempi.stato==='conclusa' && tempi.impronta===impronta && tempi.ms<=tempi.limiteMs)
  }
  const input=JSON.parse(gunzipSync(readFileSync(arch.verifica(doc.ingressi))))
  assert.deepEqual(input,collaudo?sintetici():studio(),'Ingressi diversi dal campione di studio')
  const percorsi={A:arch.verifica(doc.A)}
  const politiche={A:iniziale(percorsi.A,input)}
  assert.deepEqual(doc.A,descrivi(politiche.A))
  const aperture=arch.leggi('aperture.json')
  assert.deepEqual(aperture.generazioni.map(g=>g.generazione),[1,2,3])
  assert.deepEqual(arch.leggi('calendario.json'),calendarioBase(aperture))
  const scelte=[]
  let g3
  for(const {generazione:g,radici,riserve} of aperture.generazioni) {
    assert.equal(radici.length,piano.radici)
    assert.equal(riserve.length,piano.riserve)
    const nome='G'+g, elenco=gruppi(g,scelte.at(-1)?.vincitori)
    popolazione(arch,nome,elenco,piano,politiche,input)
    const firme=Object.fromEntries(Object.values(politiche).map(p=>[p.id,p.sha256]))
    const calendario=programma(g,radici,elenco,firme)
    assert.deepEqual(arch.leggi(nome+'/calendario.json'),calendario)
    const partite=registri(arch,nome,calendario,impronta,piano.eseguibili,firme)
    const s=seleziona(g,radici,elenco,firme,partite,piano.semi.spareggio)
    assert.deepEqual(arch.leggi(nome+'/selezione.json'),s,'Classifica incoerente in '+nome)
    const r=esito.generazioni[g-1]
    for(const campo of ['generazione','vincitori','partite','condivise']) assert.deepEqual(s[campo],r[campo])
    assert.equal(r.anomalie,0)
    scelte.push(s)
    if(g===3) {
      const fonti=new Set(Object.values(s.vincitori).map(id=>s.fonti[id]))
      g3=partite.filter(p=>fonti.has(p.chi))
      assert.equal(g3.length,fonti.size*piano.partitePerModello)
    }
  }
  assert.deepEqual(esito.vincitori,scelte[2].vincitori)
  assert.equal(esito.totali.partite,doc.partite)
  assert.equal(esito.totali.condivise,scelte.reduce((s,r)=>s+r.condivise,0))
  const rigenerato=esporta(piano,impronta,politiche,scelte)
  Object.assign(rigenerato.ingressi,{sha256:doc.ingressi.sha256,numero:input.length})
  assert.deepEqual(doc,rigenerato,'Esportazione incoerente con genitori, firme o vincitori')
  const finalisti={}
  for(const ramo of ['E','R']) {
    const f=doc.finalisti[ramo]
    percorsi[ramo]=arch.verifica(f)
    for(const s of f.percorsoSelezione) arch.verifica({percorso:s.selezione,sha256:s.sha256Selezione})
    const genealogia=f.genealogia.map(p=>p.id)
    if(attese) assert.deepEqual(genealogia,attese.genealogie[ramo])
    finalisti[ramo]={id:f.id,sha256:f.sha256,firma:f.firma,genealogia,
      vincitori:f.percorsoSelezione.map(p=>p.id),fonte:scelte[2].fonti[f.id]}
  }
  const coincidenti=finalisti.E.sha256===finalisti.R.sha256
  assert.equal(coincidenti,finalisti.E.fonte===finalisti.R.fonte)
  const rapporto={sha256,schema:doc.schema,versione:doc.versione,ambito:doc.ambito,
    piano:impronta,partite:doc.partite,motore:doc.motore,pesi:doc.C.pesi.sha256,
    A:{sha256:doc.A.sha256,firma:doc.A.firma},coincidenti,finalisti,scelte}
  return {rapporto,percorsi,g3}
}

if(import.meta.main) {
  assert(process.argv.length===3 || (process.argv.length===4 && process.argv[3]==='--offline'),
    'Uso node ricerca/auto12/importa.mjs percorso/finalisti.json [--offline]')
  process.stdout.write(json(importa(process.argv[2],{offline:process.argv[3]==='--offline'}).rapporto))
}
