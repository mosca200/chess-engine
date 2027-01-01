import assert from 'node:assert/strict'
import { digest } from '../auto01/coda.mjs'
import { estrai } from './strategie.mjs'

export const coppie=[['R34','A'],['R34','C'],['R34','M'],['A','C'],['A','M'],['M','C']]

// Sei blocchi. Ogni blocco attraversa una radice per famiglia, con
// rotazione dell'ordine dei sei confronti e poi ritorno a colori invertiti.
export function programma(radici) {
  assert.equal(radici.length,144)
  assert.equal(new Set(radici.map(r=>r.chiave)).size,144)
  const famiglie=new Set(radici.map(r=>r.famiglia))
  assert.equal(famiglie.size,24)
  const calendario=[]
  for(let b=0;b<6;b++) {
    const giro=radici.slice(b*24,b*24+24)
    assert.deepEqual(new Set(giro.map(r=>r.famiglia)),famiglie)
    for(let ritorno=0;ritorno<2;ritorno++) for(let i=0;i<6;i++) {
      const [chi,avversario]=coppie[(b+i)%6]
      const [bianco,nero]=(b+ritorno)%2?[avversario,chi]:[chi,avversario]
      for(const [j,{famiglia,mosse,fen}] of giro.entries()) {
        calendario.push({id:calendario.length+1,fase:'torneo',blocco:b+1,apertura:b*24+j+1,
          famiglia,mosse,fen,chi,avversario,bianco,nero})
      }
    }
  }
  assert.equal(calendario.length,1728)
  return calendario
}

// Controllo a posteriori sulla parte comune delle tre sequenze. A ciascuna
// radice e colore il prefisso più lungo determina tutti i prefissi più corti.
export function flussiM(partite,tabella) {
  const sorgenti=new Map()
  let scelte=0, distinte=0
  for(const g of partite) {
    const lato=g.bianco==='M'?'bianco':g.nero==='M'?'nero':null
    if(!lato) {
      assert(g.replies.every(q=>q.engine!=='M' && q.estrazione===null))
      continue
    }
    const k=g.apertura+'/'+lato
    if(!sorgenti.has(k)) sorgenti.set(k,{prefisso:[],avversari:{}})
    const {prefisso,avversari}=sorgenti.get(k)
    const rivale=g[lato==='bianco'?'nero':'bianco']
    assert(!Object.hasOwn(avversari,rivale))
    let i=0
    for(const q of g.replies) {
      if(q.engine!=='M') {
        assert.equal(q.estrazione,null)
        continue
      }
      if(i===prefisso.length) {
        prefisso.push(estrai(tabella,g.apertura,lato,i+1,prefisso[i-1]?.tipo??null))
        distinte++
      }
      assert.deepEqual(q.estrazione,prefisso[i])
      assert.equal(q.tipo,prefisso[i].tipo)
      i++
      scelte++
    }
    avversari[rivale]={id:g.id,turni:i}
  }
  assert.equal(sorgenti.size,288)
  const flussi={}
  for(const [k,{prefisso,avversari}] of sorgenti) {
    assert.deepEqual(Object.keys(avversari).sort(),['A','C','R34'])
    const comune=Math.min(...Object.values(avversari).map(x=>x.turni))
    flussi[k]={avversari,comune,lunghezza:prefisso.length,sha256:digest(prefisso),
      sequenza:prefisso.map(v=>v.tipo).join('')}
  }
  return {numero:sorgenti.size,scelte,distinte,verificheFraAvversari:scelte-distinte,flussi}
}
