// Secondo conteggio dai PGN e dagli archivi, senza esecuzione dei motori.
// Non importa il banco, il selettore o il calcolo del verdetto.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'

const raw = f => readFileSync(new URL(f, import.meta.url))
const leggi = f => JSON.parse(f.endsWith('.gz') ? gunzipSync(raw(f)) : raw(f))
const sha = b => createHash('sha256').update(b).digest('hex')
const v = leggi('esito.json')
const p = leggi('piano.json')
assert.equal(p.limiti.flussi,12)
const pesi = leggi('modelli.json')
for (const n of ['G1','G2','R']) {
  assert.equal(sha(raw(n+'/rete.bin')),pesi[n])
  const meta=leggi(n+'/training.json')
  if(n!=='G1') assert.equal(meta.partenza,pesi.G1)
  assert.equal(meta.sha256,pesi[n])
  assert.equal(meta.parita.tolleranzaCp,0)
}

// Mulberry32 del piano, con aritmetica BigInt e tagli a 32 bit.
function estrattore() {
  let s=11050n
  const u=x=>BigInt.asUintN(32,x)
  return n=>{
    s=u(s+0x6d2b79f5n)
    let z=u((s^(s>>15n))*(s|1n))
    z=u(z^(z+(z^(z>>7n))*(z|61n)))
    return Number((u(z^(z>>14n))*BigInt(n))>>32n)
  }
}
const gruppo={sviluppo:[],G1:[],C:[],R:[]}
const unici=new Set()
const simultanee={}
for(const fase of ['sviluppo','finale']){
  const programma=leggi(fase==='sviluppo'?'sviluppo.json':'calendario-finale.json')
  const pgn=gunzipSync(raw(fase+'/partite.pgn.gz')).toString('utf8')
  const parti=pgn.trim().split(/\r?\n\r?\n(?=\[Event ")/)
  assert.equal(parti.length,programma.length)
  const finestre=new Map()
  for (const [j, testo] of parti.entries()) {
    const tag=Object.fromEntries([...testo.matchAll(/^\[(\w+) "([^"]+)"\]/gm)].map(m=>[m[1],m[2]]))
    const r=programma[j], id=Number(tag.Round)
    assert.deepEqual([id,tag.White,tag.Black,tag.Result],[r.id,r.bianco,r.nero,testo.trimEnd().split(/\s+/).at(-1)])
    assert.equal(tag.Event,'PVS go nodes 262144')
    assert(!unici.has(id))
    unici.add(id)
    const punti={'1-0':2,'1/2-1/2':1,'0-1':0}[tag.Result]
    assert(Number.isInteger(punti))
    const key=fase==='sviluppo'?'sviluppo':r.avversario
    gruppo[key].push({f:r.famiglia, valore:r.bianco===r.avversario?2-punti:punti})
  }
  for(let i=0;i<programma.length;i+=32){
    const nome=String(programma[i].id).padStart(4,'0')
    const blocco=gunzipSync(raw(fase+'/uci/'+nome+'.jsonl.gz')).toString().trimEnd().split('\n')
    assert.equal(blocco.length,32)
    for(const [j,testo] of blocco.entries()){
      const g=JSON.parse(testo)
      assert.equal(g.id,programma[i+j].id)
      assert.equal(g.tempi.length,g.replies.length)
      for(const [k,[s,da,a]] of g.tempi.entries()) {
        const {go,ns}=g.replies[k]
        assert.equal(go,'go nodes 262144')
        if(!finestre.has(s)) finestre.set(s,[])
        if(a-ns<da+ns) finestre.get(s).push([a-ns,1],[da+ns,-1])
      }
    }
  }
  let massimo=0, durata=0
  for(const eventi of finestre.values()){
    eventi.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    let n=0, prima=0
    for(const [t,k] of eventi){
      if(n===12) durata+=t-prima
      prima=t
      n+=k
      massimo=Math.max(massimo,n)
    }
    assert.equal(n,0)
  }
  assert.equal(massimo,12)
  assert.equal(durata,leggi(fase+'/simultaneita.json').nsDodici)
  simultanee[fase]={massimo,durataNs:durata}
}
assert.equal(unici.size,512)
const serie={}
for(const [k,partite] of Object.entries(gruppo)){
  assert.equal(partite.length,128)
  const [vinte,patte,perse]=[2,1,0].map(v=>partite.filter(r=>r.valore===v).length)
  assert.deepEqual([vinte,patte,perse],[v[k].v,v[k].p,v[k].s])
  const punti=vinte+patte/2
  assert.equal(punti,v[k].punti)
  const famiglie=[...new Set(partite.map(r=>r.f))].sort().map(f=>partite.filter(r=>r.f===f))
  const cerca=estrattore(), repliche=[], conteggio=Array(257).fill(0)
  for(let i=0;i<10000;i++){
    let totale=0
    for(let j=0;j<famiglie.length;j++)
      for(const g of famiglie[cerca(famiglie.length)]) totale+=g.valore
    repliche.push(totale)
    conteggio[totale]++
  }
  assert.deepEqual(conteggio,v[k].bootstrap.istogramma)
  repliche.sort((a,b)=>a-b)
  const ic=[249,9749].map(n=>repliche[n]*100/256)
  assert.deepEqual(ic,v[k].ic)
  serie[k]={vinte,patte,perse,punti,ic}
}
const scelte=leggi('scelte.json')
const radice=r=>r.id+'/'+r.ply
const elenco=n=>new Set(scelte[n].map(radice))
for(const n of ['G2','R']) assert.equal(elenco(n).size,256)
assert.equal(scelte.G2.filter(r=>r.motivo==='esplorazione').length,64)
const overlap=elenco('G2').intersection(elenco('R'))
assert.deepEqual(overlap,new Set(scelte.comuni))
const confronti=leggi('confronti.json')
const cambi=leggi('cambi.json')
assert.equal(confronti.length,512-overlap.size)
assert.equal(cambi.length,256)
let massimo=0
for(const r of confronti) {
  const b=cambi.find(x=>radice(x)===radice(r))
  assert.equal(!!b,elenco('G2').has(radice(r)))
  assert.equal(r.nodi,r.giocata.nodi+r.rivale.nodi)
  assert(r.giocata.nodi<=1835008 && r.rivale.nodi<=1835008)
  const n=b?b.nodi:r.nodi
  assert(n>=r.nodi && n<=r.nodi+262144)
  massimo=Math.max(massimo,n)
}
assert(massimo<=4194304)
const tempi={C:0,G1:0,G2:0,R:0}
for(const s of leggi('costo.json.gz').sessioni)
  for(const r of s.risposte) if(r.indice) tempi[r.versione]+=r.ns
assert.deepEqual(tempi,leggi('costo.json').ns)
const candidato=serie.G1.punti>64 && serie.C.punti>64 && 10*tempi.G2<=11*tempi.C && !v.anomalie
const [lo,hi]=serie.R.ic
const selezione=lo>50&&lo<hi&&!v.anomalie
assert.equal(candidato,v.candidato)
assert.equal(selezione,v.selezione)
console.log(JSON.stringify({partite:unici.size,simultanee,serie,repliche:40000,tempi,
  comuni:overlap.size,radici:confronti.length,massimo,candidato,selezione},null,2))