import assert from 'node:assert/strict'
import { join } from 'node:path'
import { modello, hash, peso, controlla, go, leggi, root } from '../auto01/comune.mjs'
import { apri } from '../auto01/partite.mjs'
import { ricostruisci } from '../auto01/scelte.mjs'
import { confronto } from '../auto02/ricerca.mjs'
import { richiesta } from '../auto06/ricerca.mjs'
import { serie, costo } from '../auto06/serie.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { json } from '../pilota/archivio.mjs'

const profondo=2097152
export const metodi=['C','P','V']
export const confronti=[['P','C'],['V','C'],['P','V']]
export const perMetodo=f=>Object.fromEntries(metodi.map(m=>[m,f(m)]))
export const perConfronto=f=>Object.fromEntries(confronti.map(([a,b])=>[a+'-'+b,f(a,b)]))

export function modelli(out) {
  return perMetodo(k=>{
    const m=modello(k==='C'?'C':'spento')
    if(k!=='C') m.args.push('--net',join(out,k,'rete.bin'))
    return m
  })
}

// L'identità dei pesi e del binario entra nella chiave di riuso del banco.
// Per le due reti si separano in ogni caso le inizializzazioni.
export function identita(ctx) {
  const motori=modelli(ctx.out)
  const vincoli=leggi(join(root,'runs/AUTO-07/piano.json')).eseguibili
  assert.equal(hash(peso),vincoli.pesi)
  const firme=perMetodo(k=>{
    const m=motori[k], eseguibile=k==='C'?vincoli.C:vincoli.politica
    if(!ctx.offline) assert.equal(hash(m.exe),eseguibile)
    assert.deepEqual(m.args.slice(0,2),['--weights',peso])
    return {eseguibile,base:vincoli.pesi,pesi:hash(m.args.at(-1)),seme:k==='C'?null:ctx.seme}
  })
  return {motori,firme}
}

export async function interroga(motori,sessioni,q) {
  const {tipo,opzioni,position,go,timeoutMs}=q
  const {uci}=sessioni[tipo]??={uci:await apri(motori[tipo],()=>0)}
  await uci.ready(opzioni)
  const raw=await uci.search({position,go,timeoutMs})
  assert.deepEqual(uci.sent.splice(0),[[...opzioni,'isready'].join('\n'),position+'\nisready',go,'isready'])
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

export async function osserva(r,{firme},richiedi) {
  const cerca=(k,ref,nodi)=>richiedi({...richiesta(k,'PVS',ref.moves,nodi),...firme[k]})
  const ref=ricostruisci(r.storia)
  assert.equal(ref.board.fen(),r.fen)
  assert(!ref.end())
  const mosse={}, figli={}
  for(const k of metodi) mosse[k]=controlla(await cerca(k,ref,go),ref,go).move
  const distinte=new Set(Object.values(mosse))
  if(distinte.size>1) for(const m of distinte) {
    const figlio=ricostruisci(r.storia)
    figlio.play(m)
    const fine=figlio.end()
    figli[m]=giudica(figlio,fine,fine?null:await cerca('C',figlio,profondo))
  }
  const giudizi=perConfronto((a,b)=>confronto(figli[mosse[b]],figli[mosse[a]]))
  return {id:r.origine,famiglia:r.famiglia,mosse,giudizi,figli}
}

export function sintesi(righe) {
  const n=righe.length
  const bilancio=perConfronto((a,b)=>{
    const g=righe.map(r=>r.giudizi[a+'-'+b])
    const conta=f=>g.filter(f).length
    const cambia=righe.filter(r=>r.mosse[a]!==r.mosse[b]).length
    const guadagni=conta(x=>x.y===1), regressioni=conta(x=>x.y===-1)
    const classi=Object.fromEntries(['invariata','dimostrata','stima','neutra','incerta'].map(k=>[k,conta(x=>x.classe===k)]))
    const incerti=classi.incerta, neutri=cambia-guadagni-regressioni-incerti
    assert.equal(n-cambia,classi.invariata)
    assert.equal(neutri,classi.neutra+conta(x=>x.classe==='dimostrata' && x.y===0))
    return {cambi:cambia,guadagni,regressioni,neutri,incerti,saldo:guadagni-regressioni,classi}
  })
  const numeri=righe.map(r=>Object.keys(r.figli).length)
  const tre=numeri.filter(k=>k===3).length, due=numeri.filter(k=>k===2).length
  const figli=righe.flatMap(r=>Object.values(r.figli))
  const terminali=figli.filter(f=>!f.nodi).length
  assert.equal(figli.length,tre*3+due*2)
  return {n,concordi:n-due-tre,due,tre,figli:figli.length,terminali,bilancio}
}

export async function verificaMosse(ctx,verifica,memoria) {
  const {motori,firme}=identita(ctx)
  const storie=verifica.map(r=>({...r,origine:r.id,id:ctx.seme+'/'+r.id}))
  const blocco={nome:'mosse',storie,firme,variante:true}
  const banco={osserva,interroga:interroga.bind(null,motori),costo}
  const righe=await serie(ctx,blocco,memoria,banco)
  if(!righe) return
  // Si conservano solo le fonti originali di C, incluse le rianalisi.
  for(const [k,q] of memoria) if(q.tipo!=='C') memoria.delete(k)
  assert.deepEqual(identita(ctx).firme,firme)
  assert.deepEqual(righe.map(r=>r.id),verifica.map(r=>r.id))
  const gruppi=Map.groupBy(righe,r=>r.famiglia)
  assert.equal(gruppi.size,2)
  assert.equal(righe.length,1760)
  const famiglie=Object.fromEntries([...gruppi].map(([k,v])=>[k,sintesi(v)]))
  const esito={seme:ctx.seme,firme,...sintesi(righe),famiglie}
  sigilla(join(ctx.out,'mosse.json'),json(esito),ctx.offline)
  return {righe,esito}
}
