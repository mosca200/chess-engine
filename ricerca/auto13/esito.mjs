import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { punteggio } from '../auto04/esito.mjs'
import { serie } from './calendario.mjs'

const seme=23081, repliche=10000, quota=262144
const nomi=serie.map(x=>x.join('-'))
const colori=['bianco','nero']
const elenco=(chiavi,fn)=>Object.fromEntries(chiavi.map(k=>[k,fn(k)]))
const div=(a,b)=>b?a/b:null
const coppia=g=>g.chi+'-'+g.avversario
const colore=g=>g.bianco===g.chi?'bianco':'nero'

// Doppio conto. I turni comprendono tutti i riusi a costo logico pieno.
// Il tempo misurato e i nodi fisici contano una volta la fonte originale.
function contatore() {
  return {turni:0,nodi:0,ns:0,ricerche:0,riusi:0,nodiFisici:0,nsFisici:0,
    profondita:0,cambi:0,confrontiFraLivelli:0,turniConCambi:0,senzaLivello:0}
}
function contabilizza(x,q,riuso) {
  x.turni++
  x.nodi+=q.nodi
  x.ns+=q.ns
  x.profondita+=q.profondita
  x.senzaLivello+=Number(!q.profondita)
  x.cambi+=q.cambi
  x.confrontiFraLivelli+=Math.max(0,q.profondita-1)
  x.turniConCambi+=Number(q.cambi>0)
  if(riuso) x.riusi++
  else {
    x.ricerche++
    x.nodiFisici+=q.nodi
    x.nsFisici+=q.ns
  }
}
function chiudi(x) {
  assert.equal(x.turni,x.ricerche+x.riusi)
  assert(Number.isSafeInteger(x.ns))
  x.nodiPerTurno=div(x.nodi,x.turni)
  x.msPerRicerca=div(x.nsFisici/1e6,x.ricerche)
  x.msPerTurno=div(x.ns/1e6,x.turni)
  x.nodiAlSecondo=div(1e9*x.nodiFisici,x.nsFisici)
  x.profonditaMedia=div(x.profondita,x.turni)
  x.percentualeConCambi=div(100*x.turniConCambi,x.turni)
  x.percentualeCambiFraLivelli=div(100*x.cambi,x.confrontiFraLivelli)
}

export function costi(partite,sim) {
  assert.equal(sim.partite,partite.length)
  const totale=contatore(), perGiocatore={}, serie={}
  for(const g of partite) {
    assert(g.replies.length && g.replies.length===g.tempi.length)
    const s=serie[coppia(g)]??={partite:0,totale:contatore(),perGiocatore:{}}
    s.partite++
    for(const k of [g.bianco,g.nero]) {
      perGiocatore[k]??=contatore()
      s.perGiocatore[k]??=contatore()
    }
    for(const [i,q] of g.replies.entries()) {
      const k=(i+g.mosse.length)%2?g.nero:g.bianco
      assert.equal(q.engine,k)
      assert(Number.isSafeInteger(q.ns) && q.ns>0)
      assert(Number.isInteger(q.profondita) && q.profondita>=0 && q.profondita<=128)
      assert(Number.isInteger(q.cambi) && q.cambi>=0 && q.cambi<=Math.max(0,q.profondita-1))
      assert(Number.isInteger(q.nodi) && q.nodi>0 && q.nodi<=quota && (q.nodi===quota || q.profondita===128))
      const riuso=Boolean(g.tempi[i][3])
      for(const x of [totale,perGiocatore[k],s.totale,s.perGiocatore[k]]) contabilizza(x,q,riuso)
    }
  }
  for(const k of ['turni','riusi','ricerche']) assert.equal(totale[k],sim[k])
  for(const s of [{totale,perGiocatore},...Object.values(serie)]) {
    chiudi(s.totale)
    for(const x of Object.values(s.perGiocatore)) chiudi(x)
  }
  return {partite:partite.length,totale,perGiocatore,serie}
}

function verifica(partite,sim,coincidenti) {
  assert.equal(typeof coincidenti,'boolean')
  assert.equal(partite.length,coincidenti?288:864)
  assert.equal(sim.massimoPartite,12)
  assert.equal(sim.massimoRicerche,12)
  assert(sim.nsDodici>0)
  assert(Number.isInteger(sim.anomalie) && sim.anomalie>=0)
  const attive=coincidenti?['N-C']:nomi
  const radici=new Map(), id=new Set()
  for(const g of partite) {
    assert(Number.isInteger(g.id) && g.id>=1 && g.id<=partite.length && !id.has(g.id))
    id.add(g.id)
    assert.equal(g.fase,'finale')
    assert(Number.isInteger(g.apertura) && g.apertura>=1 && g.apertura<=144)
    const k=coppia(g)
    assert(attive.includes(k))
    assert.deepEqual([g.bianco,g.nero].sort(),[g.chi,g.avversario].sort())
    if(!radici.has(g.apertura)) radici.set(g.apertura,{prima:g,viste:new Set()})
    const {prima,viste}=radici.get(g.apertura)
    for(const campo of ['famiglia','fen','mosse']) assert.deepEqual(g[campo],prima[campo])
    const chiave=k+'/'+colore(g)
    assert(!viste.has(chiave),'Confronto duplicato a radice e colore uguali')
    viste.add(chiave)
  }
  const prime=[...radici.values()].map(({prima,viste})=>{
    assert.equal(viste.size,2*attive.length)
    return prima
  })
  assert.equal(new Set(prime.map(g=>g.fen)).size,144)
  const gruppi=Map.groupBy(prime,g=>g.famiglia)
  assert.equal(gruppi.size,24)
  for(const righe of gruppi.values()) assert.equal(righe.length,6)
}

function punteggi(partite,coincidenti) {
  const confronti=Map.groupBy(partite,coppia)
  if(coincidenti) confronti.set('H-C',confronti.get('N-C'))
  return elenco(nomi,k=>{
    const gruppo=confronti.get(k)
    if(!gruppo) return null
    const chi=gruppo[0].chi
    return {...punteggio(gruppo,chi),...elenco(colori,c=>punteggio(gruppo.filter(g=>g[c]===chi),chi))}
  })
}

function delta(prove) {
  function scarto(a,b) {
    assert.equal(a.n,b.n)
    return {n:a.n,pp:100*(a.punti-b.punti)/a.n}
  }
  const a=prove['N-C'],b=prove['H-C']
  return {...scarto(a,b),...elenco(colori,c=>scarto(a[c],b[c]))}
}

function intervallo(v,parita) {
  assert.equal(v.length,repliche)
  v.sort((a,b)=>a-b)
  const ic=[v[249],v[9749]]
  const sopra=parita===0?'favorevole a N':'favorevole'
  const sotto=parita===0?'favorevole a H':'sconfitta'
  const lettura=ic[0]>parita?sopra:ic[1]<parita?sotto:'incerto'
  return {ic,includePareggio:lettura==='incerto',lettura}
}

function risultati(partite,coincidenti) {
  const gruppi=Map.groupBy(partite,g=>g.famiglia)
  const famiglie=[...gruppi.keys()].sort()
  const totale=punteggi(partite,coincidenti)
  const perFamiglia=elenco(famiglie,f=>punteggi(gruppi.get(f),coincidenti))
  const differenza={totale:delta(totale),perFamiglia:elenco(famiglie,f=>delta(perFamiglia[f]))}
  const attive=nomi.filter(k=>totale[k])
  const campioni=elenco([...attive,'delta'],()=>({tutti:[],bianco:[],nero:[]}))
  const estrai=random(seme)
  for(let i=0;i<repliche;i++) {
    // Ogni estrazione mantiene insieme le sei radici, i due colori e tutte le serie.
    const punti=elenco(attive,()=>({bianco:0,nero:0}))
    for(let j=0;j<24;j++) {
      const gruppo=perFamiglia[famiglie[Math.floor(24*estrai())]]
      for(const k of attive) for(const c of colori) punti[k][c]+=gruppo[k][c].punti
    }
    for(const k of attive) punti[k].tutti=punti[k].bianco+punti[k].nero
    for(const c of ['tutti',...colori]) {
      const n=c==='tutti'?totale['N-C'].n:totale['N-C'][c].n
      for(const k of attive) campioni[k][c].push(100*punti[k][c]/n)
      campioni.delta[c].push(100*(punti['N-C'][c]-punti['H-C'][c])/n)
    }
  }
  function sintesi(riga,campione,parita) {
    if(!riga) return null
    Object.assign(riga,intervallo(campione.tutti,parita))
    for(const c of colori) Object.assign(riga[c],intervallo(campione[c],parita))
    const {bianco,nero,...tutti}=riga
    return tutti
  }
  return {prove:elenco(nomi,k=>sintesi(totale[k],campioni[k],50)),
    differenza:sintesi(differenza.totale,campioni.delta,0),
    famiglie:{totale,perFamiglia,differenza}}
}

// L'avversario ha lo stesso motore e la stessa storia. La prima mossa
// diversa può quindi essere solo un turno dei due modelli confrontati.
function appaia(partite,coincidenti) {
  function indice(chi) {
    const m=new Map()
    for(const g of partite) if(g.chi===chi && g.avversario==='C')
      m.set(g.apertura+'/'+colore(g),g)
    assert.equal(m.size,288)
    return m
  }
  const n=indice('N'),h=coincidenti?n:indice('H')
  const dettagli=[]
  const x={n:288,sequenzeIdentiche:0,esitiUguali:0,miglioriN:0,peggioriN:0,
    turniComuni:0,mosseDiverse:0,puntiN:0,puntiH:0}
  for(let apertura=1;apertura<=144;apertura++) for(const c of colori) {
    const id=apertura+'/'+c
    const a=n.get(id), b=h.get(id)
    assert(a && b && a[c]===a.chi && b[c]===b.chi)
    let prima=null, turniComuni=0
    for(const [i,q] of a.replies.entries()) {
      const r=b.replies[i]
      assert(r && q.position===r.position && q.fen===r.fen && q.ply===r.ply)
      if(q.engine==='C') {
        for(const k of ['engine','move','nodi','profondita','cambi']) assert.equal(q[k],r[k])
      } else {
        assert.equal(q.engine,a.chi)
        assert.equal(r.engine,b.chi)
        turniComuni++
        if(q.move!==r.move) {
          prima={ply:q.ply,N:q.move,H:r.move}
          break
        }
      }
    }
    if(!prima) {
      assert.equal(a.replies.length,b.replies.length)
      assert.equal(a.result,b.result)
      x.sequenzeIdentiche++
    } else x.mosseDiverse++
    x.turniComuni+=turniComuni
    const puntiN=punteggio([a],a.chi).punti, puntiH=punteggio([b],b.chi).punti
    x.puntiN+=puntiN
    x.puntiH+=puntiH
    x[puntiN>puntiH?'miglioriN':puntiN<puntiH?'peggioriN':'esitiUguali']++
    dettagli.push({apertura,famiglia:a.famiglia,colore:c,idN:a.id,idH:b.id,turniComuni,prima,puntiN,puntiH})
  }
  assert.equal(x.sequenzeIdentiche+x.mosseDiverse,x.n)
  assert.equal(x.miglioriN+x.peggioriN+x.esitiUguali,x.n)
  x.pp=100*(x.puntiN-x.puntiH)/x.n
  x.percentualeMosseDiverse=div(100*x.mosseDiverse,x.turniComuni)
  return {appaiate:x,dettagli}
}

export function riepilogo(partite,sim,coincidenti=false) {
  verifica(partite,sim,coincidenti)
  const spesa=costi(partite,sim)
  const {prove,differenza,famiglie}=risultati(partite,coincidenti)
  const {appaiate,dettagli}=appaia(partite,coincidenti)
  assert.equal(appaiate.pp,differenza.pp)
  assert.equal(appaiate.puntiN,prove['N-C'].punti)
  assert.equal(appaiate.puntiH,prove['H-C'].punti)
  const {anomalie}=sim, regolare=anomalie===0
  const criteri={completa:true,regolare,limiteC:prove['N-C'].ic[0]>50,
    limiteH:coincidenti?null:prove['N-H'].ic[0]>50,limiteDifferenza:coincidenti?null:differenza.ic[0]>0}
  const candidatoN=regolare && criteri.limiteC
  const beneficio=coincidenti?null:regolare && criteri.limiteH && criteri.limiteDifferenza
  const verdetto='C resta il riferimento. '+(candidatoN?
    'N è candidato a conferma indipendente. ':'N non supera i criteri di candidatura. ')+
    (coincidenti?'N e H coincidono. Il contributo dell’esperienza propria resta indeterminato.':
      beneficio?'Il diretto e lo scarto appaiato contro C indicano un beneficio dell’esperienza propria in questa prova.':
        'La prova non consente di attribuire un beneficio all’esperienza propria.')
  const esito={primaria:'N-C',partite:partite.length,completa:true,regolare,anomalie,
    coincidenti,seme,repliche,prove,differenza,appaiate,criteri,candidatoN,beneficio,verdetto}
  return {esito,famiglie:{...famiglie,appaiate:dettagli},spesa}
}
