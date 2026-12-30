import assert from 'node:assert/strict'
import { Chess } from '../qualita/base.mjs'
import { hash, peso } from '../auto01/comune.mjs'
import { osservazioni, orbita } from '../auto04/diagnosi.mjs'

export const firma=(nome,reti)=>hash(nome==='C'?peso:reti[nome])

// Un unico incontro fisico per coppia di file e apertura. Conserviamo
// anche l'orientamento logico, per le sfide coincidenti a colori scambiati.
export function programmaPartite(radici, richieste, reti) {
  const partite=[], indice=new Map(), ruoli={}
  for (const [etichetta,[a,b]] of Object.entries(richieste)) {
    const A=firma(a,reti), B=firma(b,reti), k=[A,B].sort().join('/')
    assert.equal(A===B,a===b)
    if (!indice.has(k)) {
      const inizio=partite.length
      for (const r of radici) {
        for (const [bianco,nero] of a===b?[[a,b]]:[[a,b],[b,a]]) {
          partite.push({...r,id:partite.length+1,bianco,nero})
        }
      }
      indice.set(k,{inizio,fine:partite.length,A,fonte:etichetta})
    }
    const {inizio,fine,fonte,A:primo}=indice.get(k)
    ruoli[etichetta]={a,b,inizio,fine,fonte,inversa:primo!==A}
  }
  return {partite,ruoli}
}

export function incontri(partite,{a,b,inizio,fine,inversa}) {
  const blocco=partite.slice(inizio,fine)
  return blocco.map((g,i)=>{
    const [bianco,nero]=Boolean(i%2)===inversa?[a,b]:[b,a]
    if(g.bianco===bianco && g.nero===nero) return g
    assert(a!==b || g.bianco===g.nero)
    return {...g,bianco,nero,replies:g.replies.map(r=>({...r,engine:r.ply%2?bianco:nero}))}
  })
}

export function campiona(partite,genitore,reti,vietate,ciclo,studio) {
  const seme=(studio?20000:30000)+1000*ciclo
  const dati=osservazioni(partite,genitore,reti[genitore],vietate,seme,studio)
  const famiglie=new Map(partite.map(g=>[g.id,g.famiglia]))
  for(const r of dati.pool) r.famiglia=famiglie.get(r.partita)
  assert.equal(new Set(dati.pool.map(x=>orbita(x.fen))).size,dati.pool.length)
  return {...dati,partite,seme}
}

export function registraPosizioni(partite,escludi) {
  for (const g of partite) {
    const b=new Chess(g.fen)
    escludi(b.fen())
    for(const {move:m} of g.replies) {
      b.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]})
      escludi(b.fen())
    }
    assert.equal(b.fen(),g.final)
  }
}

export function sintetizza(righe) {
  const figli=righe.flatMap(r=>r.figli)
  const migliori=righe.filter(x=>x.confronto.y>0)
  return {storie:righe.length,figli:figli.length,terminali:figli.filter(f=>!f.nodi).length,
    prove:figli.filter(f=>f.prova).length,nodi:figli.reduce((s,f)=>s+f.nodi,0),
    miglioreRivale:migliori.length,regressioniGiocata:migliori.length,
    inversioni:righe.filter(x=>x.confronto.inversione).length,cambi:righe.filter(x=>x.confronto.cambio).length,
    miglioreGiocata:righe.filter(x=>x.confronto.y<0).length,
    classi:Object.fromEntries(['stima','dimostrata','incerta','neutra'].map(k=>[k,righe.filter(x=>x.confronto.classe===k).length]))}
}

export function riscontro(ipotesi,selezione,decisione) {
  return ipotesi.proposte.map(h=>{
    const {studio,controllo}=selezione.prove.find(p=>p.nome===h.nome)
    return {...h,studioPrima:studio.prima,studioDopo:studio.dopo,controlloPrima:controllo.prima,
      controlloDopo:controllo.dopo,punti:h.nome===decisione.scelta?decisione.punti:null,
      accettata:h.nome===decisione.scelta && decisione.accettata}
  })
}
