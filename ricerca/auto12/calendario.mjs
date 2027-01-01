import assert from 'node:assert/strict'
import { digest } from '../auto01/coda.mjs'
import { estrai } from './strategie.mjs'

export const coppie=[['E','A'],['E','C'],['E','R'],['R','A'],['R','C'],['E','B1'],['E','B2']]
export const serie=coincidenti=>coppie.filter(c=>!coincidenti || !c.includes('R'))

// Il primo giro ha il Bianco alternato fra blocchi, il secondo inverte i
// colori. Le 12 extra del blocco entrano una volta sola per colore in E-A.
export function programma(radici,coincidenti=false) {
  assert.equal(radici.length,144)
  assert.equal(new Set(radici.map(r=>r.chiave)).size,144)
  const famiglie=new Set(radici.map(r=>r.famiglia))
  assert.equal(famiglie.size,24)
  for(let i=0;i<6;i++) assert.deepEqual(new Set(radici.slice(i*24,i*24+24).map(r=>r.famiglia)),famiglie)
  const calendario=[], lista=serie(coincidenti)
  for(let b=0;b<4;b++) {
    const comuni=Array.from({length:24},(_,j)=>b*24+j+1)
    const extra=Array.from({length:12},(_,j)=>97+b*12+j)
    for(let ritorno=0;ritorno<2;ritorno++) for(let i=0;i<lista.length;i++) {
      const [chi,avversario]=lista[(b+i)%lista.length]
      const [bianco,nero]=(b+ritorno)%2?[avversario,chi]:[chi,avversario]
      for(const apertura of chi==='E'&&avversario==='A'?[...comuni,...extra]:comuni) {
        const {famiglia,mosse,fen}=radici[apertura-1]
        calendario.push({id:calendario.length+1,fase:'torneo',blocco:b+1,apertura,comune:apertura<=96,
          famiglia,mosse,fen,chi,avversario,bianco,nero})
      }
    }
  }
  assert.equal(calendario.length,coincidenti?864:1440)
  return calendario
}

export function coordinate(input,strategie) {
  const chiavi=[]
  for(const replica of ['B1','B2']) for(let apertura=1;apertura<=96;apertura++)
    for(const colore of ['bianco','nero']) chiavi.push({replica,seme:strategie[replica].seme,apertura,colore,
      primo:estrai(input,replica,apertura,colore,1,0).indice})
  return chiavi
}

export function flussiB(partite,input) {
  const flussi={}, totale={scelte:0,senzaPunto:0,sostituzioni:0}
  const repliche={B1:{...totale},B2:{...totale}}
  for(const g of partite) {
    const colore=g.bianco.startsWith('B')?'bianco':g.nero.startsWith('B')?'nero':null
    if(!colore) {
      assert(g.replies.every(q=>q.estrazione===null))
      continue
    }
    const b=g[colore], k=[b,g.apertura,colore].join('/'), indici=[]
    assert(g.comune && !Object.hasOwn(flussi,k))
    assert.equal(g.chi,'E')
    assert.equal(g.avversario,b)
    for(const q of g.replies) {
      if(q.engine!==b) {
        assert.equal(q.estrazione,null)
        continue
      }
      const prevista=estrai(input,b,g.apertura,colore,indici.length+1,q.creditoPrima)
      assert.deepEqual(q.estrazione,prevista)
      assert.equal(q.processo,'K'+prevista.richiesta)
      assert.equal(q.effettiva,q.utile?prevista.richiesta:1)
      indici.push(prevista.indice)
      for(const c of [totale,repliche[b]]) {
        c.scelte++
        if(!q.utile) c.senzaPunto++
        if(q.effettiva!==prevista.richiesta) c.sostituzioni++
      }
    }
    flussi[k]={id:g.id,lunghezza:indici.length,sha256:digest(indici)}
  }
  assert.equal(Object.keys(flussi).length,384)
  return {numero:384,...totale,repliche,flussi}
}
