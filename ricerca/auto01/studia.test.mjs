import assert from 'node:assert/strict'
import test from 'node:test'
import { campiona, chiave } from './scelte.mjs'
import { confronto } from './studia.mjs'
import { predittore, gameFromStart, C, p } from './comune.mjs'

test('esplorazione senza rimpiazzo, controllo e intersezione riproducibili', () => {
  const tutti = Array.from({length:1200},(_,i)=>({id:i+1,ply:21,priorita:i}))
  const s = campiona(tutti)
  assert.deepEqual(s,campiona(tutti))
  assert.equal(s.G2[0].id,1200)
  assert.equal(s.G2.filter(r=>r.motivo==='esplorazione').length,64)
  for(const a of [s.G2,s.R]) assert.equal(new Set(a.map(chiave)).size,256)
  assert.equal(s.comuni.length, new Set(s.G2.map(chiave)).intersection(new Set(s.R.map(chiave))).size)
})
test('confronto dal lato al tratto, stima incerta e doppia prova',()=>{
  const a={valore:60,stabile:true}, b={valore:20,stabile:true}
  assert.deepEqual(confronto(a,b,-1),{classe:'stima',vantaggio:40})
  assert.deepEqual(confronto(a,b,1),{classe:'stima',vantaggio:-40})
  b.stabile=false
  assert.equal(confronto(a,b,1).classe,'incerto')
  a.prova=b.prova='matto in una'
  assert.equal(confronto(a,b,-1).classe,'provato')
})
test('rete quantizzata, stato legale, limite e arrotondamento al mezzo',()=>{
  const buf=Buffer.alloc(12554)
  buf.write('ANDNET01')
  const peso=(i,v)=>buf.writeInt16LE(v,8+2*i)
  const f=gameFromStart([]).board.fen()
  assert.equal(C(f),0)
  assert.equal(p(0),.5)
  const d=predittore(buf)
  peso(768*8,512)
  peso(783*8,-1)
  assert.equal(d(f),-1)
  peso(783*8,1)
  assert.equal(d(f),1)
  peso(783*8,256)
  assert.equal(d(f),96)
  assert.equal(d(gameFromStart(['e2e4']).board.fen()),0)
})