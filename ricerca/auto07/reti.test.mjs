import assert from 'node:assert/strict'
import { test } from 'node:test'
import { C, gameFromStart, p, predittore, sha } from '../auto01/comune.mjs'
import { addestra, controllaBinario, ingresso, perdite, ricostruisci } from './reti.mjs'

const fen = mosse => gameFromStart(mosse).board.fen()
const sintetica = (mosse, proposte) => ({
  id:'esempio', famiglia:'prova', storia:mosse, fen:fen(mosse), esito:0,
  figli:proposte.map((mossa,i)=>({mossa,fen:fen([...mosse,mossa]),cp:[37,-22][i]}))
})
const bianco = sintetica([],['e2e4','a2a3'])
const nero = sintetica(['e2e4'],['e7e5','a7a6'])
const input = studio => ingresso(studio,17011,'a'.repeat(64))

test('Nessuna identità, provenienza, mossa o esito fra gli ingressi della coppia',()=>{
  const righe = [bianco,nero]
  const altri = righe.map(r=>({...r,id:'altro',famiglia:'altra',esito:1,
    figli:r.figli.map(f=>({...f,mossa:'nascosta',proponente:'altro'}))}))
  assert.deepEqual(input(righe),input(altri))
  assert.deepEqual(input(righe).righe,righe.map(r=>r.figli.map(f=>[f.fen,C(f.fen),f.cp])))
  for (const cp of [28001,-28001,NaN,1.2]) {
    const figli = bianco.figli.map(f=>({...f,cp}))
    assert.throws(()=>input([{...bianco,figli}]))
  }
  assert.throws(()=>input([{...bianco,figli:nero.figli}]))
  assert.throws(()=>input([{...bianco,figli:[bianco.figli[0],bianco.figli[0]]}]))
})

test('Un solo cambio di segno col Nero, identità P + comune = V, scambio e deriva',()=>{
  const d = [11,-7]
  for(const [r,s] of [[bianco,1],[nero,-1]]) {
    const coppia = input([r]).righe[0]
    const [a,b] = r.figli.map((f,i)=>p(s*(C(f.fen)+d[i])) - p(f.cp))
    const v = perdite(coppia,d)
    assert.equal(v.P,((a-b)/2)**2)
    assert.equal(v.V,(a*a+b*b)/2)
    assert.equal(v.comune,((a+b)/2)**2)
    assert(Math.abs(v.V-v.P-v.comune)<1e-14)
    assert.equal(v.deriva,((11/96)**2+(-7/96)**2)/2)
    assert.deepEqual(v,perdite(coppia.toReversed(),d.toReversed()))
    const esatta = coppia.map(([fen,c],i)=>[fen,c,s*(c+d[i])])
    assert.equal(perdite(esatta,d).V,0)
    const comune = coppia.map(([fen])=>[fen,80,-25])
    const offset = perdite(comune,[0,0])
    assert(offset.P===0 && offset.V===offset.comune && offset.V>0)
  }
})

test('Coppie di colonne, cancellazione e ricalcolo offline delle correzioni',()=>{
  const bin = Buffer.alloc(8+2*(783*8+9))
  bin.write('ANDNET01')
  for(let i=0;i<783*8;i++) bin.writeInt16LE(1+((i>>1)%40),8+2*i)
  for(let i=0;i<8;i++) bin.writeInt16LE(i%2?-32:32,8+2*(783*8+i))
  controllaBinario(bin,true)
  const {righe} = input([bianco,nero])
  for(const [f] of righe.flat()) assert.equal(predittore(bin)(f),0)
  bin.writeInt16LE(4,bin.length-2)
  assert.throws(()=>controllaBinario(bin,true))
  controllaBinario(bin)
  const delta = Buffer.alloc(8)
  const valori = {P:0,V:0,comune:0,deriva:0}
  for(const [i,r] of righe.entries()) {
    const v = perdite(r,[4,4])
    for(const k of Object.keys(valori)) valori[k]+=v[k]/2
    delta.writeInt16LE(4,4*i)
    delta.writeInt16LE(4,4*i+2)
  }
  const log = {...valori,identita:0,scambi:2,correzioni:sha(delta)}
  ricostruisci(righe,bin,log)
  assert.throws(()=>ricostruisci(righe,bin,{...log,P:log.P+.01}))
  assert.throws(()=>ricostruisci(righe,bin,{...log,correzioni:sha('errata')}))
})

test('Una pausa prima della prima coppia non avvia il processo Python',async()=>{
  const ctx = {seme:17011,impronta:'a'.repeat(64),out:'',tempo:{fermo:()=>true}}
  assert.equal(await addestra(ctx,[bianco,nero]),null)
})
