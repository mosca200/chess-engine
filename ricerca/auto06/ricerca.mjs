import assert from 'node:assert/strict'
import { join } from 'node:path'
import { root, modello, controlla, go, sha } from '../auto01/comune.mjs'
import { ricostruisci } from '../auto01/scelte.mjs'
import { confronto } from '../auto02/ricerca.mjs'
import { open } from '../banco/sessione.mjs'
import { legalAnswer, position, settings } from '../banco/partite.mjs'

const saluto='4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00'
const profondo=2097152
const alternative=['AlphaBeta','SogliaConferma']

export function richiesta(tipo,modo,storia,nodi) {
  const opzioni=[...settings(modo),'setoption name ProfileSearch value Off']
  return {tipo,modo,opzioni,position:position(storia),go:'go nodes '+nodi,timeoutMs:120000}
}

export async function interroga(sessioni,q) {
  const {tipo,opzioni,position,go,timeoutMs}=q
  if(!sessioni[tipo]) {
    const {exe,args}=modello(tipo==='C'?'C':'spento'), invii=[]
    if(tipo!=='C') {
      assert.match(tipo,/^D[1-6][1-4]$/)
      args.push('--net',join(root,'runs/AUTO-05',tipo,'rete.bin'))
    }
    const uci=await open(exe,{args,timeoutMs,onSend:s=>invii.push(s)})
    sessioni[tipo]={uci,invii}
    assert.deepEqual(invii.splice(0),['uci','ucinewgame\nisready'])
    assert.equal(sha(uci.greeting.join('\n')),saluto)
  }
  const {uci,invii}=sessioni[tipo]
  await uci.ready(opzioni)
  const raw=await uci.search({position,go,timeoutMs})
  assert.deepEqual(invii.splice(0),[[...opzioni,'isready'].join('\n'),position+'\nisready',go,'isready'])
  return {...q,...raw}
}

// Stessa convenzione di AUTO-02, dalla prospettiva del tratto alla radice.
function giudica(ref,fine,raw) {
  const fen=ref.board.fen()
  if (fine) {
    assert.equal(raw,null)
    const cp=fine.reason==='matto'?30000:0
    return {fen,cp,precedente:cp,prova:fine.reason,stabile:true,nodi:0,d:0}
  }
  const v=controlla(raw,ref,profondo), last=v.levels.at(-1), pen=v.levels.at(-2)
  ref.play(v.move)
  const prova=ref.end()?.reason==='matto'?'matto in una':null
  const cp=prova?-30000:-last.lower
  const precedente=pen?-pen.lower:cp
  return {fen,cp,precedente,prova,stabile:Boolean(prova || (pen && Math.abs(cp-precedente)<=45)),
    nodi:v.nodes,d:v.decisions, risposta:v.move, seguito:ref.board.fen()}
}

export async function osserva(r,{variante,genitore},richiedi) {
  const ref=ricostruisci(r.storia)
  assert.equal(ref.board.fen(),r.fen)
  assert(!ref.end())
  const mosse={}, figli={}, giudizi={}
  if(genitore) {
    assert.equal(r.risposta.engine,genitore)
    mosse.PVS=controlla(r.risposta,ref,go).move
    assert.equal(mosse.PVS,r.giocata)
  }
  const metodi=genitore?['rete']:['PVS',...(variante?['rete']:[]),...alternative]
  for(const k of metodi) {
    const modo=k==='rete'?'PVS':k
    const raw=await richiedi(richiesta(k==='rete'?variante:'C',modo,r.storia,go))
    const v=legalAnswer(ref.board,raw,modo,ref.history)
    assert(v.nodes===go || (v.decisions===128 && v.nodes>0 && v.nodes<go))
    if(modo==='PVS') assert(v.levels.length && v.levels.every(l=>l.lower===l.upper))
    mosse[k]=v.move
  }
  const distinte=new Set(Object.values(mosse))
  if(distinte.size>1) for(const m of distinte) {
    const figlio=ricostruisci(r.storia)
    figlio.play(m)
    const fine=figlio.end()
    const raw=fine?null:await richiedi(richiesta('C','PVS',figlio.moves,profondo))
    figli[m]=giudica(figlio,fine,raw)
  }
  for(const k of metodi) if(k!=='PVS')
    giudizi[k]=confronto(figli[mosse.PVS],figli[mosse[k]])
  return {id:r.id,mosse,giudizi,figli}
}
