import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tmpdir } from 'node:os'
import { mkdtempSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { confronto } from './ricerca.mjs'
import { serie, margine } from './serie.mjs'
import { gameFromStart, modello } from '../auto01/comune.mjs'
import { campiona } from './campione.mjs'

test('Soglie, segni, neutralità e inversioni',()=>{
  const a={cp:0,precedente:2,stabile:true}, b={cp:40,precedente:-5,stabile:true}
  assert.deepEqual(confronto(a,b),{classe:'stima',vantaggio:40,prima:-7,cambio:true,inversione:true,y:1})
  assert.equal(confronto(b,a).y,-1)
  assert.equal(confronto(a,a).classe,'invariata')
  assert.equal(confronto(a,{...b,cp:39}).classe,'neutra')
  assert.equal(confronto(a,{...b,stabile:false}).classe,'incerta')
  assert.equal(confronto({...a,prova:'stallo'},{...b,prova:'matto',cp:30000}).classe,'dimostrata')
})

test('Margine inclusivo, PVS, controllo fisso, ripiego e validazione esclusa',()=>{
  const r=Array.from({length:105},(_,i)=>{
    const azioni=i<2||i>=100?[{y:i===0?-1:1}]:[]
    return {famiglia:String(i%8),validazione:i>=100,azioni,risultati:azioni}
  })
  const g=margine(r)
  assert(g.addestrare && g.n===100 && g.oracolo===1 && g.migliore===0 && g.margine100===1)
  r[0].azioni[0].y=0
  assert(!margine(r).addestrare)
})

test('Campionamento deterministico, senza duplicati o storie escluse',()=>{
  const games=Array.from({length:10},(_,i)=>({id:i+1,famiglia:String(i),libro:1,
    mosse:['e2e4','e7e5','g1f3','b8c6']}))
  const a=campiona(games,false,[],()=>false)
  assert.equal(a.righe.length,3)
  assert.equal(a.validazione.length,2)
  assert.equal(campiona(games,true,a.storiche,()=>false).righe.length,0)
})

test('Ripresa e ricalcolo UCI su storia sintetica', {skip:!existsSync(modello('C').exe)},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'auto02-test-'))
  const storia=['e2e4']
  const righe=[{id:1,storia,fen:gameFromStart(storia).board.fen()}]
  let i=0
  const p={righe,nome:'esempio',area:join(dir,'a'),out:join(dir,'b'),impronta:'a'.repeat(64),mostra:()=>{}}
  assert.equal(await serie({...p,fermo:()=>++i>2}),null)
  const a=await serie({...p,fermo:()=>false})
  assert.equal(a[0].azioni.length,3)
  const b=await serie({...p,fermo:()=>false,offline:true})
  assert.deepEqual(a,b)
})
