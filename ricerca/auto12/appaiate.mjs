import assert from 'node:assert/strict'
import { quota } from '../auto03/ricerca.mjs'

const punteggio=(g,c)=>{
  assert(['1-0','0-1','1/2-1/2'].includes(g.result))
  return g.result==='1/2-1/2'?0.5:Number((g.result==='1-0')===(c==='bianco'))
}
const lato=g=>g.bianco===g.chi?'bianco':'nero'
const chiave=g=>[g.apertura,lato(g)].join('/')
const conta=()=>({turni:0,azioniDiverse:0,mosseDiverse:0})
const prima=()=>({azione:null,saldoDopo:null,saldoPrima:null,mossa:null})
function confronta(e,r) {
  const colore=lato(e)
  for(const k of ['mosse','fen','apertura','famiglia','avversario']) assert.deepEqual(e[k],r[k])
  assert.equal(colore,lato(r))
  const prime=prima(),creditoUguale=conta(),creditoDiverso=conta()
  let turno=0,uguali=true
  const saldi=[0,0]
  for(const [j,l] of e.replies.entries()) {
    const d=r.replies[j]
    assert(d && d.ply===l.ply && d.fen===l.fen && d.position===l.position)
    if(l.engine===e.avversario) {
      // Finché la storia resta comune l'avversario ha anche lo stesso conto.
      for(const k of ['engine','move','nodi','creditoPrima','creditoDopo','effettiva'])
        assert.equal(l[k],d[k])
      continue
    }
    assert.equal(l.engine,e.chi)
    assert.equal(d.engine,r.chi)
    turno++
    for(const [i,t] of [l,d].entries()) {
      assert.equal(t.creditoPrima,saldi[i])
      saldi[i]+=quota-t.nodi
      assert(saldi[i]>=0 && t.creditoDopo===saldi[i])
    }
    const stesso=l.creditoPrima===d.creditoPrima
    const x=stesso?creditoUguale:creditoDiverso
    x.turni++
    function annota(campo,k) {
      if(l[k]===d[k]) return false
      prime[campo]??={turno,ply:l.ply,E:l[k],R:d[k],stessoCredito:stesso}
      return true
    }
    if(annota('azione','effettiva')) x.azioniDiverse++
    annota('saldoPrima','creditoPrima')
    annota('saldoDopo','creditoDopo')
    if(annota('mossa','move')) {
      uguali=false
      x.mosseDiverse++
      break
    }
  }
  if(uguali) {
    assert.equal(e.replies.length,r.replies.length)
    assert.equal(e.result,r.result)
  }
  const punti={E:punteggio(e,colore),R:punteggio(r,colore)}
  return {idE:e.id,idR:r.id,apertura:e.apertura,famiglia:e.famiglia,colore,uguali,punti,
    scarto:punti.E-punti.R,prime,creditoUguale,creditoDiverso}
}

function aggrega(coppie) {
  const x={n:coppie.length,sequenzeIdentiche:0,esitiUguali:0,miglioriE:0,peggioriE:0,
    puntiE:0,puntiR:0,prime:{azione:0,saldoDopo:0,saldoPrima:0,mossa:0},
    creditoUguale:conta(),creditoDiverso:conta()}
  for(const c of coppie) {
    if(c.uguali) x.sequenzeIdentiche++
    x[c.scarto>0?'miglioriE':c.scarto<0?'peggioriE':'esitiUguali']++
    x.puntiE+=c.punti.E
    x.puntiR+=c.punti.R
    for(const k of Object.keys(c.prime)) if(c.prime[k]) x.prime[k]++
    for(const tipo of ['creditoUguale','creditoDiverso'])
      for(const k of Object.keys(c[tipo])) x[tipo][k]+=c[tipo][k]
  }
  assert.equal(x.sequenzeIdentiche+x.prime.mossa,x.n)
  assert.equal(x.miglioriE+x.peggioriE+x.esitiUguali,x.n)
  assert.equal(x.creditoUguale.mosseDiverse+x.creditoDiverso.mosseDiverse,x.prime.mossa)
  return {...x,pp:100*(x.puntiE-x.puntiR)/x.n}
}

export function appaia(partite,n,{E='E',R='R'}={}) {
  const dettagli={},riepilogo={}
  for(const avversario of ['A','C']) {
    function indicizza(id) {
      const m=new Map()
      for(const g of partite) if(g.chi===id && g.avversario===avversario && g.apertura<=n) {
        assert(g.apertura>=1 && !m.has(chiave(g)))
        m.set(chiave(g),g)
      }
      assert.equal(m.size,2*n)
      return m
    }
    const a=indicizza(E), b=indicizza(R)
    const coppie=[]
    for(let i=1;i<=n;i++) for(const c of ['bianco','nero']) {
      const k=i+'/'+c
      coppie.push(confronta(a.get(k),b.get(k)))
    }
    dettagli[avversario]=coppie
    riepilogo[avversario]=aggrega(coppie)
  }
  riepilogo.totale=aggrega([...dettagli.A,...dettagli.C])
  return {riepilogo,dettagli}
}

export function collaudoG3(g3,rapporto,attese) {
  const {E,R}=rapporto.finalisti
  const prova=appaia(g3,16,{E:E.fonte,R:R.fonte})
  const {A,C,totale:t}=prova.riepilogo
  if(attese) {
    assert.deepEqual([t.n,t.sequenzeIdentiche,t.esitiUguali,t.miglioriE,t.peggioriE],attese.coppieG3)
    assert.deepEqual([A.puntiE,A.puntiR,C.puntiE,C.puntiR],attese.puntiG3)
  }
  return prova
}
