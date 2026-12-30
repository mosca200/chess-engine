import test from 'node:test'
import assert from 'node:assert/strict'
import { p, permuta } from '../auto01/comune.mjs'
import { id, orbita } from '../auto04/diagnosi.mjs'
import { scegliStorie, proponi, esempi } from './strategia.mjs'

// Posizioni sintetiche distinte. Gli esiti e le valutazioni sono inventati.
function posizione(i,turno) {
  const righe=Array.from({length:4},()=>Array(8).fill('.'))
  for(let f=0;f<8;f++) {
    righe[i%4][f]='P'
    i=Math.floor(i/4)
  }
  const corpo=righe.map(a=>a.join('').replace(/\.+/g,s=>s.length)).join('/')
  return '4k3/pppppppp/8/'+corpo+'/4K3 '+turno+' - - 0 1'
}
function campione(ciclo,genitore='C') {
  const base=1000*ciclo
  const pool=Array.from({length:200},(_,i)=>{
    const colore=i%2?'b':'w', partita=1+Math.floor(i/20)
    const ricerca=.5+(i&2 ? .22 : .05)
    return {partita,ply:1+i%20,colore,fen:posizione(base+i,colore),esito:partita%3/2,
      oscillazione:i%2?70:5,previsione:.5,ricerca,seguito:ricerca+(i%8<4?0:i%2 ? .1 : -.1)}
  })
  const analisi=pool.slice(0,128).map((r,i)=>{
    const turno=r.colore==='w'?'b':'w'
    const figli=[0,1].map(j=>({fen:posizione(base+300+i*2+j,turno),cp:100*(j+1),stabile:true}))
    return {id:id(r),confronto:{y:i%5===0?1:-1},figli}
  })
  analisi[0].figli[0].fen=pool[1].fen
  return {ciclo,genitore,pool,analisi}
}
const v=()=>0
const memoria=[campione(1),campione(2)]
const iniziali=proponi('D',1,memoria.slice(0,1),[],v)
function riscontri(k) {
  return iniziali.proposte.map((h,i)=>({...h,studioPrima:.1,studioDopo:.09,
    controlloPrima:.1,controlloDopo:.1-k*.01*(i===3?1:-1),punti:i===0?16:null}))
}
const ricetta=({gruppo,segnale,correzione})=>[gruppo,segnale,correzione]
const chiavi=x=>x.proposte.map(ricetta)

test('a dati, pesi e semi identici il riscontro precedente cambia le proposte di D',()=>{
  const a=proponi('D',2,memoria,riscontri(1),v)
  const b=proponi('D',2,memoria,riscontri(-1),v)
  assert.deepEqual(a,proponi('D',2,structuredClone(memoria),riscontri(1),v))
  assert.deepEqual(a.senzaRiscontro,b.senzaRiscontro)
  assert.deepEqual(a.senzaRiscontro,proponi('D',2,memoria,[],v).proposte)
  assert.deepEqual(a.proposte.map(x=>x.semeTraining),b.proposte.map(x=>x.semeTraining))
  assert.notDeepEqual(chiavi(a),chiavi(b))
  assert.deepEqual(iniziali.senzaRiscontro,iniziali.proposte)
  assert.equal(a.previsioni.length,45)
  assert.equal(a.proposte[1].motivo,'Incertezza')
  assert.equal(new Set(chiavi(a).map(JSON.stringify)).size,4)
  const con=riscontri(1)
  con[3].controlloDopo=.15 // Anche un'ipotesi non mandata in sfida conta.
  assert.notDeepEqual(a.previsioni,proponi('D',2,memoria,con,v).previsioni)
})
test('le rianalisi passate orientano D e lasciano il sorteggio uniforme di R invariato',()=>{
  const passata=memoria.slice(0,1), alternativa=structuredClone(passata), {pool}=memoria[1]
  alternativa[0].analisi.forEach((r,i)=>r.confronto.y=i%4===0?1:0)
  const a=scegliStorie('D',2,pool,passata,riscontri(1))
  const b=scegliStorie('D',2,pool,alternativa,riscontri(1))
  assert.notDeepEqual(a.scelte,b.scelte)
  assert.deepEqual(a.senzaRiscontro,b.senzaRiscontro)
  assert.equal(new Set(a.scelte).size,128)
  const r=scegliStorie('R',2,pool,passata,riscontri(1))
  assert.deepEqual(r.scelte,permuta(pool,15210).slice(0,128).map(id))
  assert.deepEqual(r.scelte,scegliStorie('R',2,pool,alternativa,riscontri(-1)).scelte)
  const z=proponi('R',2,memoria,riscontri(1),v)
  assert.deepEqual(z.proposte,proponi('R',2,memoria,riscontri(-1),v).proposte)
  assert.deepEqual(z.proposte.map(h=>h.semeTraining),proponi('D',2,memoria,[],v).proposte.map(h=>h.semeTraining))
  assert.deepEqual(chiavi(z),z.previsioni.slice(0,4).map(ricetta))
})
test('dopo un rifiuto si rivedono le vecchie partite, con massa uguale e senza duplicati',()=>{
  const dati=esempi(memoria,iniziali.proposte[0],v)
  assert.equal(dati.length,2*(200+256-1))
  assert.equal(new Set(dati.map(x=>orbita(x.fen))).size,dati.length)
  const pesi=new Map(dati.map(x=>[x.fen,x.peso]))
  for(const {pool,analisi} of memoria) for(const [partita,righe] of Map.groupBy(pool,r=>r.partita)) {
    const fens=new Set(righe.map(r=>r.fen))
    for(const a of analisi.filter(x=>x.id.startsWith(partita+'/'))) for(const f of a.figli) fens.add(f.fen)
    assert(Math.abs(1-[...fens].reduce((s,k)=>s+pesi.get(k),0))<1e-12)
  }
})
test('la rivale non eredita il risultato e si distinguono i genitori delle stime',()=>{
  const m=structuredClone(memoria)
  const h={gruppo:4,segnale:'misto',correzione:.5}
  const trova=(d,fen)=>d.find(r=>r.fen===fen).obiettivo
  const {figli}=m[0].analisi[0]
  const prima=esempi(m,h,v)
  assert.equal(trova(prima,figli[1].fen),.5+.5*(p(200)-.5))
  const altra=structuredClone(m)
  altra[0].pool[0].esito=1
  const dopo=esempi(altra,h,v)
  assert.notEqual(trova(prima,figli[0].fen),trova(dopo,figli[0].fen))
  assert.equal(trova(prima,figli[1].fen),trova(dopo,figli[1].fen))
  altra[1].genitore='D11'
  const nuovo=esempi(altra,h,()=>0)
  assert.equal(trova(nuovo,figli[1].fen),.5+.5*.7*(p(200)-.5))
})
test('una rivale trasposta non sposta una posizione di verifica in un altro incontro',()=>{
  const normale=campione(1), altra=structuredClone(normale)
  const fen=altra.pool[22].fen
  altra.analisi[0].figli[1].fen=fen
  const trova=m=>esempi([m],iniziali.proposte[0],v).find(x=>x.fen===fen)
  assert.deepEqual(trova(normale),trova(altra))
})
