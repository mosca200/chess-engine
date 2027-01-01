import assert from 'node:assert/strict'
import { test } from 'node:test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempDisposableSync, writeFileSync } from 'node:fs'
import { invariato, json, leggi, salva, recupera } from '../pilota/archivio.mjs'
import { programmaPartite, incontri } from './percorsi.mjs'
import { orologio } from './tempo.mjs'

test('Coincidenze per contenuto dei pesi, sfida inversa e contabilità dei due percorsi',t=>{
  const dir=mkdtempDisposableSync(join(tmpdir(),'auto05-coin-'))
  t.after(()=>dir.remove())
  const reti={D11:join(dir.path,'a'),R12:join(dir.path,'b'),R13:join(dir.path,'c')}
  for(const [k,path] of Object.entries(reti)) writeFileSync(path,k==='R13'?'altra':'condivisa')
  const prepara=(D,R)=>programmaPartite([{apertura:1},{apertura:2}],{D,R},reti)
  const studio=prepara(['C','C'],['C','C'])
  assert.equal(studio.partite.length,2)
  assert.deepEqual(incontri(studio.partite,studio.ruoli.R),studio.partite)
  const sd=prepara(['D11','C'],['C','R12'])
  assert.equal(sd.partite.length,4)
  const giochi=sd.partite.map(r=>({...r,replies:[{ply:3,engine:r.bianco}]}))
  const rs=incontri(giochi,sd.ruoli.R)
  for(const [i,r] of rs.entries()) {
    assert.equal(r.bianco,i%2?'C':'R12')
    assert.equal(r.replies[0].engine,r.bianco)
    assert.equal(giochi[i].bianco,i%2?'C':'D11')
  }
  assert.equal(prepara(['D11','C'],['R13','C']).partite.length,8)
})

test('Pausa ordinata, ricostruzione e rifiuto di un piano o una memoria diversi',t=>{
  const dir=mkdtempDisposableSync(join(tmpdir(),'auto05-stato-'))
  t.after(()=>dir.remove())
  let ms=100
  const path=n=>join(dir.path,n)
  const avvia=(impronta='piano',comando='avvia')=>
    orologio({area:dir.path,out:dir.path,impronta,comando,preparazioneMs:45000},()=>ms,()=>{})
  const memoria={linea:['C'],tentativo:'D11',seme:15141,partite:[1,2],storie:['1/50'],punti:15}
  const dati=Buffer.from('pesi sintetici')
  const a=avvia()
  a.fase('Decisioni 1')
  ms+=8765
  salva(path('memoria.gz'),memoria)
  invariato(path('decisioni.json'),json(memoria))
  invariato(path('rete.bin'),dati)
  a.pausa()
  assert(a.fermo())
  a.chiudi(false)
  ms+=600000
  assert.throws(()=>avvia('cambio'))
  const b=avvia()
  b.fase('Ricostruzione')
  assert.deepEqual(recupera(path('memoria.gz')),memoria)
  invariato(path('decisioni.json'),json(memoria))
  assert.throws(()=>invariato(path('decisioni.json'),json({...memoria,seme:0})))
  invariato(path('rete.bin'),dati)
  assert.throws(()=>invariato(path('rete.bin'),'altri'))
  ms+=7130000
  assert(b.fermo())
  b.chiudi(false)
  const stato=leggi(path('tempi.json'))
  assert.equal(stato.stato,'limite')
  assert.deepEqual(stato.avvii.map(a=>a.prima),[45000,53765])
  assert.equal(stato.ms,7183765)
  assert.equal(stato.fasi.reduce((s,f)=>s+f.ms,45000),stato.ms)
  assert.throws(()=>avvia(),/Limite/)
  assert(!avvia('piano','riprendi').fermo())
})
