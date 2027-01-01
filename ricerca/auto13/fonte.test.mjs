import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempDisposableSync, writeFileSync, readFileSync } from 'node:fs'
import { zstdCompressSync } from 'node:zlib'
import { sha } from '../pilota/archivio.mjs'
import { controlla, pgn, espandi, importaMese } from './fonte.mjs'

const orig='[Event "X"]\r\n[Result "1-0"]\r\n\r\n1. e4 e5 1-0\n\n[Event "Y"]\n[Result "0-1"]\n\n1. d4 e6 0-1'
function fixture(dir) {
  const parti=[orig.slice(0,20),orig.slice(20,37),orig.slice(37,52),orig.slice(52)]
  const archivio=Buffer.concat(parti.flatMap(x=>[Buffer.from('502a4d180400000011223344','hex'),zstdCompressSync(x)]))
  const filename='mock.pgn.zst', f=join(dir,filename)
  writeFileSync(f,archivio)
  const s={month:'2000-01',filename,sha256:sha(archivio),attese:{partite:2,blocchi:4,pgn:orig.length,
    compressi:archivio.length,risultati:{'1-0':1,'0-1':1,'1/2-1/2':0}}}
  return {s,f,archivio}
}
const testo=async g=>Buffer.concat(await Array.fromAsync(g)).toString()
test('Zstandard concatenato, tag e partita divisi fra blocchi, ripresa idempotente',async()=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto13-zst-'))
  try {
    const {s,f}=fixture(tmp.path), c={}
    assert.equal(await testo(pgn(f,s,c)),orig)
    assert.equal(c.skippable,4)
    assert.equal(c.sha256PGN,sha(orig))
    const leggi=async g=>{
      assert.equal(await testo(g),orig)
      return {partite:2,risultati:s.attese.risultati}
    }
    const opera=fermo=>importaMese(tmp.path,s,tmp.path,leggi,fermo,()=>{})
    let i=0
    await assert.rejects(opera(()=>++i>2),{pausa:true})
    const esito=await opera(()=>false)
    assert.deepEqual(await opera(()=>false),esito)
    assert.equal(esito.lettura.eventi,2)
  } finally {tmp.remove()}
})

test('blocco troncato, coda estranea e impronta diversa arrestano la lettura senza sostituzione',async()=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto13-zst-'))
  try {
    const {s,f,archivio}=fixture(tmp.path)
    await assert.rejects(controlla(tmp.path,{...s,sha256:'f'.repeat(64)},true))
    assert.deepEqual(readFileSync(f),archivio)
    for (const b of [archivio.subarray(0,-6),Buffer.concat([archivio,Buffer.from('x')])]) {
      writeFileSync(f,b)
      await assert.rejects(testo(espandi(f,{})))
    }
  } finally {tmp.remove()}
})


import { invoca,dati } from './processi.mjs'
test('consegna in flusso al lettore C++ e bilancio dei byte prima dei filtri',async()=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto13-zst-'))
  try {
    const {s}=fixture(tmp.path)
    const f=join(tmp.path,'protette.fen')
    writeFileSync(f,'')
    const ris=await importaMese(tmp.path,s,tmp.path,input=>invoca(dati,['umano',tmp.path,f],{input}),
      ()=>false,()=>{})
    assert.equal(ris.aggregati.bytePGN,ris.lettura.pgn)
    assert.equal(ris.aggregati.partite,2)
  } finally {tmp.remove()}
})
