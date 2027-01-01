import assert from 'node:assert/strict'
import { mkdtempDisposableSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { leggi } from '../auto01/comune.mjs'
import { ipotesi, id } from './diagnosi.mjs'
import { orologio } from './tempo.mjs'
import { coppie, riepilogo } from './esito.mjs'
import { programma } from './costo.mjs'

const sintetico=bersaglio=>Array.from({length:48*16},(_,i)=>{
  const gruppo=i%4, errore=gruppo===bersaglio ? .4 : .01
  return {partita:1+Math.floor(i/16),ply:10+i%16,pezzi:gruppo<2?12:28,
    oscillazione:gruppo%2?70:5,previsione:.5,ricerca:.5,seguito:.5+errore,esito:.5}
})
test('un diverso errore cambia la proposta e le esperienze a seme fisso',()=>{
  const a=ipotesi(sintetico(0),1), b=ipotesi(sintetico(3),1)
  assert.deepEqual(a,ipotesi(sintetico(0),1))
  assert.equal(a.proposte[0].gruppo,0)
  assert.equal(b.proposte[0].gruppo,3)
  assert.notDeepEqual(a.proposte[0].scelte,b.proposte[0].scelte)
  for(const [j,x] of a.proposte.entries()) {
    assert.equal(new Set(x.scelte).size,96)
    if(x.nome.startsWith('R')) {
      assert.deepEqual(x,b.proposte[j])
      assert.equal(x.semeTraining,a.proposte[j-1].semeTraining)
    }
  }
})
test('le regressioni della prima generazione cambiano la ricetta e la cella',()=>{
  const pool=sintetico(0)
  for(const r of pool) r.seguito=.65
  const memoria={tema:'seguito',gruppo:0,conserva:.1,punti:11,
    variazioni:[{tema:'seguito',gruppo:0,relativo:-.2},{tema:'seguito',gruppo:2,relativo:.2}]}
  const x=ipotesi(pool,2,memoria)
  assert.equal(x.proposte[0].gruppo,2)
  assert.equal(x.proposte[0].conserva,.55)
  assert(x.profili[0].cambioDopoRegressione)
})
test('tempi su 60 storie con ordini e precedenze bilanciati',()=>{
  const pool=sintetico(2)
  const a=programma({pool,storie:new Map(pool.map(r=>[id(r),[]]))})
  assert.equal(new Set(a.map(x=>x.id)).size,60)
  for(const nome of a[0].ordine) {
    for(let i=0;i<5;i++) assert.equal(a.filter(r=>r.ordine[i]===nome).length,12)
    for(const n of a[0].ordine) if(n!==nome)
      assert.equal(a.filter(r=>r.ordine[r.ordine.indexOf(nome)+1]===n).length,12)
  }
})
test('pausa e limite conservano tempo e piano, ripresa solo quando esplicita al limite',()=>{
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto04-tempo-'))
  let t=0
  const avvia=(impronta='piano',comando='avvia')=>
    orologio({area:tmp.path,out:tmp.path,impronta,comando},()=>t,()=>{})
  try {
    let v=avvia()
    v.fase('prima')
    t+=1234
    v.pausa()
    assert(v.fermo())
    v.chiudi(false)
    assert.throws(()=>avvia('cambiato'))
    t+=123456
    v=avvia()
    v.fase('ripresa')
    t+=3580000
    assert(v.fermo())
    v.chiudi(false)
    const s=leggi(join(tmp.path,'tempi.json'))
    assert.equal(s.stato,'limite')
    assert.equal(s.ms,3581234)
    assert.deepEqual(s.avvii.map(a=>a.prima),[0,1234])
    assert.throws(()=>avvia(),/Limite/)
    assert(!avvia('piano','riprendi').fermo())
  } finally {tmp.remove()}
})

test('soglie strette per i punteggi, costo inclusivo e intervallo comune non degenere',()=>{
  const giochi=[]
  for(let i=0;i<48;i++) for(const k of coppie) {
    const [a,b]=k.split('-')
    for(const [bianco,nero] of [[a,b],[b,a]]) giochi.push({
      bianco,nero,famiglia:'f'+i%12,apertura:i,fen:'f'+i,result:bianco===a?'1-0':'0-1'
    })
  }
  const sim=[48,96,48,96,480].map(partite=>({partite,anomalie:0,massimoPartite:12,massimoRicerche:12,nsDodici:1}))
  const prova=ns=>riepilogo(giochi,{misure:{C:{ns:100},G2:{ns}}},sim)
  assert(prova(110).candidato)
  assert(!prova(111).candidato)
  assert(!prova(110).autonomia)
  for(const g of giochi.filter(g=>g.famiglia==='f0')) g.result='1/2-1/2'
  assert(prova(110).autonomia)
  for(const g of giochi) g.result='1/2-1/2'
  assert(!prova(100).candidato)
})
