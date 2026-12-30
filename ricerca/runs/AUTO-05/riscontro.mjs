// Verifica documentale separata dal programma dell'esperimento.
// Legge i soli file della consegna. Nessun motore o modulo di addestramento.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { verificaBanco } from './verifica-banco.mjs'

const out=import.meta.dirname
const bytes=n=>readFileSync(join(out,n))
const sha=b=>createHash('sha256').update(b).digest('hex')
const leggi=n=>JSON.parse(n.endsWith('.gz')?gunzipSync(bytes(n)):bytes(n))
const media=v=>v.reduce((a,b)=>a+b)/v.length
const vicino=(a,b)=>assert(Math.abs(a-b)<1e-12)
const pesi=bytes('../P03-01/C.pesi').toString().trim().split(/\s+/).slice(1).map(Number)
assert.deepEqual(pesi,[5,3,3,17,-2,4,200])
const firme={C:sha(bytes('../P03-01/C.pesi'))}, reti={C:null}
const piano=leggi('piano.json')
assert.equal(firme.C,piano.eseguibili.pesi)
const tempi=leggi('tempi.json')
assert.equal(tempi.stato,'conclusa')
assert(tempi.ms<=7200000 && tempi.impronta===sha(bytes('piano.json')))
assert.equal(tempi.ms,tempi.fasi.reduce((s,f)=>s+f.ms,piano.preparazioneMs))

// Lettura autonoma di C e delle otto unità, orientata al Bianco.
function posizione(fen) {
  const [board,turno,diritti,ep]=fen.split(' ')
  const ingressi=[782,turno==='w'?768:769], pedoni=[]
  for(const a of diritti) if(a!=='-') ingressi.push(770+'KQkq'.indexOf(a))
  if(ep!=='-') ingressi.push(774+ep.charCodeAt(0)-97)
  let materiale=0,base=0,re=0,sq=0
  for(const c of board.split('/').reverse().join('')) {
    if(+c) {sq+=+c;continue}
    const x=sq%8,y=sq>>3,z='PNBRQKpnbrqk'.indexOf(c)
    const s=z<6?1:-1,r=s>0?y:7-y, centro=14-Math.abs(7-2*x)-Math.abs(7-2*y)
    const t=z%6, valore=[100,320,330,500,900,0][t]
    base+=s*valore
    if(t) materiale+=valore
    if(!t) {base+=s*(centro+r*pesi[0]);pedoni.push({s,x,y,r})}
    if(t===1 || t===2) base+=s*centro*pesi[t]
    if(t===3 && r===6) base+=s*pesi[3]
    if(t===5) re+=s*centro
    ingressi.push(64*z+sq++)
  }
  assert.equal(sq,64)
  base+=re*pesi[materiale>1800?4:5]
  for(const {s,x,y,r} of pedoni) {
    if(!pedoni.some(a=>s*(a.y-y)>0 && (a.x===x || (s!==a.s && Math.abs(a.x-x)===1))))
      base+=s*[0,0,0,5,15,30,60,0][r]*pesi[6]/100
  }
  return {base:Math.max(-28000,Math.min(28000,base)),ingressi}
}
function stima({base,ingressi},w) {
  let somma=0
  if(w) {
    somma=w[6272]
    for(let j=0;j<8;j++) {
      const z=ingressi.reduce((s,k)=>s+w[k*8+j],0)
      somma+=w[6264+j]*Math.min(1,Math.max(0,z/1024))
    }
  }
  const delta=Math.sign(somma)*Math.min(96,Math.round(Math.abs(somma)))
  return 1/(1+Math.exp(-(base+delta)/180))
}
function perdita(pool,genitore,nome) {
  const famiglie=Map.groupBy(pool,r=>r.famiglia)
  return media([...famiglie.values()].map(g=>{
    const partite=Map.groupBy(g,x=>x.partita)
    return media([...partite.values()].map(a=>media(a.map(r=>{
      const x=posizione(r.fen)
      vicino(stima(x,reti[genitore]),r.previsione)
      const q=stima(x,reti[nome])
      return ((q-r.seguito)**2+(q-r.esito)**2)/2
    }))))
  }))
}

function pgn(fase) {
  const {partite,ruoli}=leggi(fase+'/calendario.json')
  const testi=gunzipSync(bytes(fase+'/partite.pgn.gz')).toString().trim().split(/\n\n(?=\[Event )/)
  assert.equal(testi.length,partite.length)
  const giochi=testi.map((s,i)=>{
    const tags=Object.fromEntries([...s.matchAll(/^\[(\w+) "([^"]+)"\]$/gm)].map(z=>[z[1],z[2]]))
    const {bianco,nero,famiglia,apertura}=partite[i]
    assert.deepEqual([tags.White,tags.Black,+tags.Round],[bianco,nero,i+1])
    const p={'1-0':1,'0-1':0,'1/2-1/2':.5}[tags.Result]
    assert(p!=null)
    return {bianco,nero,famiglia,apertura,p}
  })
  return {giochi,ruoli}
}
function punti(voti,attesi) {
  const [vinte,patte,perse]=[1,.5,0].map(v=>voti.filter(p=>p===v).length)
  assert.deepEqual([vinte,patte,perse,vinte+patte/2],[attesi.vinte,attesi.patte,attesi.perse,attesi.punti])
  return vinte+patte/2
}

let parita=0, passi=0
const linee={D:['C'],R:['C']}, cicli=[]
for(let i=1;i<=6;i++) {
  const dir='ciclo'+i+'/', {decisioni,feedback}=leggi(dir+'decisioni.json')
  const sintesi=leggi(dir+'sintesi.json'), sfida=pgn('sfida'+i)
  const memoria=leggi(dir+'memoria.json'), varianti=leggi(dir+'varianti.json')
  const ciclo={ciclo:i,riusi:sintesi.riusi}
  for(const k of ['D','R']) {
    const padre=linee[k].at(-1), d=decisioni[k], cartella=dir+k+'/'
    assert.equal(d.genitore,padre)
    assert.equal(memoria[k].length,i)
    if(i>1) assert.deepEqual(memoria[k].slice(0,-1),leggi('ciclo'+(i-1)+'/memoria.json')[k])
    const scelte=leggi(cartella+'scelte.json')
    assert.equal(new Set(scelte.scelte).size,128)
    assert.equal(scelte.sha256,firme[padre])
    const h=leggi(cartella+'ipotesi.json')
    assert.equal(h.origini.length,i)
    assert(h.origini.every(x=>x.ritenute>0))
    assert.equal(h.proposte.length,4)
    const selezione=leggi(cartella+'selezione.json'), errori=[]
    const {pool:studio}=leggi(scelte.campioneFile)
    const fonte=leggi('controllo'+i+'/calendario.json').ruoli[k].fonte
    const {pool:controllo}=leggi(dir+fonte+'/controllo.json.gz')
    const s0=perdita(studio,padre,padre), c0=perdita(controllo,padre,padre)
    for(const [j,z] of h.proposte.entries()) {
      const nome=z.nome, bin=bytes(nome+'/rete.bin'), t=leggi(nome+'/training.json')
      assert.equal(nome,k+i+(j+1))
      assert.equal(t.genitore,padre==='C'?null:firme[padre])
      assert.equal(t.seme,15041+100*i+j)
      assert.equal(t.passi,120)
      assert.match(t.ambiente.gpu,/RTX 3090/)
      assert.equal(t.parita.erroreMassimoCp,0)
      assert.equal(t.parita.n,t.n)
      assert(t.parita.rispettoGenitore>0)
      parita+=t.n
      passi+=t.passi
      assert.equal(bin.length,12554)
      assert.equal(bin.subarray(0,8).toString(),'ANDNET01')
      firme[nome]=sha(bin)
      assert.equal(t.sha256,firme[nome])
      assert.equal(varianti[nome].sha256,t.sha256)
      const uso=leggi(nome+'/uso.json')
      assert(uso.firma===t.sha256 && uso.prima!==uso.dopo)
      reti[nome]=Array.from({length:6273},(_,j)=>bin.readInt16LE(8+2*j))
      const s=perdita(studio,padre,nome), c=perdita(controllo,padre,nome)
      const prova=selezione.prove[j], f=feedback[k][4*(i-1)+j]
      assert.equal(f.nome,nome)
      for(const [valore,prima,dopo] of [[prova.studio,s0,s],[prova.controllo,c0,c]]) {
        vicino(valore.prima,prima)
        vicino(valore.dopo,dopo)
        vicino(valore.delta,prima-dopo)
      }
      vicino(f.studioDopo,s)
      vicino(f.controlloDopo,c)
      assert.equal(f.punti,nome===d.scelta?d.punti:null)
      errori.push({nome,studio:s,controllo:c})
    }
    const scelta=errori.toSorted((a,b)=>a.controllo-b.controllo)[0]
    assert.equal(scelta.nome,d.scelta)
    const {inizio,fine,inversa}=sfida.ruoli[k]
    const serie=sfida.giochi.slice(inizio,fine)
    assert.equal(serie.length,32)
    const p=punti(serie.map(({p},n)=>Boolean(n%2)===inversa?p:1-p),d)
    const nuova=!linee[k].some(x=>firme[x]===firme[d.scelta])
    const ammessa=nuova && p>16 && scelta.controllo<c0 && new Set(controllo.map(x=>x.famiglia)).size===4
    assert.equal(ammessa,d.accettata)
    if(ammessa) linee[k].push(d.scelta)
    assert.equal(d.prossimo,linee[k].at(-1))
    ciclo[k]={padre,s0,c0,errori,scelta:d.scelta,p,ammessa}
  }
  cicli.push(ciclo)
}

// Un blocco del rename ha lasciato il temporaneo completo. Verifichiamo
// entrambi i prefissi contro il registro definitivo, comprese le finestre UCI.
function ripresa() {
  const x=leggi('ripresa/riscontro.json')
  const registro=(nome,atteso)=>{
    const b=bytes('ripresa/'+nome+'.gz')
    assert.equal(sha(b),atteso)
    const t=gunzipSync(b).toString()
    assert.equal(t.slice(0,64),sha(t.slice(65)))
    return JSON.parse(t.slice(65))
  }
  const a=registro('prima',x.prima), b=registro('dopo',x.dopo), stato=registro('stato.json',x.stato)
  const primo=leggi('ripresa/progresso.json')
  assert.equal(primo.impronta,tempi.impronta)
  assert.equal(primo.ms,x.ms)
  assert.equal(tempi.avvii[1].prima,primo.ms)
  assert.deepEqual(tempi.fasi.slice(0,primo.fasi.length),primo.fasi)
  assert.deepEqual({...b,replies:b.replies.slice(0,-1),tempi:b.tempi.slice(0,-1)},a)
  assert.deepEqual([a.id,a.replies.at(-1).ply,b.replies.at(-1).ply,b.replies.at(-1).move],[182,75,76,'e4e3'])
  const righe=n=>gunzipSync(bytes('finale/'+n+'.jsonl.gz')).toString().trim().split('\n').map(s=>JSON.parse(s))
  const eventi=righe('eventi'), n=stato.eventi.length
  assert.deepEqual(eventi.slice(0,n),stato.eventi)
  assert.equal(eventi[n].modo,'interruzione')
  assert.deepEqual(eventi[n].attive,x.attive)
  assert.equal(stato.eventi.filter(e=>e.tipo==='chiusura').length,x.concluse)
  let turni=0
  for(let i=1;i<=x.avviate;i+=32) for(const g of righe('uci/'+String(i).padStart(4,'0'))) {
    const m=g.tempi.filter(t=>t[0]===1).length
    turni+=m
    if(g.id===182) {
      assert.deepEqual(g.tempi.slice(0,m),b.tempi)
      assert.deepEqual(g.replies.slice(0,m),b.replies)
      assert.equal(g.replies[m].ply,77)
    }
  }
  assert.equal(turni,x.turni)
  return {ms:primo.ms,turni,concluse:x.concluse,attive:Object.keys(x.attive).length,id:182,ripresaPly:77}
}
const incidente=ripresa()
const genealogia=leggi('genealogia.json'), risultato=leggi('esito.json')
assert.deepEqual(genealogia.linee,linee)
assert.deepEqual(genealogia.firme,firme)
const D=linee.D.at(-1), R=linee.R.at(-1), P=linee.D.at(-2)??null
const ruoli={C:'C',D,R,P}
assert.deepEqual(genealogia.prova.modelli,ruoli)
const unici=[...new Set(Object.values(ruoli).filter(Boolean).map(n=>firme[n]))]
const costo=leggi('costo.json'), storie=leggi('storie-costo.json')
const raw=gunzipSync(bytes('costo.gz')).toString()
assert.equal(raw.slice(0,65),sha(raw.slice(65))+'\n')
const {sessioni}=JSON.parse(raw.slice(65))
assert.equal(new Set(storie.map(r=>r.id)).size,60)
const durate={}, posti={}, precedenze={}
for(const v of unici) {
  durate[v]=0
  posti[v]=Array(unici.length).fill(0)
  precedenze[v]={}
}
for(const s of sessioni) {
  let fine=0
  for(const t of s.turni) {
    assert(t.da>=fine && t.a>=t.da+t.raw.ns && t.raw.ns>0)
    fine=t.a
  }
}
const turni=sessioni.flatMap(s=>s.turni.filter(t=>t.id))
assert.equal(turni.length,60*unici.length)
for(const storia of storie) {
  const misure=turni.filter(t=>t.id===storia.id)
  assert.deepEqual(new Set(misure.map(t=>firme[t.tipo])),new Set(unici))
  for(const [j,t] of misure.entries()) {
    assert.equal(t.raw.position,'position startpos moves '+storia.storia.join(' '))
    assert(t.raw.lines.at(-2).startsWith('info string total nodes 262144 '))
    const v=firme[t.tipo]
    durate[v]+=t.raw.ns
    posti[v][j]++
    if(j) {
      const dopo=precedenze[firme[misure[j-1].tipo]]
      dopo[v]=(dopo[v]??0)+1
    }
  }
}
for(const [nome,x] of Object.entries(costo.misure)) {
  const v=firme[nome]
  assert.equal(durate[v],x.ns)
  assert(posti[v].every(n=>n===60/unici.length))
  assert.equal(Object.keys(precedenze[v]).length,unici.length-1)
  assert(Object.values(precedenze[v]).every(n=>n===60/unici.length))
}

const chiavi=new Set(), prove={}
for(const [a,b] of [['D','C'],['D','P'],['D','R'],['R','C']]) {
  const nome=a+'-'+b, A=firme[ruoli[a]], B=firme[ruoli[b]]
  if(!B || A===B) {
    assert(!risultato.prove[nome])
    continue
  }
  chiavi.add([A,B].sort().join('/'))
  const giochi=pgn('finale').giochi.filter(g=>[A,B].includes(firme[g.bianco]) && [A,B].includes(firme[g.nero]))
  assert.equal(giochi.length,100)
  const valore=g=>firme[g.bianco]===A?g.p:1-g.p
  const p=punti(giochi.map(valore),risultato.prove[nome])
  const famiglie=[...Map.groupBy(giochi,g=>g.famiglia)].sort(([a],[b])=>a<b?-1:1)
  assert.equal(famiglie.length,10)
  const perFamiglia=famiglie.map(([,g])=>{
    assert.equal(g.length,10)
    const aperture=Map.groupBy(g,x=>x.apertura)
    assert.equal(aperture.size,5)
    for(const [x,y] of aperture.values()) assert(x.nero===y.bianco && x.bianco===y.nero)
    return g.map(valore).reduce((a,b)=>a+b)
  })
  let seme=15081
  function indice() {
    seme=(seme+1831565813)>>>0
    let x=Math.imul(seme^(seme>>>15),seme|1)
    x=x^(x+Math.imul(x^(x>>>7),x|61))
    return Math.floor(((x^(x>>>14))>>>0)*10/4294967296)
  }
  const bstrap=Array.from({length:10000},()=>Array.from({length:10},()=>perFamiglia[indice()]).reduce((a,b)=>a+b))
  bstrap.sort((a,b)=>a-b)
  const ic=[bstrap[249],bstrap[9749]]
  assert.deepEqual(ic,risultato.prove[nome].ic)
  prove[nome]={p,ic}
}
assert.equal(existsSync(join(out,'finale')),chiavi.size>0)
const candidato=Boolean(linee.D.length>=3 && prove['D-C']?.p>50 && prove['D-P']?.p>50 &&
  10*durate[firme[D]]<=11*durate[firme.C])
const [basso,alto]=prove['D-R']?.ic??[0,0]
const autonomia=linee.D.length>1 && basso>50 && basso<alto
assert.deepEqual([candidato,autonomia],[risultato.candidato,risultato.autonomia])
assert.equal(1008+100*chiavi.size,risultato.logiche)

// Conti descrittivi del rapporto. Per il confronto delle previsioni
// usiamo la medesima ricetta effettiva sia con sia senza calibrazione.
const riepilogo={}
for (const k of ['D','R']) {
  const campioni=[], classi={rivale:0,giocata:0,incerta:0,neutra:0,dimostrata:0,inversioni:0}
  let storie=0, ricette=0, posti=0
  for(const {ciclo,...v} of cicli) {
    const dir='ciclo'+ciclo+'/', h=leggi(dir+k+'/ipotesi.json'), s=leggi(dir+k+'/scelte.json')
    const t=leggi(dir+'sintesi.json')[k], a=v[k]
    classi.rivale+=t.miglioreRivale
    classi.giocata+=t.miglioreGiocata
    classi.inversioni+=t.inversioni
    for(const nome of ['neutra','incerta','dimostrata']) classi[nome]+=t.classi[nome]
    storie+=new Set(s.scelte).difference(new Set(s.senzaRiscontro)).size
    const codifica=x=>[x.gruppo,x.segnale,x.correzione].join('/')
    const prima=h.senzaRiscontro.map(codifica), dopo=h.proposte.map(codifica)
    posti+=prima.filter((r,i)=>dopo[i]!==r).length
    ricette+=new Set(prima).difference(new Set(dopo)).size
    for(const [j,{studio,controllo}] of a.errori.entries()) {
      const {previsione,anteprima}=h.proposte[j]
      const osservata=(a.c0-controllo)/Math.max(.001,a.c0)
      campioni.push({studio:(a.s0-studio)/Math.max(.001,a.s0),controllo:osservata,
        previsione,errore:Math.abs(osservata-previsione),erroreAnteprima:Math.abs(osservata-anteprima)})
    }
  }
  const medie=Object.fromEntries(Object.keys(campioni[0]).map(n=>[n,media(campioni.map(x=>x[n]))]))
  const miglioramenti=Object.fromEntries(['studio','controllo'].map(n=>[n,campioni.filter(x=>x[n]>0).length]))
  riepilogo[k]={classi,storieSostituite:storie,ricetteSostituite:ricette,postiCambiati:posti,medie,miglioramenti}
}

const banco=verificaBanco(out)
assert.equal(banco.partite,risultato.fisiche)
console.log(JSON.stringify({impronta:tempi.impronta,ms:tempi.ms,parita,passi,cicli,linee,
  prove,candidato,autonomia,incidente,riepilogo,banco},null,2))
