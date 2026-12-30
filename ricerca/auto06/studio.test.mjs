import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Chess } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { campioneCosto, margine, ricostruisci } from './studio.mjs'

test('Soli prefissi di studio, con FEN, storia e orbita coerenti',()=>{
  const b=new Chess(), storia=[], dati=[]
  for(const [j,m] of ['e2e4','e7e5','g1f3'].entries()) {
    b.move(m)
    storia.push(m)
    dati.push({partita:1,ply:j+2,famiglia:'f',validazione:false,fen:b.fen(),
      orbita:keys(b.fen()).orbit,storia:[...storia]})
  }
  const input=dati.reverse().map((r,i)=>({...r,id:1+i}))
  const storie=ricostruisci(input)
  assert.deepEqual(storie.map(r=>r.id),['S/1','S/2','S/3'])
  for(const modifica of [{validazione:true},{orbita:'x'},{fen:'x'},{storia:['d2d4','e7e5']},{id:1}]) {
    const prova=structuredClone(input)
    Object.assign(prova[1],modifica)
    assert.throws(()=>ricostruisci(prova))
  }
})

test('Costo riproducibile, disgiunto da altre famiglie e bilanciato 15 per gruppo',()=>{
  const storie=Array.from({length:8*21},(_,i)=>({id:'S/'+i,famiglia:'f'+i%8}))
  const a=campioneCosto(storie)
  assert.deepEqual(a,campioneCosto(storie))
  assert.equal(new Set(a).size,120)
  const scelte=storie.filter(x=>a.includes(x.id))
  assert.deepEqual([...Map.groupBy(scelte,x=>x.famiglia).values()].map(g=>g.length),Array(8).fill(15))
  assert.throws(()=>campioneCosto(storie.slice(0,8*14)))
})

const p='e2e4', a='g1f3', b='d2d4'
const giudizio=(m,y)=>({classe:m===p?'invariata':y?'stima':'neutra',y})
function riga(id,mA,yA,mS,yS) {
  return {id,mosse:{PVS:p,AlphaBeta:mA,SogliaConferma:mS},
    giudizi:{AlphaBeta:giudizio(mA,yA),SogliaConferma:giudizio(mS,yS)}}
}

test('I vantaggi per famiglia rispetto al migliore fisso globale ricostruiscono il margine',()=>{
  const storie=Array.from({length:8},(_,id)=>({id,famiglia:id<4?'f1':'f2'}))
  const righe=[
    riga(0,p,0,p,0),
    riga(1,a,1,p,0),
    riga(2,a,1,b,-1),
    riga(3,a,1,a,1),
    riga(4,a,-1,b,-1),
    riga(5,a,1,b,1),
    riga(6,a,-1,b,1),
    riga(7,a,0,b,0)
  ]
  righe[7].giudizi.AlphaBeta.classe='incerta'
  righe[6].giudizi.SogliaConferma.classe='dimostrata'
  const t=margine(storie,righe.toReversed())
  assert.deepEqual(t.saldi,{PVS:0,AlphaBeta:2,SogliaConferma:1})
  assert.deepEqual(t.unico,{PVS:1,AlphaBeta:2,SogliaConferma:1})
  assert.deepEqual(t.pariDue['AlphaBeta+SogliaConferma'],{casi:2,stessaMossa:1,mosseDiverse:1})
  assert.equal(t.pariTre,2)
  assert.equal(t.metodi.AlphaBeta.classi.incerta,1)
  assert.equal(t.metodi.AlphaBeta.regressioni,2)
  assert.equal(t.metodi.SogliaConferma.classi.dimostrata,1)
  assert.equal(t.metodi.SogliaConferma.guadagni,3)
  assert.equal(t.massimo,5)
  assert.equal(t.margine,3)
  assert.equal(t.famiglie.f1.contributo,0)
  assert.equal(t.famiglie.f2.contributo,3)
  assert.equal(t.famiglie.f2.margine,1)
  assert.equal(t.identiche,1)
  assert.equal(t.divergenti,7)
  assert.equal(t.treMosse,5)
  assert.equal(t.figli,19)
  assert.throws(()=>margine(storie,righe.map(r=>({...r,id:1}))))
  assert.throws(()=>margine(storie,[riga(0,a,1,a,-1),...righe.slice(1)]))
})

test('Soglia stretta su 5920 casi, parità a zero fra modalità fisse e merito condiviso',()=>{
  const storie=Array.from({length:5920},(_,id)=>({id,famiglia:'f'+id%8}))
  for(const n of [59,60]) {
    const righe=storie.map(({id})=>id<2*n?riga(id,a,id<n?1:-1,p,0):riga(id,p,0,p,0))
    const t=margine(storie,righe)
    assert.deepEqual(t.ottimiFissi,['PVS','AlphaBeta','SogliaConferma'])
    assert.equal(t.riferimento,'PVS')
    assert.equal(t.pariDue['PVS+SogliaConferma'].stessaMossa,n)
    assert.equal(t.soglia,60)
    assert.equal(t.margine,n)
    assert.equal(t.prosegue,n===60)
  }
})
