import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs'
import { Chess } from '../qualita/base.mjs'
import { open } from '../banco/sessione.mjs'
import { compare } from '../banco/risposta.mjs'
import { bilancia, verificaPrefisso } from './campione.mjs'
import { programma } from './costo.mjs'
import { serie } from './serie.mjs'
import { interroga, motore, punto, regola, segnali, quota, valuta } from './ricerca.mjs'
import { leggiModello } from './modello.mjs'

test('Primo livello, estensione con credito esatto e assenza di dati successivi',()=>{
  const righe=[{depth:1,nodes:65535,lower:9,move:'e2e4'},
    {depth:2,nodes:65536,lower:-1,move:'g1f3'}]
  assert.equal(punto(righe.slice(0,1)),undefined)
  assert.equal(regola(righe,quota-1),1)
  assert.equal(regola(righe,quota),2)
  const x=segnali(righe)
  assert.equal(x.length,20)
  assert(x.every(v=>Number.isInteger(v)&&Math.abs(v)<=128))
  assert.deepEqual(segnali([...righe,{depth:3,nodes:66000,lower:100,move:'a2a3'}]),x)
  righe[1].move='e2e4'
  assert.equal(regola(righe,quota*5),0)
  righe[1].nodes=quota
  assert.equal(regola(righe,quota*5),1)
  assert.equal(segnali(righe),null)
  assert.throws(()=>verificaPrefisso({nodes:quota,levels:righe},{nodes:65536,levels:[]},65536))
})

test('Costo bilanciato per ordine e famiglie, esclusione della validazione',()=>{
  const righe=Array.from({length:400},(_,i)=>({id:i+1,famiglia:String(i%10),validazione:i%10>=8}))
  const costo=bilancia(righe,13002), lista=programma({righe,costo})
  assert.equal(lista.length,192)
  assert.equal(lista.filter((x,i)=>x.tipo==='I'&&i%2===0).length,48)
  assert.equal(lista.filter(x=>x.tipo==='I'&&x.credito>=quota).length,48)
  assert.deepEqual(Object.values(Object.groupBy(costo,id=>righe[id-1].famiglia)).map(g=>g.length),Array(8).fill(12))
})

const skip=!existsSync(motore('C').exe)
test('Ripresa senza doppio lavoro e identità dei prefissi a tetti separati',{skip},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'auto03-serie-')), b=new Chess()
  b.move('e4')
  const r={id:1,partita:1,ply:2,storia:['e2e4'],fen:b.fen(),validazione:false,famiglia:'test'}
  const p={righe:[r],preferite:new Set([1]),originali:[],area:join(dir,'a'),out:join(dir,'b'),
    impronta:'a'.repeat(64),mostra:()=>{}}
  let i=0
  assert.equal(await serie({...p,fermo:()=>++i>2}),null)
  const a=await serie({...p,fermo:()=>false})
  assert.deepEqual(a[0].prove,[65536,quota,100482])
  assert.deepEqual(a,await serie({...p,fermo:()=>false,offline:true}))
})

test('UCI attiva e consiglio ignorato con credito trasmesso a ogni turno',{skip},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'auto03-uci-')), path=join(dir,'modello.txt')
  const unit=Array(27).fill(0).join(' ')
  writeFileSync(path,['ANDREA03 20 16 6 1',...Array(16).fill(unit),'0 1 0 0 0 0',''].join('\n'))
  const model=leggiModello(path), storia=['e2e4']
  const c=motore('C'), u=await open(c.exe,{args:c.args})
  try {
    for (const tipo of ['I','A']) {
      const m=motore(tipo)
      m.args[3]=path
      const s=await open(m.exe,{args:m.args})
      try {
        for(const credito of [quota-1,quota]) {
          const raw=await interroga(s,storia,tipo,credito)
          const r=valuta(raw,tipo,credito,model)
          assert.equal(r.traccia.consiglio,credito<quota?0:2)
          assert.equal(r.traccia.a,tipo==='I'?1:r.traccia.consiglio)
          const ref=await interroga(u,storia,'C',0,r.nodes)
          compare(ref.lines,r.canoniche,storia)
        }
      } finally { await s.close() }
    }
  } finally { await u.close() }
})
