import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { open } from '../banco/sessione.mjs'
import { salva, recupera } from '../pilota/archivio.mjs'
import { controlla, cerca, sha } from '../auto01/comune.mjs'
import { ricostruisci } from '../auto01/scelte.mjs'
import { confronto } from '../auto02/ricerca.mjs'
import { id } from './diagnosi.mjs'

const limite=2097152
const avvia=({exe,args})=>open(exe,{args,timeoutMs:120000})
function valutazione(ref,fine,raw) {
  const fen=ref.board.fen()
  if (fine) {
    assert.equal(raw,null)
    const cp=fine.reason==='matto'?30000:0
    return {fen,cp,precedente:cp,prova:fine.reason,stabile:true,nodi:0,d:0}
  }
  const v=controlla(raw,ref,limite), last=v.levels.at(-1), pen=v.levels.at(-2)
  ref.play(v.move)
  const prova=ref.end()?.reason==='matto'?'matto in una':null
  const cp=prova?-30000:-last.lower
  const precedente=pen?-pen.lower:cp
  return {fen,cp,precedente,prova,stabile:Boolean(prova || (pen && Math.abs(cp-precedente)<=45)),
    nodi:v.nodes,d:v.decisions,risposta:v.move,seguito:ref.board.fen()}
}

export function lavoro({pool,storie},piano) {
  const daFare=new Set(piano.proposte.flatMap(x=>x.scelte))
  const radici=pool.filter(x=>daFare.has(id(x))).map(x=>({
    id:id(x),storia:storie.get(id(x)),fen:x.fen,segno:x.colore==='w'?1:-1,esito:x.esito,
    mosse:[x.giocata,x.rivale],richieste:piano.proposte.filter(y=>y.scelte.includes(id(x))).map(y=>y.nome)
  }))
  assert.equal(daFare.size,radici.length)
  assert.equal(new Set(radici.map(r=>r.storia.join(' '))).size,radici.length)
  return radici
}

export async function approfondisci({area,out,offline,fermo,progresso,impronta},modello,radici) {
  const archivio=join(out,'dialoghi.gz'), parziale=join(out,'pausa.gz')
  const chiave=sha(JSON.stringify([impronta,radici]))
  const lista=[], analisi=[]
  const file=i=>join(area,i+'.gz')
  const verifica=(r,i)=>{
    assert.equal(r.indice,i)
    assert.equal(r.chiave,chiave)
    lista[i]=r
  }
  if (offline || existsSync(archivio)) recupera(archivio).forEach(verifica)
  else if(existsSync(parziale)) for(const r of recupera(parziale)) verifica(r,r.indice)
  let indice=0, n=0, errore
  async function flusso() {
    let uci
    try {
      while(!errore && indice<radici.length && !fermo()) {
        const i=indice++, r=radici[i]
        if(!offline && existsSync(file(i))) verifica(recupera(file(i)),i)
        const record=lista[i]??={indice:i,chiave,risposte:[]}
        const figli=[]
        assert.notEqual(...r.mosse)
        for(const [j,m] of r.mosse.entries()) {
          if(fermo() || errore) return
          const ref=ricostruisci(r.storia)
          assert.equal(ref.board.fen(),r.fen)
          assert(!ref.end())
          ref.play(m)
          const fine=ref.end()
          if(record.risposte.length===j) {
            assert(!offline,'Dialogo mancante')
            if(!fine) uci??=await avvia(modello)
            // cerca esegue ucinewgame prima di ogni figlio, inclusa la rivale.
            record.risposte.push(fine?null:await cerca(uci,ref.moves,limite))
            salva(file(i),record)
          }
          figli.push(valutazione(ref,fine,record.risposte[j]))
        }
        assert.equal(record.risposte.length,2)
        analisi[i]={...r,figli,confronto:confronto(...figli)}
        n++
        if(n%12===0 || n===radici.length) progresso({fase:'figli',concluse:n,totali:radici.length})
      }
    } catch(e) {errore??=e}
    finally {if(uci) await uci.close().catch(e=>{errore??=e})}
  }
  await Promise.all(Array.from({length:offline?1:12},flusso))
  if(errore || n!==radici.length) {
    if(!offline) salva(parziale,lista.filter(Boolean))
    if(errore) throw errore
    return
  }
  if(!offline && !existsSync(archivio)) salva(archivio,lista)
  assert.deepEqual(recupera(archivio),lista)
  return analisi
}

export function riepilogo(righe,piano) {
  function conta(a) {
    const figli=a.flatMap(r=>r.figli)
    return {storie:a.length,figli:figli.length,terminali:figli.filter(f=>!f.nodi).length,
      prove:figli.filter(f=>f.prova).length,nodi:figli.reduce((s,f)=>s+f.nodi,0),
      miglioreRivale:a.filter(x=>x.confronto.y>0).length,
      miglioreGiocata:a.filter(x=>x.confronto.y<0).length,
      classi:Object.fromEntries(['stima','dimostrata','incerta','neutra'].map(k=>[k,a.filter(x=>x.confronto.classe===k).length]))}
  }
  const proposte={}
  for(const x of piano.proposte) {
    proposte[x.nome]=conta(righe.filter(r=>r.richieste.includes(x.nome)))
    assert.equal(proposte[x.nome].figli,192)
  }
  return {unione:conta(righe),proposte}
}
