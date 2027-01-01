import test from 'node:test'
import assert from 'node:assert/strict'
import { gameFromStart } from '../auto01/comune.mjs'
import { position } from '../banco/partite.mjs'
import { controllaFiglio, motivi, separa } from './dati.mjs'

const nodi=2097152
function prova(storia,m,risposta) {
  const r={storia}, {board:b,history}=gameFromStart(storia)
  const radice=b.fen()
  b.move(m)
  const fen=b.fen()
  b.move(risposta)
  const seguito=b.fen()
  b.undo()
  b.undo()
  const f={fen,cp:56,precedente:11,prova:null,stabile:true,nodi,d:2,risposta,seguito}
  const q={position:position([...storia,m]),go:'go nodes '+nodi,timeoutMs:120000,ns:500,lines:[
    'info depth 1 score cp -11 nodes 20 time 0 pv '+risposta,
    'info depth 2 score cp -56 nodes 50 time 1 pv '+risposta,
    'info string total nodes 2097152 qnodes 0 time 5 tthits 1 ttbytes 125829120 peakbytes 0 mode PVS probes 0 researches 0 evaluations 1 decisions 2 open 0 questions 0 interrupted 0',
    'bestmove '+risposta
  ]}
  const esito=controllaFiglio(r,m,f,q,b,history)
  assert.equal(esito.cp,56)
  assert(esito.stabile)
  assert.equal(b.fen(),radice)
  return [r,m,f,q,b,history]
}

test('Dal figlio alla radice il valore cambia segno sia col Bianco sia col Nero',()=>{
  prova([],'e2e4','e7e5')
  prova(['e2e4'],'e7e5','g1f3')
})

test('Un segno, una storia o una quota alterati invalidano la coppia',()=>{
  for(const modifica of [
    (f,q)=>{f.cp=-56},
    (f,q)=>{q.go='go nodes 262144'},
    (f,q)=>{q.position=position(['e2e4'])},
    (f,q)=>{q.lines[1]=q.lines[1].replace('-56','-57');f.cp=57}
  ]) {
    const parametri=prova(['e2e4'],'e7e5','g1f3')
    modifica(parametri[2],parametri[3])
    assert.throws(()=>controllaFiglio(...parametri))
  }
})

test('Solo due figli stabili a quota piena, anche a divario nullo',()=>{
  const a={mossa:'a2a3',nodi,stabile:true,cp:-28000,prova:null}
  const b={...a,mossa:'h2h3'}
  assert.deepEqual(motivi([a,b]),[])
  for(const cambio of [{cp:28001},{cp:-28001},{nodi:0},{stabile:false},{prova:'matto in una'}])
    for(const coppia of [[a,{...b,...cambio}],[{...a,...cambio},b]]) assert(motivi(coppia).length)
  assert(motivi([a,b,{}]).length)
  assert(motivi([]).length)
})

function riga(id,storia,mosse) {
  const {board:b}=gameFromStart(storia)
  const r={id,storia,famiglia:'f',fen:b.fen(),partita:1,ply:storia.length+1}
  if(mosse) r.figli=mosse.map(mossa=>{
    const f={mossa,fen:b.move(mossa).after,cp:0}
    b.undo()
    return f
  })
  return r
}
const audit=()=>({scarti:[],ripartizione:{},collisioniInterne:[]})

test('Verifica integrale e protezione di tutti i figli, poi studio prima della diagnosi',()=>{
  const v=riga('V',['e2e4'])
  const x=riga('X',['e2e4','a7a5'],['a2a3','b2b3'])
  const s=riga('S',['d2d4'],['a7a5','b7b6'])
  const d=riga('D',['c2c4'],['e7e5','b7b6'])
  const y=riga('Y',['d2d4','b7b6'],['e2e4','a2a3'])
  const c=audit()
  const z=separa([v],[x,s],[d,y,{...d,id:'R6'}],c)
  assert.deepEqual(z,{verifica:[v],studio:[s],diagnosi:[d]})
  assert.deepEqual(c.scarti.map(r=>r.id),['X','Y','R6'])
  assert.equal(c.scarti[0].conflitti[0].altraMossa,'a7a5')
  assert.equal(c.scarti[2].precedente,'D')
})

test('Fra partizioni sono esclusi anche cambi di contatori e scambi di colore',()=>{
  const v=riga('V',['g1f3','g8f6','d2d4','d7d5'])
  const x=riga('X',['d2d4','d7d5','g1f3','g8f6'],['a2a3','b2b3'])
  const c=audit()
  separa([v],[x],[],c)
  assert(c.scarti[0].motivi.includes('trasposizione'))
  const bianco=riga('B',['e2e4'])
  const nero={...x,id:'N',fen:'rnbqkbnr/pppp1ppp/8/4p3/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 2'}
  const d=audit()
  separa([bianco],[nero],[],d)
  assert(d.scarti[0].motivi.includes('simmetria'))
})
