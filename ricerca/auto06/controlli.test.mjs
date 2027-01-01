import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gameFromStart, go, p } from '../auto01/comune.mjs'
import { position } from '../banco/partite.mjs'
import { coppia, ricostruisci } from './controlli.mjs'

const coda=['f3g1','e7e5','f2f3','b8c6','g2g4','d8h4']
function partita(bianco='C',nero='C',id=1,mosse=['g1f3','d7d5'],linea=coda) {
  const ref=gameFromStart(mosse), fen=ref.board.fen()
  const replies=linea.map((move,i)=>{
    const score=10+i
    const q={ply:ref.moves.length+1,engine:ref.board.turn()==='w'?bianco:nero,
      position:position(ref.moves),go:'go nodes '+go,timeoutMs:120000,move,ns:10,lines:[
        'info depth 1 score cp 0 nodes 10 time 0 pv '+move,
        'info depth 2 score cp '+score+' nodes 64 time 1 pv '+move,
        'info string total nodes 262144 qnodes 0 time 2 tthits 0 ttbytes 125829120 peakbytes 0 mode PVS probes 0 researches 0 evaluations 1 decisions 2 open 0 questions 0 interrupted 0',
        'bestmove '+move]}
    ref.play(move)
    return q
  })
  return {id,bianco,nero,famiglia:'gruppo',apertura:4,fen,mosse,replies,final:ref.board.fen(),...ref.end()}
}
function pool(g) {
  const ref=gameFromStart(g.mosse)
  return g.replies.slice(0,2).map(({move,ply},j)=>{
    const s=j?-1:1
    const r={partita:g.id,ply,fen:ref.board.fen(),famiglia:g.famiglia,colore:ref.board.turn(),
      giocata:move,preferenze:[move,move],oscillazione:10+j,previsione:.5,
      ricerca:p(s*(10+j)),seguito:p(s*(14+j)),esito:0}
    ref.play(move)
    return r
  }).reverse()
}

test('Storia da startpos, ordine del pool e seguito a quattro semimosse per entrambi i colori',()=>{
  const g=partita()
  const x=ricostruisci('D1','C',pool(g),[g],()=>0)
  assert.deepEqual(x.map(r=>r.id),['D1/1/4','D1/1/3'])
  assert.deepEqual(x[0].storia,[...g.mosse,coda[0]])
  assert.deepEqual(x[1].storia,g.mosse)
  assert.deepEqual(x[0].risposta,g.replies[1])
  assert.equal(x[0].seguito,p(-15))
  assert.equal(x[1].seguito,p(14))
})

test('Un turno alterato, mancante o ripetuto non può rientrare nel campione',()=>{
  const g=partita(), a=pool(g)
  const verifica=(r,t)=>ricostruisci('D1','C',r,[t],()=>0)
  for(const [k,v] of Object.entries({fen:g.fen,ply:6,seguito:.5,esito:1,giocata:'h7h6',previsione:.8})) {
    assert.throws(()=>verifica([{...a[0],[k]:v}],g))
  }
  assert.throws(()=>verifica([...a,...a],g))
  for(const cambio of [
    q=>q.position='position startpos', q=>q.go='go nodes 65536', q=>q.engine='D51',
    q=>q.lines[2]=q.lines[2].replace('262144','262143'),
    q=>q.lines[2]=q.lines[2].replace('125829120','1048576'),
    q=>q.lines[3]='bestmove g8f6'
  ]) {
    const t=structuredClone(g)
    cambio(t.replies[1])
    assert.throws(()=>verifica(a,t))
  }
})

test('La coppia identica dà un punto alla variante e conta solo le semimosse fuori libro',()=>{
  const a=partita('D','C'), b=partita('C','D',2)
  const x=coppia([b,a],'C','D')
  assert.equal(x.comuni,6)
  assert.equal(x.identica,true)
  assert.equal(x.punti,1)
  assert.deepEqual(x.id,[1,2])
  assert.equal(x.prima,null)
  b.replies.pop()
  assert.throws(()=>coppia([a,b],'C','D'))
})

test('Il primo bivio identifica il modello di turno e tronca il confronto',()=>{
  const a=partita('D','C'), b=partita('C','D',2)
  const q=b.replies[1]
  q.move='g8f6'
  q.lines=q.lines.map(s=>s.replace('e7e5','g8f6'))
  const x=coppia([a,b],'C','D')
  assert.equal(x.comuni,1)
  assert.equal(x.identica,false)
  assert.deepEqual(x.prima,{ply:4,tratto:'b',storia:[...a.mosse,'f3g1'],genitore:'e7e5',variante:'g8f6'})
  q.position='position startpos'
  assert.throws(()=>coppia([a,b],'C','D'))
})
