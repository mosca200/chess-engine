import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dirname, isAbsolute, join } from 'node:path'
import { mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { gunzipSync, gzipSync } from 'node:zlib'
import { hash, sha, root, json, leggi } from '../pilota/archivio.mjs'
import { configurazione, calendarioBase } from '../auto11/protocollo.mjs'
import { sintetici, iniziale, proponi } from '../auto11/politiche.mjs'
import { descrivi, esporta } from '../auto11/finalisti.mjs'
import { gruppi, programma, seleziona } from '../auto11/selezione.mjs'
import { importa } from './importa.mjs'

const opzioni={offline:true,collaudo:true}
const pacchetto=righe=>gzipSync(righe.map(g=>JSON.stringify(g)+'\n').join(''))

// Esportazione v1 in una cartella temporanea diversa per ciascun test.
// Mutazioni reali sui 256 ingressi sintetici, esiti fittizi e nessun processo UCI.
function campione(t,comune=false) {
  const temp=mkdtempDisposableSync(join(tmpdir(),'auto12-importa-'))
  t.after(()=>temp.remove())
  const file=nome=>join(temp.path,nome)
  function salva(nome,x) {
    mkdirSync(dirname(file(nome)),{recursive:true})
    writeFileSync(file(nome),Buffer.isBuffer(x)||typeof x==='string'?x:json(x))
  }
  const config={versione:1,seme:11991,semeAperture:113,iniziale:'runs/AUTO-03/modello.txt'}
  const v=leggi(join(root,'runs/AUTO-10/piano.json')).eseguibili
  const piano={...configurazione(config),eseguibili:v,collaudo:true,partitePerModello:4,radici:1,riserve:0}
  salva('piano.json',piano)
  const impronta=hash(file('piano.json'))
  const aperture={generazioni:[1,2,3].map(generazione=>({generazione,
    radici:[{famiglia:'sintetica',fen:'sintetica'+generazione,mosse:['e2e4']}],riserve:[]}))}
  salva('aperture.json',aperture)
  salva('calendario.json',calendarioBase(aperture))
  const input=sintetici(),a=iniziale(join(root,config.iniziale),input)
  salva('modelli/A.txt',a.testo)
  salva('C.pesi',readFileSync(join(root,'runs/P03-01/C.pesi')))
  salva('input.json.gz',gzipSync(JSON.stringify(input)))
  const politiche={A:a},scelte=[],generazioni=[]
  for(const {generazione:g,radici} of aperture.generazioni) {
    const dir='G'+g+'/',elenco=gruppi(g,scelte.at(-1)?.vincitori),popolazione=[]
    for(const gruppo of elenco) {
      const {ramo,genitore,uscente,nuove}=gruppo,seme=piano.semi.mutazioni[ramo+g]
      const escludi=uscente?[a,politiche[uscente]]:[a]
      const {proposte,scarti}=proponi({genitore:politiche[genitore],seme,input,ids:nuove,escludi})
      popolazione.push({...gruppo,seme,proposte:proposte.map(descrivi),scarti})
      for(const p of proposte) {
        politiche[p.id]=p
        salva('modelli/'+p.id+'.txt',p.testo)
      }
    }
    salva(dir+'popolazione.json',popolazione)
    const firme=Object.fromEntries(Object.values(politiche).map(p=>[p.id,p.sha256]))
    const calendario=programma(g,radici,elenco,firme)
    salva(dir+'calendario.json',calendario)
    const ids=[...new Set(calendario.map(r=>r.chi)),'A','C']
    const modello=Object.fromEntries(ids.map(k=>[k,k==='C'?null:firme[k]]))
    const eseguibili=Object.fromEntries(ids.map(k=>[k,k==='C'?v.C:v.politica]))
    const primi=g===1||comune?['G11']:['E'+g+'1','R'+g+'1']
    const partite=calendario.map(r=>{
      const result=primi.includes(r.chi)?(r.bianco===r.chi?'1-0':'0-1'):'1/2-1/2'
      return {...r,impronta,calendario:sha(JSON.stringify(calendario)),pesi:v.pesi,modello,eseguibili,
        replies:[{}],tempi:[[]],result,pgn:'[Result "'+result+'"]\n\n'+result}
    })
    for(let i=0;i<partite.length;i+=32)
      salva(dir+'uci/'+String(i+1).padStart(4,'0')+'.jsonl.gz',pacchetto(partite.slice(i,i+32)))
    const eventi=partite.map(r=>({id:r.id,tipo:'chiusura',digest:sha(JSON.stringify(r))}))
    salva(dir+'eventi.jsonl.gz',pacchetto(eventi))
    salva(dir+'partite.pgn.gz',gzipSync(partite.map(g=>g.pgn).join('\n\n')+'\n'))
    const s=seleziona(g,radici,elenco,firme,partite,piano.semi.spareggio)
    scelte.push(s)
    salva(dir+'selezione.json',s)
    generazioni.push({generazione:g,vincitori:s.vincitori,partite:s.partite,condivise:s.condivise,anomalie:0})
  }
  const doc=esporta(piano,impronta,politiche,scelte)
  Object.assign(doc.ingressi,{sha256:hash(file('input.json.gz')),numero:input.length})
  salva('finalisti.json',doc)
  const totali={anomalie:0,partite:doc.partite,condivise:scelte.reduce((s,r)=>s+r.condivise,0)}
  salva('esito.json',{impronta,completo:true,stato:'ciclo completo',testFinale:false,generazioni,
    totali,vincitori:scelte.at(-1).vincitori})
  return {file,salva,manifesto:file('finalisti.json')}
}

test('Nuovo manifesto v1, classifiche e genealogie distinte dal percorso di selezione',t=>{
  const {manifesto}=campione(t)
  const {rapporto:r,percorsi,g3}=importa(manifesto,opzioni)
  assert.equal(r.sha256,hash(manifesto))
  assert.equal(r.coincidenti,false)
  assert.deepEqual(r.finalisti.E.genealogia,['A','G11','E21','E31'])
  assert.deepEqual(r.finalisti.R.genealogia,['A','R31'])
  assert.deepEqual(r.finalisti.R.vincitori,['G11','R21','R31'])
  assert.deepEqual(r.scelte.map(s=>s.partite),[16,36,40])
  for(const [k,p] of Object.entries(percorsi)) {
    assert(isAbsolute(p))
    assert.equal(hash(p),(k==='A'?r.A:r.finalisti[k]).sha256)
    assert(!json(r).includes(JSON.stringify(p)))
  }
  assert.deepEqual(g3.map(g=>g.chi),[...Array(4).fill('E31'),...Array(4).fill('R31')])
  assert.throws(()=>importa(manifesto,{offline:true}),/sviluppo/)
  assert.throws(()=>importa(manifesto,{attese:{sha256:sha('altro')}}),/Manifesto inatteso/)
})

test('Un solo modello e una sola serie G3 quando i due vincitori coincidono',t=>{
  const {manifesto}=campione(t,true)
  const {rapporto:r,g3}=importa(manifesto,opzioni)
  assert.equal(r.coincidenti,true)
  assert.deepEqual(r.finalisti.E,r.finalisti.R)
  assert.equal(r.finalisti.R.fonte,'G11')
  assert.deepEqual(g3.map(g=>g.chi),Array(4).fill('G11'))
  assert.deepEqual(r.scelte.map(s=>s.partite),[16,36,36])
})

test('Rifiuto di esportazioni incomplete e di alterazioni nei documenti, nei modelli e nei lotti',t=>{
  const {file,salva,manifesto}=campione(t)
  function rifiuta(nome,altera,errore) {
    const prima=readFileSync(file(nome))
    try {
      salva(nome,altera(prima))
      assert.throws(()=>importa(manifesto,opzioni),errore,nome)
    } finally {salva(nome,prima)}
  }
  function documento(modifica,errore) {
    rifiuta('finalisti.json',b=>{const d=JSON.parse(b);modifica(d);return d},errore)
  }
  documento(d=>d.versione=2)
  documento(d=>d.stato='parziale')
  for(const s of ['../piano.json','/piano.json','C:/piano.json','..\\piano.json','piano.json:altro'])
    documento(d=>d.piano.percorso=s,/Percorso/)
  documento(d=>d.motore.sha256=sha('inatteso'),/Esportazione/)
  documento(d=>d.finalisti.E.firma=sha('diversa'),/Esportazione/)
  documento(d=>d.finalisti.R.genealogia.pop(),/Esportazione/)
  rifiuta('modelli/G11.txt',b=>b+'\n',/Impronta/)
  rifiuta('G1/selezione.json',b=>{
    const d=JSON.parse(b)
    d.classifiche.G[0].punti--
    return d
  },/Classifica/)
  rifiuta('G2/uci/0001.jsonl.gz',b=>{
    const righe=gunzipSync(b).toString().trimEnd().split('\n').map(s=>JSON.parse(s))
    righe[0].result='0-1'
    return pacchetto(righe)
  },/Digest/)
  rifiuta('G3/uci/0033.jsonl.gz',()=>pacchetto([{}]),/Partita mancante/)
})
