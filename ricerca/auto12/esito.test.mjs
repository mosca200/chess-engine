import assert from 'node:assert/strict'
import test from 'node:test'
import { programma } from './calendario.mjs'
import { confrontoAzioni, riepilogo } from './esito.mjs'

const T = 262144
const serie = ['E-A','E-A-comuni','E-C','E-R','R-A','R-C','E-B1','E-B2','E-B']
const patta = '1/2-1/2'
const vittoria = g => g.bianco === g.chi ? '1-0' : '0-1'
const sconfitta = g => g.bianco === g.chi ? '0-1' : '1-0'

// Registri sintetici, senza archivio, arbitro o motori.
function torneo(scelta = () => ({}), durata = 1, coincidenti = false) {
  const radici = Array.from({ length: 144 }, (_,i) => ({
    famiglia: 'f' + String(i % 24).padStart(2,'0'), chiave: i, fen: 'radice' + i, mosse: ['libro',String(i)]
  }))
  const partite = programma(radici,coincidenti)
  let turni = 0
  for (const g of partite) {
    const { bianco, nero } = g, k = g.chi + '-' + g.avversario
    g.replies = []
    g.tempi = []
    const conti = { [bianco]: 0, [nero]: 0 }
    for (let t = 1; t <= durata; t++) for (const engine of [bianco,nero]) {
      const creditoPrima = conti[engine]
      const { a = 1, nodi = T, utile = true, richiesta = a } = scelta(k, engine, t, g)
      const traccia = engine === 'C' ? null : { d: utile ? 10 : 0, n: utile ? (a === 0 ? nodi : T/4) : 0,
        a, credito: creditoPrima }
      const estrazione = engine.startsWith('B') ? { richiesta, fascia: Math.min(3, Math.floor(creditoPrima/T)) } : null
      const creditoDopo = conti[engine] += T - nodi
      g.replies.push({ engine, tipo: engine === 'C' ? 'C' : 'A', creditoPrima, creditoDopo,
        nodi, traccia, effettiva: a, estrazione, utile:utile?{d:10,n:a===0?nodi:T/4}:null })
      g.tempi.push([1,0,1])
      turni++
    }
    g.result = vittoria(g)
  }
  const sim = { partite: partite.length, turni, riusi: 0, ricerche: turni,
    massimoPartite: 12, massimoRicerche: 12, nsDodici: 1, anomalie: 0 }
  return { partite, sim }
}

test('le 192 E–A comuni sono già nelle 288 della primaria, colori e famiglie appaiati',()=>{
  const {partite,sim} = torneo()
  const ea=partite.filter(g=>g.chi==='E' && g.avversario==='A')
  const comuni=ea.filter(g=>g.comune)
  assert.equal(ea.length,288)
  assert.equal(comuni.length,192)
  assert.equal(new Set(partite.map(g=>g.id)).size,1440)
  assert.equal(new Set(ea.map(g=>g.apertura+'/'+g.bianco)).size,288)
  assert(comuni.every(g=>ea.includes(g) && g.apertura<=96))
  for (const g of partite) {
    if (g.avversario==='B1' && g.bianco==='B1') g.result=patta
    if (g.avversario==='B2' && g.apertura===1 && g.bianco==='E') g.result=sconfitta(g)
  }
  const {esito:e,famiglie:f} = riepilogo(partite,sim)
  assert.deepEqual([e.primaria,e.seme,e.repliche],['E-A',22081,10000])
  assert.deepEqual(Object.keys(e.prove),serie)
  assert.deepEqual([e.prove['E-A'].n,e.prove['E-A-comuni'].n,e.prove['E-R'].n],[288,192,192])
  for (const r of Object.values(f.perFamiglia)) {
    assert.equal(r['E-A'].n,12)
    assert.equal(r['E-A-comuni'].bianco.n,4)
    assert.equal(r['E-A-comuni'].nero.n,4)
    assert.equal(r['E-B'].n,16)
    assert.equal(r['E-B1'].nero.patte,4)
  }
  const {n,vinte,patte,perse,punti,percentuale}=e.prove['E-B']
  assert.deepEqual([n,vinte,patte,perse,punti,percentuale],[384,287,96,1,335,33500/384])
  assert.equal(f.totale['E-B'].bianco.perse,1)
  assert(e.candidatoE && e.segnalaR && e.comparabile)
  assert.deepEqual(e.esclusioni,{E:[],R:[]})
})

test('le 48 radici extra cambiano la primaria senza alterare i confronti sulle 96 comuni',()=>{
  const {partite,sim}=torneo()
  for (const g of partite) {
    if (g.chi==='R' && g.avversario==='A' && g.bianco==='R') g.result=patta
    if (g.chi==='E' && g.avversario==='C') g.result=sconfitta(g)
  }
  const x=riepilogo(partite,sim)
  for(const g of partite) if(!g.comune) g.result=sconfitta(g)
  const y=riepilogo(partite,sim)
  assert.equal(y.esito.prove['E-A'].punti,192)
  assert.notDeepEqual(y.esito.prove['E-A'].ic,x.esito.prove['E-A'].ic)
  for (const k of serie.slice(1)) assert.deepEqual(x.esito.prove[k],y.esito.prove[k])
  assert.deepEqual(x.esito.differenze,y.esito.differenze)
  assert.deepEqual(x.famiglie.differenze,y.famiglie.differenze)
  const {A,C,media}=y.famiglie.differenze.totale
  assert.deepEqual([A.pp,A.bianco.pp,A.nero.pp,C.pp,media.pp],[25,50,0,-100,-37.5])
  assert.deepEqual(media.ic,[-37.5,-37.5])
  assert.equal(media.lettura,'favorevole a R')
  assert.equal(y.esito.prove['E-C'].lettura,'sconfitta')
  assert(!y.esito.candidatoE && y.esito.segnalaR)
})

test('10.000 estrazioni comuni preservano compensazioni per avversario, colore e replica',()=>{
  const {partite,sim}=torneo()
  for (const g of partite) {
    const primaMeta=Number(g.famiglia.slice(1))<12
    if (g.avversario===(primaMeta?'B1':'B2')) g.result=sconfitta(g)
    if (g.avversario==='A' && g.chi===(primaMeta?'E':'R')) g.result=sconfitta(g)
    if (g.avversario==='C' && g.chi===(primaMeta?'R':'E')) g.result=sconfitta(g)
  }
  const x=riepilogo(partite,sim)
  const {esito:{differenze:d,prove:p,interpretazione},famiglie:f}=x
  assert.deepEqual(p['E-B'].ic,[50,50])
  assert.deepEqual(d.media.ic,[0,0])
  assert(d.media.includePareggio && d.A.includePareggio)
  assert(d.A.ic[0]<0 && d.A.ic[1]>0)
  assert(p['E-B1'].ic[0]<50 && p['E-B1'].ic[1]>50)
  assert.deepEqual(f.differenze.totale.media.bianco.ic,[0,0])
  assert.deepEqual(f.totale['E-B1'].nero.ic,p['E-B1'].ic)
  assert.match(interpretazione,/non dimostra equivalenza/)
  assert.deepEqual(x,riepilogo(partite.reverse(),sim))
})

test('intervalli alla parità, requisiti distinti di E e R, due repliche obbligatorie',()=>{
  const {partite,sim}=torneo()
  const valuta=(aggiornato=sim)=>riepilogo(partite,aggiornato).esito
  const anomalia=valuta({...sim,anomalie:1})
  assert(!anomalia.candidatoE && !anomalia.segnalaR && anomalia.attribuzioneSospesa)
  for(const g of partite) if(g.avversario==='R') g.result=g.apertura===1?vittoria(g):patta
  const pari=valuta()
  assert(!pari.candidatoE && pari.segnalaR && !pari.criteri.E.limiteR)
  assert(pari.prove['E-R'].percentuale>50)
  assert.equal(pari.prove['E-R'].ic[0],50)
  assert.equal(pari.prove['E-R'].lettura,'incerto')
  for(const g of partite) g.result=g.avversario==='B1'?patta:vittoria(g)
  const b=valuta()
  assert(!b.candidatoE && b.segnalaR && !b.criteri.E.puntiB1 && b.criteri.E.limiteB)
  for(const g of partite) g.result=g.chi==='R' && g.avversario==='A'?patta:vittoria(g)
  const r=valuta()
  assert(r.candidatoE && !r.segnalaR && !r.criteri.R.limiteA && r.criteri.R.limiteC)
  for(const g of partite) g.result=g.avversario.startsWith('B') && g.apertura>1?patta:vittoria(g)
  const media=valuta()
  assert(!media.candidatoE && media.criteri.E.puntiB1 && media.criteri.E.puntiB2 && !media.criteri.E.limiteB)
})

test('modelli coincidenti, nessun incontro doppio, vantaggio indeterminato',()=>{
  const {partite,sim}=torneo(undefined,1,true)
  assert.equal(partite.length,864)
  assert(partite.every(g=>![g.bianco,g.nero].includes('R')))
  for(const g of partite) if(!g.comune) g.result=sconfitta(g)
  const {esito:e,confronto:c}=riepilogo(partite,sim,true)
  assert(e.coincidenti && !e.candidatoE && e.segnalaR)
  assert.equal(e.prove['E-R'],null)
  assert.equal(e.vantaggioEvolutivo,'indeterminato')
  assert.deepEqual(e.prove['E-A-comuni'],e.prove['R-A'])
  assert.deepEqual(e.prove['E-C'],e.prove['R-C'])
  assert.deepEqual(c.serie['R-A'].R,c.serie['E-A-comuni'].E)
  for (const x of Object.values(e.differenze)) assert.deepEqual(x.ic,[0,0])
  assert.throws(()=>riepilogo(partite,sim,false))
})

test('azioni sui punti utili e saldo prima del turno in ogni fascia',()=>{
  const {partite,sim}=torneo((k,engine,t)=>{
    if (engine==='C') return {}
    if (t<=6) return {a:0,nodi:T/2}
    if (t===7) return {a:2,nodi:2*T}
    return {utile:false,richiesta:2,nodi:T-7}
  },8)
  const {confronto:{repliche,comparabile}}=riepilogo(partite,sim)
  assert(comparabile)
  for(const {E,B,fasce} of Object.values(repliche)) {
    assert.deepEqual(E,B)
    assert.equal(B.utili,7*192)
    assert.equal(B.senzaPunto,192)
    assert.equal(B.ordinarie,0)
    assert.equal(B.frequenze.arresti,600/7)
    assert.equal(B.frequenze.estensioni,100/7)
    assert.equal(B.nodiPerTurno,(6*T-7)/8)
    assert.equal(B.creditoResiduo,192*(2*T+7))
    assert.equal(B.creditoMedioResiduo,2*T+7)
    for (const f of ['0','1','2']) assert.equal(fasce[f].B.arresti,384)
    assert.equal(fasce['3+'].B.estensioni,192)
    assert.equal(fasce['2'].B.senzaPunto,192)
    assert.equal(fasce['2'].B.creditoResiduo,B.creditoResiduo)
  }
})

test('scarti esatti ai due estremi inclusi con denominatori diversi', () => {
  const a = { turni: 23, utili: 20, nodi: 2300, arresti: 8, ordinarie: 6, estensioni: 6 }
  for (const s of [-1,1]) {
    const b = { turni: 50, utili: 40, nodi: 5000 + s*250, arresti: 16 + s*2, ordinarie: 12 - s*2, estensioni: 12 }
    const { scarti, entroTolleranza } = confrontoAzioni(a,b)
    assert.deepEqual(scarti, { nodiPercento: s*5, arrestiPP: s*5, ordinariePP: -s*5, estensioniPP: 0 })
    assert(Object.values(entroTolleranza).every(Boolean))
    assert(!confrontoAzioni(a, { ...b, nodi: b.nodi + s }).entroTolleranza.nodiPercento)
    assert(!confrontoAzioni(a, { ...b, arresti: b.arresti + s }).entroTolleranza.arrestiPP)
    assert(!confrontoAzioni(a, { ...b, ordinarie: b.ordinarie - s }).entroTolleranza.ordinariePP)
    assert(!confrontoAzioni(a, { ...b, estensioni: 12 + s*3 }).entroTolleranza.estensioniPP)
  }
})

test('una replica sbilanciata sospende l’attribuzione e lascia separato R',()=>{
  const {partite,sim}=torneo((k,engine,t,g)=>engine==='B2' && g.apertura<=8?{a:0,nodi:T/2}:{})
  const {esito:e,confronto:c}=riepilogo(partite,sim)
  assert(!e.comparabile && !e.candidatoE && e.attribuzioneSospesa && e.segnalaR)
  assert(c.repliche['E-B1'].comparabile && !c.repliche['E-B2'].comparabile)
  assert(!c.repliche['E-B2'].entroTolleranza.arrestiPP && c.repliche['E-B2'].entroTolleranza.nodiPercento)
  assert.equal(c.repliche['E-B2'].fasce['3+'].scarti.nodiPercento,null)
  const senza=torneo(()=>({utile:false}))
  assert(!riepilogo(senza.partite,senza.sim).esito.comparabile)
})

test('nessun verdetto per partita mancante, confronto duplicato, saldo negativo o traccia errata',()=>{
  const {partite,sim}=torneo()
  assert.throws(()=>riepilogo(partite.slice(1),sim))
  assert.throws(()=>riepilogo([{...partite[1],id:1},...partite.slice(1)],sim))
  const g=partite[0], q=g.replies[1]
  function rifiuta(x,k,v) {
    const originale=x[k]
    x[k]=v
    assert.throws(()=>riepilogo(partite,sim))
    x[k]=originale
  }
  rifiuta(q,'creditoDopo',-1)
  rifiuta(q,'creditoPrima',-1)
  rifiuta(q,'effettiva',0)
  rifiuta(q.traccia,'n',T)
  rifiuta(g,'comune',false)
  rifiuta(g,'result','*')
  const b=partite.find(g=>g.avversario==='B1').replies.find(q=>q.engine==='B1')
  rifiuta(b.estrazione,'richiesta',0)
  rifiuta(b.estrazione,'fascia',1)
})
