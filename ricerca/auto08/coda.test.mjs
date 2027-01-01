import assert from 'node:assert/strict'
import { mkdtempDisposableSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { startBoard } from '../banco/partite.mjs'
import { scrivi, pacchetto } from '../auto06/archivio.mjs'
import { distribuisci, digest } from '../auto01/coda.mjs'
import { coda, simultaneita } from './coda.mjs'
import { esegui, nuovo, ricostruisci, indicizza } from './turni.mjs'
import { verifica, leggiPartite, recupero, esportaPausa, ripristina } from './partite.mjs'

test('dodici partite, salvataggio prima della chiusura, ripresa in altra cartella e dodici riusi',async()=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto08-coda-'))
  try {
    const area=join(tmp.path,'prima'), out=join(tmp.path,'archivio'), dir=join(tmp.path,'dopo')
    const mosse=['f2f3','e7e5','g2g4'], fen=startBoard(mosse).fen()
    const piano=Array.from({length:24},(_,i)=>({id:i+1,bianco:'B',nero:'N'+(i%12),mosse,fen}))
    const ctx={numero:24,calendario:digest(piano),impronta:digest(1),eseguibili:{C:digest(2),A:digest(3)},
      pesi:digest(4),modello:digest(5),strategie:{B:'C',...Object.fromEntries(piano.map(g=>[g.nero,g.nero]))}}
    const pid=Array.from({length:12},(_,i)=>({A:{pid:2*i+1,avvioUTC:'2025-01-01'},C:{pid:2*i+2,avvioUTC:'2025-01-01'}}))
    const iniziale=coda(piano), regole={decidi:async()=>'C',verifica:()=>'C'}
    const salva=(file,dati)=>scrivi(join(area,file),pacchetto(dati))
    iniziale.avvia(pid)
    salva('stato.json.gz',{contesto:ctx,eventi:iniziale.eventi})
    const partite=new Map(), cache=new Map()
    let richieste=0
    async function turno(id,i,sessione,indice) {
      const r=piano[id-1], g=nuovo(r,i,ctx), sent=[]
      const C={sent,invio:()=>1,search:async q=>{
        richieste++
        sent.push([...q.options,q.position,'isready'].join('\n'),q.go,'isready')
        return {ns:9,lines:['info depth 1 score cp -31 nodes 65536 time 1 pv d8h4',
          'info string total nodes 262144 qnodes 0 time 5 tthits 0 ttbytes 125829120 peakbytes 0 mode PVS probes 0 researches 0 evaluations 1 decisions 1 open 0 questions 0 interrupted 0',
          'bestmove d8h4']}
      }}
      return esegui(g,ricostruisci(g,r,ctx,regole),{C},sessione,()=>10,()=>{},()=>false,indice)
    }
    for(let i=1;i<=12;i++) {
      const g=await turno(i,i,1,cache)
      partite.set(i,g)
      const nome='id/'+String(i).padStart(4,'0')+'.json.gz'
      salva(i===12?nome+'.tmp':nome,g)
    }
    const a=recupero(area,piano,ctx,regole,()=>false)
    assert.equal(a.x.concluse(),12)
    salva('stato.json.gz',{contesto:ctx,eventi:a.x.eventi})
    assert.equal(esportaPausa({area,out}).turni,12)
    ripristina(dir,out,ctx)
    const b=recupero(dir,piano,ctx,regole,()=>false), indice=indicizza(b.partite)
    assert.deepEqual(b.partite,partite)
    b.x.avvia(pid)
    await distribuisci(b.x,async(i,id)=>{
      const g=await turno(id,i,2,indice)
      b.partite.set(id,g)
      return g
    },()=>{},()=>false)
    assert.equal(richieste,12)
    const sim=simultaneita(piano,b.x.eventi,b.partite,ctx)
    assert.equal(sim.massimoRicerche,12)
    assert.equal(sim.riusi,12)
    assert.equal(sim.recuperi,12)
    const giochi=verifica(out,piano,ctx,b.x.eventi,b.partite,false,()=>false,regole)
    const lette=new Map(leggiPartite(out).map(g=>[g.id,g]))
    assert.deepEqual(verifica(out,piano,ctx,b.x.eventi,lette,true,()=>false,regole),giochi)
  } finally {tmp.remove()}
})
