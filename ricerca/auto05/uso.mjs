import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { open } from '../banco/sessione.mjs'
import { parse } from '../banco/risposta.mjs'
import { cerca, controlla, go, json, leggi, invariato, sha } from '../auto01/comune.mjs'
import { ricostruisci } from '../auto01/scelte.mjs'
import { id } from '../auto04/diagnosi.mjs'

const impronta=q=>sha(JSON.stringify(parse(q,'PVS').levels.map(l=>[l.move,l.lower,l.nodes])))

// Una ricerca di audit fuori dall'ottimizzazione, prima del controllo.
// Il riferimento è il go già presente nella partita del genitore.
export async function verificaUso({out,offline},dati,modello,costo,viste,firma) {
  const righe=dati.pool.filter(x=>!costo.some(t=>t.fen===x.fen) && x.preferenze.length<128)
  const r=righe.find(x=>new Set(x.preferenze).size>=2 && Math.abs(x.ricerca-.5)<.4)??righe[0]
  const storia=dati.storie.get(id(r))
  const q=dati.partite.find(g=>g.id===r.partita).replies.find(t=>t.ply===r.ply)
  const path=join(out,'uso.json'), chiave=firma+q.position
  let raw=viste.get(chiave)
  if(!raw) {
    if(offline || existsSync(path)) raw=leggi(path).raw
    else {
      const sessione=await open(modello.exe,{args:modello.args,timeoutMs:120000})
      try {raw=await cerca(sessione,storia,go)}
      finally {await sessione.close()}
    }
  }
  const ref=ricostruisci(storia)
  assert.equal(ref.board.fen(),r.fen)
  assert.equal(raw.position,q.position)
  const v=controlla(raw,ref,go)
  const test={id:id(r),firma,prima:impronta(q),dopo:impronta(raw),nodi:v.nodes,riuso:viste.has(chiave),raw}
  assert.notEqual(test.prima,test.dopo,'Nessuna variazione nella traccia di ricerca')
  invariato(path,json(test),offline)
  viste.set(chiave,raw)
}
