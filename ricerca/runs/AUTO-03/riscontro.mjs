// Seconda lettura dei dati senza importare il codice dell'esperimento.
// Non avvia motori. Per le mosse si usano le righe UCI, per i risultati i PGN.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const T=262144
const read=n=>readFileSync(join(import.meta.dirname,n))
const sha=b=>createHash('sha256').update(b).digest('hex')
const gz=n=>gunzipSync(read(n)).toString()
const json=n=>JSON.parse(n.endsWith('.gz')?gz(n):read(n))
function record(n) {
  const x=gz(n)
  assert.equal(sha(x.slice(65)),x.slice(0,64))
  return JSON.parse(x.slice(65))
}
function uci({lines}) {
  const passaggi=lines.filter(l=>l.startsWith('info depth ')).map(l=>{
    const v=l.split(' ')
    return {d:+v[2],m:v.at(-1),n:Number(v[v.indexOf('nodes')+1])}
  })
  const n=Number(lines.at(-2).split(' ')[4]), m=lines.at(-1).split(' ')[1]
  assert(n>0 && Number.isSafeInteger(n))
  if (passaggi.length) assert.equal(m,passaggi.at(-1).m)
  const p=passaggi.find(l=>l.n>=65536 && l.n<T && l.d<128)
  return {p,n,m,passaggi}
}

const {righe}=json('sviluppo/campione.json.gz')
const label=json('sviluppo/confronti.json.gz')
const storie=new Set(), posizioni=new Set(), sviluppo={storie:0,vecchie:0,invariate:0,risparmio:0,
  costi:[0,0,0],divergenze:0,figli:0,ricerche:0,nodi:0}
const lotti=readdirSync(join(import.meta.dirname,'sviluppo/uci')).sort()
for (const lotto of lotti) for (const {id,risposte} of record('sviluppo/uci/'+lotto)) {
  assert.equal(id,++sviluppo.storie)
  const r=righe[id-1], x=label[id-1]
  assert.equal(r.id,id)
  assert.equal(x.id,id)
  storie.add(r.partita+'/'+r.ply)
  posizioni.add(r.orbita)
  const {p,passaggi,n}=uci(risposte.lunga)
  const c=passaggi.findLast(l=>l.n<=T)
  const ordinaria=c?.m??uci(risposte['prefisso-'+T]).m
  const mosse=p?[p.m,ordinaria,passaggi.at(-1).m]:[ordinaria,ordinaria,ordinaria]
  assert.deepEqual(x.mosse,mosse)
  const costi=[p?.n??Math.min(T,n),Math.min(T,n),p?n:Math.min(T,n)]
  assert.deepEqual(x.costi,costi)
  costi.forEach((v,i)=>sviluppo.costi[i]+=v)
  if (id<=3840 && !r.validazione) {
    ++sviluppo.vecchie
    sviluppo.invariate+=Number(mosse[0]===mosse[1])
    sviluppo.risparmio+=costi[1]-costi[0]
  }
  const diverse=new Set(mosse)
  if (diverse.size>1) {
    ++sviluppo.divergenze
    sviluppo.figli+=diverse.size
    assert.deepEqual(new Set(Object.keys(x.figli)),diverse)
    for (const m of diverse) {
      const dato=x.figli[m], v=risposte['figlio-'+m]
      if (!dato.nodi) assert(dato.prova && !v)
      else {
        const a=uci(v)
        assert(a.n===2097152 || a.passaggi.length===128)
        assert.equal(a.n,dato.nodi)
      }
    }
  }
  for(const z of Object.values(risposte)) {
    ++sviluppo.ricerche
    sviluppo.nodi+=uci(z).n
  }
}
assert.deepEqual([storie.size,posizioni.size,sviluppo.storie],[righe.length,righe.length,righe.length])
assert.deepEqual([sviluppo.vecchie,sviluppo.invariate,sviluppo.risparmio],[2960,2924,354810881])
const esito=json('esito.json')
assert.equal(sha(read('modello.txt')),esito.modello)
const calendario=json('calendario.json')
const pgn=gz('partite/partite.pgn.gz').trim().split(/\n\n(?=\[Event )/)
const tag=(s,k)=>s.match(new RegExp('\\['+k+' "([^"]+)"\\]'))[1]
assert.equal(pgn.length,192)
const famiglie=new Map(), serie={C:[0,0,0],H:[0,0,0]}, uso={}
const simultanee=new Map()
let num=0, cambiEstesi=0, livelliEstesi=0, estensioni=0
for(const f of readdirSync(join(import.meta.dirname,'partite/uci')).sort()) {
  for (const line of gz('partite/uci/'+f).trimEnd().split('\n')) {
    const g=JSON.parse(line), c=calendario[num], s=pgn[num++]
    const v=c.avversario
    assert.equal(g.id,num)
    assert.deepEqual([+tag(s,'Round'),tag(s,'White'),tag(s,'Black'),tag(s,'Result')],
      [num,c.bianco,c.nero,g.result])
    assert.equal(s.split(/\s+/).at(-1),g.result)
    const punti=g.result==='1/2-1/2'?1:(g.result==='1-0')===(c.bianco==='A')?2:0
    serie[v][2-punti]++
    if (!famiglie.has(c.famiglia)) famiglie.set(c.famiglia,{C:0,H:0,n:0})
    const gruppo=famiglie.get(c.famiglia)
    gruppo[v]+=punti
    gruppo.n++
    const turni={A:0,C:0,H:0}, spese={A:0,C:0,H:0}
    for (const [j,q] of g.replies.entries()) {
      // Il libro può lasciare la prima mossa al Nero.
      const k=(j+c.mosse.length)%2?c.nero:c.bianco
      assert.equal(q.tipo,k)
      const saldo=turni[k]*T-spese[k]
      assert.equal(q.creditoPrima,saldo)
      const {p,n,m,passaggi}=uci(q)
      const diag=q.lines.find(l=>l.startsWith('info string auto03 '))
      if (k!=='C') assert.deepEqual(JSON.parse(diag.slice(19)),q.traccia)
      else assert(!diag)
      const h=!p||p.d===1?1:p.m===passaggi[p.d-2].m?0:saldo>=T?2:1
      const a=q.traccia.a
      assert.equal(h,q.traccia.h)
      if (!p || k==='C') assert.equal(a,1)
      if (k==='H') assert.equal(a,h)
      assert([0,1,2].includes(a) && (a!==2 || saldo>=T))
      const massimo=[p?.n,T,2*T][a]
      assert(n===massimo || (n<massimo && passaggi.length===128))
      spese[k]+=n
      const dopo=++turni[k]*T-spese[k]
      assert(dopo>=0)
      assert.deepEqual([n,m,dopo],[q.nodi,q.move,q.creditoDopo])
      const u=uso[k]??={turni:0,nodi:0,spesiOltreQuota:0,diversoDaH:0,azioni:[0,0,0],residuo:0}
      u.turni++
      u.nodi+=n
      u.spesiOltreQuota+=Math.max(0,n-T)
      u.diversoDaH+=Number(a!==h)
      u.azioni[a]++
      if (k==='A' && a===2) {
        ++estensioni
        const base=passaggi.findLast(l=>l.n<=T)
        livelliEstesi+=Number(base.d<passaggi.length)
        cambiEstesi+=Number(base.m!==m)
      }
      const [sessione,b,e]=g.tempi[j]
      if (!simultanee.has(sessione)) simultanee.set(sessione,[])
      if (e-q.ns<b+q.ns) simultanee.get(sessione).push([e-q.ns,1],[b+q.ns,-1])
    }
    for (const k of [c.bianco,c.nero]) uso[k].residuo+=turni[k]*T-spese[k]
  }
}
assert.equal(num,192)
assert.equal(famiglie.size,12)
const totali=[...famiglie.keys()].sort().map(k=>famiglie.get(k))
assert(totali.every(f=>f.n===16))
let picco=0,nsDodici=0
for (const eventi of simultanee.values()) {
  let n=0,prima=0
  for(const [t,d] of eventi.sort((a,b)=>a[0]-b[0] || a[1]-b[1])) {
    if (n===12) nsDodici+=t-prima
    prima=t
    n+=d
    picco=Math.max(picco,n)
  }
  assert.equal(n,0)
}
assert.equal(picco,12)
assert.equal(nsDodici,json('partite/simultaneita.json').nsDodici)
for (const [k,u] of Object.entries(uso)) {
  const x=esito.uso[k]
  assert.deepEqual([u.turni,u.nodi,u.spesiOltreQuota,u.diversoDaH,u.residuo,...u.azioni],
    [x.turni,x.nodi,x.reinvestiti,x.diversoDaH,x.creditoInutilizzato,x.arresti,x.ordinari,x.estensioni])
}
let seed=13044n
const low=x=>BigInt.asUintN(32,x)
function estrai() {
  seed=low(seed+0x6d2b79f5n)
  let x=low((seed^(seed>>15n))*(seed|1n))
  x=low(x^(x+(x^(x>>7n))*(x|61n)))
  return Number(((x^(x>>14n))*12n)>>32n)
}
const hist={C:Array(193).fill(0),H:Array(193).fill(0)}
for (let i=0;i<10000;i++) {
  let c=0,h=0
  for (let j=0;j<12;j++) {
    const f=totali[estrai()]
    c+=f.C
    h+=f.H
  }
  hist.C[c]++
  hist.H[h]++
}
const risultati={}
for (const k of ['C','H']) {
  const [vinte,patte,perse]=serie[k]
  const ic=[250,9750].map(r=>100*hist[k].findIndex(x=>(r-=x)<=0)/192)
  assert.deepEqual([vinte,patte,perse,ic],[esito[k].vinte,esito[k].patte,esito[k].perse,esito[k].ic])
  risultati[k]={vinte,patte,perse,punti:vinte+patte/2,ic}
}
const costo={C:0,I:0},nodi={C:0,I:0},turni=new Set()
for (const s of record('costo.gz').sessioni) for (const q of s.turni) {
  if (!q.id) continue
  costo[q.tipo]+=q.raw.ns
  nodi[q.tipo]+=uci(q.raw).n
  turni.add(q.tipo+q.id)
}
assert.equal(turni.size,192)
assert.equal(nodi.C,nodi.I)
assert.deepEqual(costo,json('costo.json').ns)
const candidato=risultati.C.punti>48 && risultati.H.punti>48 && !esito.anomalie
assert.equal(candidato,esito.candidato)
console.log(JSON.stringify({sviluppo,partite:num,picco,nsDodici,risultati,uso,estensioni,
  livelliEstesi,cambiEstesi,costo,nodi,candidato},null,2))
