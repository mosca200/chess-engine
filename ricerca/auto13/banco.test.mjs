import assert from 'node:assert/strict'
import { hrtime } from 'node:process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempDisposableSync, writeFileSync } from 'node:fs'
import test from 'node:test'
import { startBoard } from '../banco/partite.mjs'
import { apri } from '../auto01/partite.mjs'
import { root,sha } from '../pilota/archivio.mjs'
import { digest } from '../auto01/coda.mjs'
import { coda } from './coda.mjs'
import { posizioni,programma } from './calendario.mjs'
import { recupero,salva } from './partite.mjs'
import { nuovo,esegui,ricostruisci,indicizza } from './turni.mjs'

test('calendario a sei giri con colori invertiti e coincidenza gestita senza punti fittizi',()=>{
  const righe=Array.from({length:240},(_,i)=>{
    const x=1+(i%6),y=1+Math.floor(i/6)%6,z=1+Math.floor(i/36)
    const r=k=>k+'P'+(7-k)
    return {famiglia:'f'+i%24,fen:'r3k2r/8/'+r(x)+'/'+r(y)+'/'+(z===7?'7P':r(z))+'/8/8/R3K2R w KQkq - 0 1'}
  })
  const a={studio:righe.slice(0,96),radici:righe.slice(96)}
  const {finale,esperienza}=programma(a)
  assert.equal(esperienza.length,96)
  assert.equal(finale.length,864)
  const ids=g=>[g.apertura,g.bianco,g.nero].join('/')
  assert.equal(new Set(finale.map(ids)).size,864)
  assert.equal(programma(a,true).finale.length,288)
  a.radici[12]=a.studio[0]
  assert.throws(()=>programma(a))
})

test('interruzione di N0 contro sé stessa, chiusura, PGN e FEN pre-mossa',async t=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto13-banco-'))
  t.after(()=>tmp.remove())
  const path=join(tmp.path,'test.wdl'),b=Buffer.alloc(28+4*(783*32+33*3))
  b.write('ANDWDL01')
  for(const [i,n] of [782,32,3].entries()) b.writeUInt32LE(n,8+i*4)
  let h=14695981039346656037n
  for(const x of b.subarray(0,-8)) h=BigInt.asUintN(64,(h^BigInt(x))*1099511628211n)
  b.writeBigUInt64LE(h,b.length-8)
  writeFileSync(path,b)
  const base=hrtime.bigint(),timer=()=>Number(hrtime.bigint()-base)
  const spec={exe:join(root,'build/wdl.exe'),args:['--wdl',path]}
  const m=await apri(spec,timer)
  t.after(()=>m.close())
  const mosse=['f2f3','e7e5','g2g4']
  const r={id:1,bianco:'N0',nero:'N0',fase:'esperienza',mosse,fen:startBoard(mosse).fen()}
  const ctx={numero:1,modello:{N0:sha(b)},impronta:sha('test'),calendario:digest([r]),pesi:{},eseguibili:{}}
  const x=coda([r])
  const pid=Array.from({length:12},(_,i)=>({N0:{pid:i+1,avvioUTC:'2025-01-01'}}))
  x.avvia(pid)
  const g=nuovo(r,1,ctx)
  await esegui(g,ricostruisci(g,r,ctx,{}),{N0:m},1,timer,()=>assert.fail(),()=>true)
  x.pausa()
  salva(join(tmp.path,'stato.json.gz'),{contesto:ctx,eventi:x.eventi})
  const partita=join(tmp.path,'id/0001.json.gz')
  salva(partita,g)
  const stop=()=>false
  const dopo=recupero(tmp.path,[r],ctx,{},stop)
  const ripresa=dopo.partite.get(1)
  dopo.x.avvia(pid)
  salva(join(tmp.path,'stato.json.gz'),{contesto:ctx,eventi:dopo.x.eventi})
  await esegui(ripresa,dopo.riprese.get(1),{N0:m},2,timer,v=>salva(partita,v),()=>ripresa.replies.length>1)
  assert.equal(ripresa.result,'0-1')
  assert.equal(ripresa.replies[0].move,'d8h4')
  assert.equal(ripresa.replies[0].nodi,262144)
  const chiusa=recupero(tmp.path,[r],ctx,{},stop)
  assert.equal(chiusa.x.concluse(),1)
  assert.equal(indicizza(chiusa.partite).size,1)
  assert([...posizioni([ripresa])][0].includes('1\t0-1\tgioco\t'+r.fen))
  ripresa.replies[0].nodi--
  assert.throws(()=>ricostruisci(ripresa,r,ctx,{}))
})
