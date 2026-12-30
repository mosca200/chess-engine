import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { keys } from '../replica/simmetrie.mjs'
import { Chess } from '../qualita/base.mjs'
import { permuta, dati, hash, root, controlla } from '../auto01/comune.mjs'
import { ricostruisci } from '../auto01/scelte.mjs'
import { recupera } from '../pilota/archivio.mjs'
import { sviluppo, campiona } from '../auto02/campione.mjs'
import { confronto } from '../auto02/ricerca.mjs'
import { position } from '../banco/partite.mjs'
import { parse } from '../banco/risposta.mjs'
import { quota, minimo, punto, segnali } from './ricerca.mjs'

const profondo=2097152
const storico=n=>join(root,'runs/AUTO-02',n)
export function bilancia(righe,seme) {
  const train=righe.filter(r=>!r.validazione)
  const gruppi=Map.groupBy(train,r=>r.famiglia)
  assert.equal(gruppi.size,8)
  const nomi=[...gruppi.keys()].sort()
  return permuta(nomi.flatMap((f,i)=>permuta(gruppi.get(f),seme+100*i).slice(0,12)),seme+800).map(r=>r.id)
}

export function prepara(fermo) {
  assert.equal(hash(storico('SHA256SUMS')),'22458fc463f933a93f0500e91af570b8436568f192c27738030d62e37b05a6a8')
  const firme=new Map(readFileSync(storico('SHA256SUMS'),'utf8').trimEnd().split('\n').map(l=>l.split('  ').reverse()))
  function verifica(n) {
    const f=storico(n)
    assert.equal(hash(f),firme.get(n))
    return f
  }
  const old=dati(verifica('sviluppo/campione.json.gz'))
  const games=sviluppo(fermo)
  if (!games) return
  const primo=campiona(games,false,[],fermo)
  if (!primo) return
  const {righe,validazione,famiglie}=primo
  assert.deepEqual({righe,validazione,famiglie},old)
  assert.equal(righe.length,3840)
  const originali=[]
  for (let i=1;i<=3840;i+=128) {
    const lotto=recupera(verifica('sviluppo/uci/'+String(i).padStart(4,'0')+'.gz'))
    assert.equal(lotto.length,128)
    for (const {id,risposte} of lotto) {
      assert.equal(id,originali.length+1)
      originali.push(risposte.C)
    }
  }
  // Tutte le orbite originali sono già riservate, anche quelle di ID maggiori.
  const viste=new Set(righe.map(r=>r.orbita))
  for (const g of games) {
    if (fermo()) return
    const b=new Chess(), scelte=[]
    for (const [j,m] of g.mosse.entries()) {
      if (j>=g.libro) {
        const fen=b.fen(), orbita=keys(fen).orbit
        if (!viste.has(orbita)) scelte.push({j,fen,orbita})
      }
      b.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]})
    }
    let n=0
    for (const {j,fen,orbita} of permuta(scelte,13000+g.id)) {
      if (viste.has(orbita)) continue
      viste.add(orbita)
      righe.push({id:righe.length+1,partita:g.id,ply:j+1,famiglia:g.famiglia,
        validazione:validazione.includes(g.famiglia),fen,orbita,storia:g.mosse.slice(0,j)})
      if (++n===8) break
    }
  }
  assert(righe.length<=7680 && viste.size===righe.length)
  const prefissi=bilancia(righe,13001), costo=bilancia(righe,13002)
  assert(prefissi.length===96 && costo.length===96)
  return {campione:{righe,validazione,famiglie,prefissi,costo},originali}
}

function leggi(raw,storia,nodi) {
  assert.equal(raw.position,position(storia))
  assert.equal(raw.go,'go nodes '+nodi)
  assert(!raw.lines.some(s=>/term[i]nal |limite di sicurezza|errore |auto0[23]/.test(s)))
  const v=parse(raw,'PVS')
  assert.equal(v.ttbytes,125829120)
  assert(v.nodes===nodi || (v.decisions===128 && v.nodes>0 && v.nodes<nodi))
  assert(v.levels.every(l=>l.lower===l.upper))
  return v
}

const normale=levels=>levels.map(({ms,...l})=>l)
export function verificaPrefisso(lunga,corta,tetto) {
  assert.deepEqual(normale(corta.levels),normale(lunga.levels.filter(l=>l.nodes<=tetto)))
  assert.equal(corta.nodes,Math.min(lunga.nodes,tetto))
}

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


export async function osserva(r,prova,originale,richiedi) {
  const {id,partita,ply,validazione,famiglia,storia}=r
  const v=leggi(await richiedi('lunga',storia,2*quota),storia,2*quota)
  const p=punto(v.levels), ordinaria=v.levels.findLast(l=>l.nodes<=quota)
  const corto=v.levels.findLast(l=>l.nodes<=minimo)
  let taglio=corto?.move
  if (originale) verificaPrefisso(v,leggi(originale,storia,quota),quota)
  const tetti=new Set()
  if (prova) {
    tetti.add(minimo)
    tetti.add(quota)
    if (p) tetti.add(p.nodes)
  }
  if (!taglio && originale && !validazione) tetti.add(minimo)
  if (!ordinaria) tetti.add(quota)
  let base=ordinaria?.move
  for (const n of tetti) {
    const u=leggi(await richiedi('prefisso-'+n,storia,n),storia,n)
    verificaPrefisso(v,u,n)
    if (n===minimo) taglio=u.move
    if (n===quota) base=u.move
  }
  const livelli=ordinaria??{depth:0,nodes:0,move:base,lower:null}
  const arresti=p?[p,livelli,v.levels.at(-1)]:[livelli,livelli,livelli]
  const mosse=arresti.map(l=>l.move)
  const spesa=Math.min(v.nodes,quota)
  const costi=p?[p.nodes,spesa,v.nodes]:[spesa,spesa,spesa]
  const completa=arresti.map(l=>Number(l.depth>arresti[0].depth))
  const legali=new Map(new Chess(r.fen).moves({verbose:true}).map(m=>[m.lan,m.after]))
  for (const l of v.levels) assert(legali.has(l.move))
  const scelte=[...new Set(mosse)], figli={}
  for (const m of scelte) {
    assert(legali.has(m))
    if (scelte.length<2) continue
    const ref=ricostruisci(storia)
    assert.equal(ref.board.fen(),r.fen)
    assert(!ref.end())
    ref.play(m)
    const fine=ref.end()
    figli[m]=giudica(ref,fine,fine?null:await richiedi('figlio-'+m,ref.moves,profondo))
  }
  const confronti=mosse.map(m=>confronto(figli[mosse[0]],figli[m]))
  const benefici=confronti.map(c=>c.y)
  return {id,partita,ply,validazione,famiglia,x:segnali(v.levels),costi,benefici,completa,
    mosse,livelli:arresti.map(l=>({d:l.depth,n:l.nodes,cp:l.lower})),confronti,figli,
    dopo:scelte.map(m=>legali.get(m)),taglio:taglio??null,prove:[...tetti],nodiTraccia:v.nodes}
}

export function riepilogo(righe) {
  const storiche=righe.filter(r=>r.id<=3840 && !r.validazione)
  const somma=(l,f)=>l.reduce((s,r)=>s+f(r),0)
  const retro={storie:storiche.length,invariate:storiche.filter(r=>r.mosse[0]===r.mosse[1]).length,
    spesi:somma(storiche,r=>r.costi[1]),risparmio:somma(storiche,r=>r.costi[1]-r.costi[0]),
    cambiTaglio:storiche.filter(r=>r.taglio!==r.mosse[1]).length}
  assert.deepEqual(retro,{storie:2960,invariate:2924,spesi:775946240,risparmio:354810881,cambiTaglio:644})
  function gruppo(l) {
    const figli=l.flatMap(r=>Object.values(r.figli))
    return {n:l.length,senzaPunto:l.filter(r=>!r.x).length,
      divergenti:l.filter(r=>r.dopo.length>1).length,figli:figli.length,
      prove:figli.filter(f=>f.prova).length,nodiRianalisi:somma(figli,f=>f.nodi),
      nodiTracce:somma(l,r=>r.nodiTraccia),prefissi:somma(l,r=>r.prove.length),
      esiti:[0,1,2].map(a=>({a,nodi:somma(l,r=>r.costi[a]),livelloUlteriore:somma(l,r=>r.completa[a]),
        saldo:somma(l,r=>r.benefici[a]),migliori:l.filter(r=>r.benefici[a]>0).length,
        peggiori:l.filter(r=>r.benefici[a]<0).length,
        classi:Object.fromEntries(['invariata','dimostrata','stima','neutra','incerta'].map(c=>
          [c,l.filter(r=>r.confronti[a].classe===c).length]))}))}
  }
  return {retro,tutte:gruppo(righe),apprendimento:gruppo(righe.filter(r=>!r.validazione)),
    validazione:gruppo(righe.filter(r=>r.validazione))}
}
