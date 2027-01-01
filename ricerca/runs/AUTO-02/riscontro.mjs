// Controllo documentale indipendente dal calcolo del margine e del saldo.
// Legge le tracce UCI dei lotti e le posizioni salvate. Non avvia i motori.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'

const base=import.meta.dirname
const read=n=>JSON.parse(readFileSync(join(base,n)))
const gz=n=>gunzipSync(readFileSync(join(base,n))).toString()
function record(n) {
  const b=gz(n)
  assert.equal(createHash('sha256').update(b.slice(65)).digest('hex'),b.slice(0,64))
  return JSON.parse(b.slice(65))
}
function uci(raw,storia,nodi) {
  assert.equal(raw.position,'position startpos moves '+storia.join(' '))
  assert.equal(raw.go,'go nodes '+nodi)
  const l=raw.lines
  const livelli=l.filter(x=>x.startsWith('info depth ')).map(x=>{
    const a=x.split(' ')
    const cp=Number(a[5]), s=a[4]==='cp'?cp:cp>0?30001-2*cp:-30000-2*cp
    return {d:+a[2],cp:s,n:+a[7],m:a.at(-1)}
  })
  const tot=l.at(-2).split(' ')
  assert.equal(tot[0]+' '+tot[1]+' '+tot[2],'info string total')
  const n=+tot[4]
  assert(n===nodi || (n>0 && n<nodi && livelli.length===128))
  assert.equal(+tot[tot.indexOf('ttbytes')+1],125829120)
  const tag='info string auto02 ', diag=l.find(x=>x.startsWith(tag))
  const t=diag?JSON.parse(diag.slice(tag.length)):null
  return {n,t,m:l.at(-1).split(' ')[1],livelli}
}

function ricalcola(nome,risposte=new Map()) {
  const d=nome+'/', sviluppo=nome==='sviluppo'
  const {righe,validazione}=JSON.parse(gz(d+'campione.json.gz'))
  const risultati=JSON.parse(gz(d+'confronti.json.gz'))
  assert.equal(new Set(righe.map(r=>r.orbita)).size,righe.length)
  const n=righe.length
  assert.equal(risultati.length,n)
  const lotti=readdirSync(join(base,d,'uci')).sort().flatMap(k=>record(d+'uci/'+k))
  assert.equal(lotti.length,n)
  let senzaPunto=0, azioni=0, confronti=0, cambi=0, divergenti=0, figli=0, terminali=0, nodi=0, profondi=0
  let astensioni=0, nTrain=0, disponibili=0, protezioni=0, senzaRivale=0
  const saldi=sviluppo?[0,0,0,0]:[0,0], famiglie={}, esempi=[]
  for (const [i,r] of righe.entries()) {
    const x=risultati[i], raw={...lotti[i].risposte,...risposte.get(r.id)}
    assert.deepEqual([lotti[i].id,r.id,x.id],[i+1,i+1,i+1])
    const c=uci(raw.C,r.storia,262144)
    nodi+=c.n
    assert.equal(x.base.mossa,c.m)
    assert.equal(c.m,c.livelli.at(-1).m)
    const p=c.livelli.find(l=>l.n>=65536 && l.n<262144 && l.d<128)
    if (!p) senzaPunto++
    if (p && sviluppo && !x.risultati.length) senzaRivale++
    if (c.n<262144) protezioni++
    if (sviluppo) astensioni+=3-x.risultati.length
    const scelte=new Set([c.m])
    const valori={}
    for (const [m,f] of Object.entries(x.figli)) {
      figli++
      const k='figlio-'+m
      if (!f.nodi) {
        assert(!(k in raw) && f.prova && f.cp===(f.prova==='matto'?30000:0))
        terminali++
      } else {
        const u=uci(raw[k],[...r.storia,m],2097152)
        assert.equal(u.m,f.risposta)
        const q=u.livelli.at(-1), pen=u.livelli.at(-2)
        assert.equal(f.cp,f.prova?-30000:0-q.cp)
        assert.equal(f.stabile,Boolean(f.prova || (pen && Math.abs(pen.cp-q.cp)<=45)))
        profondi+=u.n
      }
      valori[m]=f
    }
    const y=[]
    for (const [j,a] of x.risultati.entries()) {
      const tipo=sviluppo?String(j+1):j===0?'attivo':String(read('congelamento.json').controllo)
      const u=uci(raw[tipo],r.storia,262144), t=u.t
      nodi+=u.n
      assert.equal(t.d,p?.d??0)
      assert.deepEqual(u.livelli.slice(0,p?.d),c.livelli.slice(0,p?.d))
      if (t.a) azioni++
      else astensioni++
      if (t.fineCoppia) {
        confronti++
        assert(t.a && t.n<t.finePrima && t.finePrima<t.fineCoppia && t.fineCoppia<=u.n)
      }
      const parziale=t.fineCoppia && t.limite>t.prima && u.livelli.length===p.d
      assert.equal(u.m,parziale?t.proposte[t.a-1].m:u.livelli.at(-1).m)
      scelte.add(u.m)
      let valore=0
      if (u.m!==c.m) {
        cambi++
        const old=valori[c.m],nuova=valori[u.m],delta=nuova.cp-old.cp
        if ((old.prova && nuova.prova) || (old.stabile && nuova.stabile && Math.abs(delta)>=40))
          valore=Math.sign(delta)
      }
      assert.equal(a.y,valore)
      y.push(valore)
    }
    if (scelte.size>1) divergenti++
    assert.deepEqual(new Set(Object.keys(valori)),scelte.size>1?scelte:new Set())
    if (sviluppo && validazione.includes(r.famiglia)) continue
    nTrain++
    const f=famiglie[r.famiglia]??={n:0,possibili:0}
    f.n++
    const k=Math.max(0,...y)
    disponibili+=k
    f.possibili+=k
    y.forEach((v,j)=>{saldi[sviluppo?j+1:j]+=v})
    if (y.some(v=>v!==0)) esempi.push({id:r.id,y})
  }
  return {n,senzaPunto,senzaRivale,protezioni,azioni,ripieghiPVS:astensioni,confronti,cambi,divergenti,figli,terminali,nodi,profondi,
    conteggiati:nTrain,disponibili,saldi,famiglie,esempi}
}

const dati=read('esito.json'), g=read('margine.json')
const sviluppo=ricalcola('sviluppo')
assert.equal(sviluppo.conteggiati,g.n)
assert.equal(sviluppo.disponibili,g.oracolo)
assert.deepEqual(sviluppo.saldi,g.fisse.map(a=>a.saldo))
const differenza=sviluppo.disponibili-Math.max(...sviluppo.saldi)
assert.equal(differenza,g.differenza)
assert.equal(dati.provaFinale,100*differenza>=g.n)
const riepilogo={sviluppo,differenza,addestrare:dati.provaFinale}
if (dati.provaFinale) {
  const campione=new Map()
  for (const s of record('costo/registro.gz').sessioni)
    for (const {id,tipo,raw} of s.risposte) if (id) {
      if (!campione.has(id)) campione.set(id,{})
      campione.get(id)[tipo]=raw
    }
  assert.equal(campione.size,120)
  const finale=ricalcola('finale',campione)
  assert.deepEqual(finale.saldi,[dati.attivo.saldo,dati.fisso.saldo])
  const tempi=k=>[...campione.values()].reduce((s,r)=>s+r[k].ns,0)
  const [a,b]=finale.saldi
  assert.equal(dati.promettente,a>0 && a>b && 10*tempi('attivo')<=11*tempi('C'))
  Object.assign(riepilogo,{finale,promettente:dati.promettente})
}
console.log(JSON.stringify(riepilogo,null,2))
