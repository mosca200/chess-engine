import assert from 'node:assert/strict'
import { parse } from '../banco/risposta.mjs'
import { digest } from '../auto01/coda.mjs'
import { estrai } from './strategie.mjs'

export const coppie=[['A','B1'],['A','B2'],['B1','C'],['B2','C'],['A','C']]

// Sei blocchi. Ogni blocco attraversa una radice per famiglia, con
// rotazione dell'ordine dei cinque confronti e poi ritorno a colori invertiti.
export function programma(radici) {
  assert.equal(radici.length,144)
  assert.equal(new Set(radici.map(r=>r.chiave)).size,144)
  const famiglie=new Set(radici.map(r=>r.famiglia))
  assert.equal(famiglie.size,24)
  const calendario=[]
  for(let b=0;b<6;b++) {
    const giro=radici.slice(b*24,b*24+24)
    assert.deepEqual(new Set(giro.map(r=>r.famiglia)),famiglie)
    for(let ritorno=0;ritorno<2;ritorno++) for(let i=0;i<5;i++) {
      const [chi,avversario]=coppie[(b+i)%5]
      const [bianco,nero]=(b+ritorno)%2?[avversario,chi]:[chi,avversario]
      for(const [j,{famiglia,mosse,fen}] of giro.entries()) {
        calendario.push({id:calendario.length+1,fase:'torneo',blocco:b+1,apertura:b*24+j+1,
          famiglia,mosse,fen,chi,avversario,bianco,nero})
      }
    }
  }
  assert.equal(calendario.length,1440)
  return calendario
}

// L'intero flusso è determinato dalla chiave e dalla funzione congelata.
// Fissiamo anche il primo indice di ciascuno come vettore di controllo.
export function coordinate(input,strategie) {
  const chiavi=[]
  for(const replica of ['B1','B2']) for(let apertura=1;apertura<=144;apertura++)
    for(const colore of ['bianco','nero']) chiavi.push({replica,seme:strategie[replica].seme,apertura,colore,
      primo:estrai(input,replica,apertura,colore,1,0).indice})
  return chiavi
}

export function flussiB(partite,input) {
  const sorgenti=new Map()
  let scelte=0, distinte=0, senzaPunto=0, sostituzioni=0
  for(const g of partite) {
    const colore=g.bianco.startsWith('B')?'bianco':g.nero.startsWith('B')?'nero':null
    if(!colore) {
      assert(g.replies.every(q=>q.estrazione===null))
      continue
    }
    const b=g[colore], k=[b,g.apertura,colore].join('/')
    if(!sorgenti.has(k)) sorgenti.set(k,{prefisso:[],avversari:{}})
    const {prefisso,avversari}=sorgenti.get(k)
    const rivale=g[colore==='bianco'?'nero':'bianco']
    assert(!Object.hasOwn(avversari,rivale))
    let i=0
    for(const q of g.replies) {
      if(q.engine!==b) {
        assert.equal(q.estrazione,null)
        continue
      }
      const prevista=estrai(input,b,g.apertura,colore,i+1,q.creditoPrima)
      assert.deepEqual(q.estrazione,prevista)
      assert.equal(q.processo,'K'+prevista.richiesta)
      assert.equal(q.effettiva,q.utile?prevista.richiesta:1)
      if(!q.utile) senzaPunto++
      if(q.effettiva!==prevista.richiesta) sostituzioni++
      if(i===prefisso.length) {
        prefisso.push(prevista.indice)
        distinte++
      }
      assert.equal(prefisso[i++],prevista.indice)
      scelte++
    }
    avversari[rivale]={id:g.id,turni:i}
  }
  assert.equal(sorgenti.size,576)
  const flussi={}
  for(const [k,{prefisso,avversari}] of sorgenti) {
    assert.deepEqual(Object.keys(avversari).sort(),['A','C'])
    const comune=Math.min(...Object.values(avversari).map(x=>x.turni))
    flussi[k]={avversari,comune,lunghezza:prefisso.length,sha256:digest(prefisso)}
  }
  return {numero:sorgenti.size,scelte,senzaPunto,sostituzioni,distinte,verificheFraAvversari:scelte-distinte,flussi}
}

// Più permissivo della chiave di riuso. Confronta anche ricerche distinte
// con modelli diversi, a parità di storia completa, azione reale e saldo.
export function coerenza(partite) {
  const riferimenti=new Map(), confronti={}, perAzione=[0,0,0]
  let verifiche=0, distinte=0
  const livelli=q=>parse({lines:q.lines.filter(l=>!l.startsWith('info string auto03 ')),ns:q.ns},'PVS')
    .levels.map(l=>[l.depth,l.nodes,l.move,l.lower,l.upper])
  for(const g of partite) for(const [i,q] of g.replies.entries()) {
    const k=digest([q.position,q.effettiva,q.creditoPrima]), da=g.tempi[i][3]??g.id
    if(!riferimenti.has(k)) {
      riferimenti.set(k,{q,da})
      continue
    }
    const {q:p,da:fonte}=riferimenti.get(k)
    for(const campo of ['position','fen','creditoPrima','effettiva','move','nodi','utile'])
      assert.deepEqual(q[campo],p[campo],campo)
    assert.deepEqual(livelli(q),livelli(p))
    verifiche++
    if(da!==fonte) {
      distinte++
      perAzione[q.effettiva]++
      const coppia=[p.engine,q.engine].sort().join('-')
      confronti[coppia]=(confronti[coppia]??0)+1
    }
  }
  return {gruppi:riferimenti.size,verifiche,distinte,perAzione,confronti}
}
