import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempDisposableSync, renameSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { leggi, recupera } from '../pilota/archivio.mjs'
import { scrivi, pacchetto, orologio } from './archivio.mjs'
import { serie } from './serie.mjs'
import { richiesta } from './ricerca.mjs'

const spazio=()=>mkdtempDisposableSync(join(tmpdir(),'auto06-test-'))
const contesto=path=>({area:join(path,'area'),out:join(path,'out'),impronta:'test',offline:false})

test('salvataggio con rename transitoriamente negato, una sola risposta',()=>{
  const tmp=spazio()
  try {
    let n=0
    const path=join(tmp.path,'x'), x={risposte:[1]}
    scrivi(path,pacchetto(x),(a,b)=>{
      if(++n<3) throw Object.assign(Error('occupato'),{code:n===1?'EPERM':'EBUSY'})
      renameSync(a,b)
    })
    assert.deepEqual(recupera(path),x)
    assert.equal(n,3)
  } finally {tmp.remove()}
})

test('interruzione fra due risposte, recupero del temporaneo e ripresa senza duplicati',async()=>{
  const tmp=spazio()
  try {
    const ctx=contesto(tmp.path), viste=new Set()
    let pausa=true
    ctx.tempo={fermo:()=>pausa && viste.size>=14,progresso:()=>{}}
    const blocco={nome:'sintetico',storie:Array.from({length:161},(_,i)=>({id:'s/'+i,storia:[String(i)]}))}
    const banco={
      async interroga(_,q) {
        const k=JSON.stringify(q)
        assert(!viste.has(k))
        viste.add(k)
        return {...q,ns:1,lines:[]}
      },
      async osserva(r,_,richiedi) {
        for(const m of ['PVS','AlphaBeta','SogliaConferma']) {
          const q=richiesta('C',m,r.storia,262144)
          assert.deepEqual(q.opzioni.slice(0,2),['ucinewgame','setoption name SearchMode value '+m])
          await richiedi(q)
        }
        return {id:r.id}
      },
      costo:record=>record.length
    }
    assert.equal(await serie(ctx,blocco,new Map(),banco),null)
    const file=join(ctx.area,blocco.nome,'0.gz'), x=recupera(file)
    assert(x.risposte.length<3)
    const m=['PVS','AlphaBeta','SogliaConferma'][x.risposte.length]
    x.risposte.push(await banco.interroga({},richiesta('C',m,['0'],262144)))
    writeFileSync(file+'.tmp',pacchetto(x))
    pausa=false
    const resultat=await serie(ctx,blocco,new Map(),banco)
    assert.equal(viste.size,161*3)
    assert.deepEqual(resultat,blocco.storie.map(({id})=>({id})))
    assert.deepEqual(await serie({...ctx,offline:true},blocco,new Map(),banco),resultat)
    await assert.rejects(serie({...ctx,impronta:'errata'},blocco,new Map(),banco))
  } finally {tmp.remove()}
})

test('conto cumulato dopo pausa, sviluppo escluso e blocco al limite',()=>{
  const tmp=spazio()
  try {
    let t=0
    const ctx=contesto(tmp.path)
    const avvia=()=>orologio(ctx,()=>t,()=>{})
    const a=avvia()
    a.fase('A')
    t+=15000
    a.chiudi('pausa')
    t+=100000
    const b=avvia()
    b.fase('B')
    t+=2000
    b.sviluppo(true)
    t+=900000
    b.sviluppo(false)
    t+=2368000
    assert(b.fermo())
    b.chiudi('pausa')
    const stato=leggi(join(ctx.out,'tempi.json'))
    assert.equal(stato.ms,2385000)
    assert.equal(stato.stato,'limite')
    assert.throws(avvia)
  } finally {tmp.remove()}
})
