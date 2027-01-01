import assert from 'node:assert/strict'
import { join } from 'node:path'
import { hash, sha, json } from '../pilota/archivio.mjs'
import { leggiModello, firma } from './politiche.mjs'

const percorsi=['E','R']
const riferisci=(percorso,sha256)=>({percorso,sha256})
export const fileModello=id=>'modelli/'+id+'.txt'
export function descrivi(p) {
  const {testo,...dati}=p
  assert.equal(sha(testo),p.sha256)
  return {...dati,percorso:fileModello(p.id)}
}

// Le discendenze delle mutazioni e i vincitori delle
// tre classifiche sono distinti. In R la prima risale direttamente ad A.
export function esporta(piano,impronta,politiche,scelte) {
  assert.deepEqual(scelte.map(x=>x.generazione),[1,2,3])
  assert.equal(Object.keys(politiche).length,21)
  const v=piano.eseguibili, finalisti={}
  for(const ramo of percorsi) {
    const percorso=scelte.map(s=>{
      const r=(s.classifiche.G??s.classifiche[ramo])[0]
      assert.equal(r.id,s.vincitori[ramo])
      assert.equal(r.n,piano.partitePerModello)
      assert.equal(r.sha256,politiche[r.id].sha256)
      return {generazione:s.generazione,id:r.id,sha256:r.sha256,punti:r.punti,partite:r.n,
        selezione:'G'+s.generazione+'/selezione.json',sha256Selezione:sha(json(s))}
    })
    const id=percorso.at(-1).id, genealogia=[]
    let k=id
    while(k!==null) {
      assert(!genealogia.some(p=>p.id===k))
      const p=descrivi(politiche[k])
      assert.equal(k,p.id)
      genealogia.unshift(p)
      k=p.genitore
    }
    assert.equal(genealogia[0].id,'A')
    if(ramo==='R') assert.equal(genealogia.length,2)
    finalisti[ramo]={...descrivi(politiche[id]),percorsoSelezione:percorso,genealogia}
  }
  return {schema:'andrea.auto11.finalisti',versione:1,stato:'completo',
    ambito:piano.collaudo?'collaudo sintetico':'sviluppo',generazioni:3,
    partite:scelte.reduce((s,x)=>s+x.partite,0),piano:riferisci('piano.json',impronta),semi:piano.semi,
    formato:'ANDREA03 20 16 6 32',A:descrivi(politiche.A),
    C:{modalita:'PVS',quota:piano.quota,pesi:riferisci('C.pesi',v.pesi),eseguibile:v.C},
    motore:{eseguibile:'motore.exe',sha256:v.politica,opzione:'--allocate',base:v.base},
    ingressi:{percorso:'input.json.gz',ordine:'x poi fascia 0,1,2,3',codifica:'un byte per azione'},
    finalisti}
}

export function verificaExport(out,doc,input) {
  assert.equal(doc.schema,'andrea.auto11.finalisti')
  assert.equal(doc.versione,1)
  assert.equal(doc.stato,'completo')
  assert.deepEqual(Object.keys(doc.finalisti).sort(),percorsi)
  for(const p of [doc.piano,doc.C.pesi,doc.ingressi,doc.A]) assert.equal(hash(join(out,p.percorso)),p.sha256)
  for(const k of percorsi) {
    const f=doc.finalisti[k]
    assert.equal(f.id,f.percorsoSelezione.at(-1).id)
    assert.equal(f.id,f.genealogia.at(-1).id)
    for(const s of f.percorsoSelezione) assert.equal(hash(join(out,s.selezione)),s.sha256Selezione)
    for(const m of [...f.genealogia,f]) {
      const file=join(out,m.percorso)
      assert.equal(hash(file),m.sha256)
      assert.equal(firma(leggiModello(file),input).firma,m.firma)
    }
  }
}
