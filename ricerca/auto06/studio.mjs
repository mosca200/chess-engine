import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { root, sha, permuta } from '../auto01/comune.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { Chess } from '../qualita/base.mjs'

const metodi=['PVS','AlphaBeta','SogliaConferma']
const perMetodo=f=>Object.fromEntries(metodi.map(m=>[m,f(m)]))
const classi=['invariata','dimostrata','stima','neutra','incerta']

// AUTO-03 ha un unico archivio per le due partizioni, privo dei giudizi.
// Si estraggono solo le righe marcate per l'apprendimento e si mantiene
// l'ordine degli ID d'origine, senza leggere dialoghi o esiti di AUTO-03.
export function studio() {
  const archivio=readFileSync(join(root,'runs/AUTO-03/sviluppo/campione.json.gz'))
  assert.equal(sha(archivio),'0112c0ead6a6034c2e94263ac8d731abc79e2780ac6237bc274138b61ca45006')
  const {righe}=JSON.parse(gunzipSync(archivio))
  const storie=ricostruisci(righe.filter(r=>r.validazione===false))
  assert.equal(storie.length,5920)
  const partite=Map.groupBy(storie,r=>r.partita)
  assert.equal(partite.size,370)
  for(const g of partite.values()) assert.equal(g.length,16)
  const costo=campioneCosto(storie)
  return {storie,costo}
}

// Le 16 storie della stessa partita devono essere prefissi della più lunga.
// Un solo rigioco da startpos permette di verificarle tutte, inclusi i
// contatori della FEN. L'orbita non distingue i contatori.
export function ricostruisci(righe) {
  const viste=new Set(), gruppi=Map.groupBy(righe,r=>r.partita)
  for(const [partita,gruppo] of gruppi) {
    assert(Number.isSafeInteger(partita) && partita>=1 && partita<=480)
    gruppo.sort((a,b)=>a.ply-b.ply)
    const b=new Chess(), lunga=gruppo.at(-1)
    let j=0
    for(const r of gruppo) {
      assert(r.validazione===false && r.famiglia===lunga.famiglia)
      assert(!['englishopening','frenchdefense'].includes(r.famiglia))
      assert.equal(r.storia.length+1,r.ply)
      assert.deepEqual(r.storia,lunga.storia.slice(0,r.ply-1))
      while(j<r.storia.length) {
        const m=r.storia[j++]
        assert.equal(b.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]}).lan,m)
      }
      assert.equal(b.fen(),r.fen)
      assert.equal(keys(r.fen).orbit,r.orbita)
      assert(!viste.has(r.orbita))
      viste.add(r.orbita)
    }
  }
  return righe.map(({id,partita,ply,famiglia,fen,storia},i)=>{
    assert(Number.isSafeInteger(id) && id>(i ? righe[i-1].id : 0))
    return {id:'S/'+id,storia,fen,famiglia,partita,ply}
  })
}

export function campioneCosto(storie) {
  const gruppi=Map.groupBy(storie,r=>r.famiglia)
  const nomi=[...gruppi.keys()].sort()
  assert.equal(nomi.length,8)
  const estratte=nomi.flatMap((f,i)=>permuta(gruppi.get(f),16031+100*i).slice(0,15))
  const costo=permuta(estratte,16831).map(r=>r.id)
  assert.equal(new Set(costo).size,120)
  return costo
}

function esamina({mosse,giudizi}) {
  for(const m of metodi) assert.match(mosse[m],/^[a-h][1-8][a-h][1-8][qrbn]?$/)
  const mosseDistinte=new Set(metodi.map(m=>mosse[m])).size
  const valori={PVS:0}
  for(const m of metodi.slice(1)) {
    const {classe,y}=giudizi[m]
    assert(classi.includes(classe) && [-1,0,1].includes(y))
    assert.equal(classe==='invariata',mosse[m]===mosse.PVS)
    if(!['dimostrata','stima'].includes(classe)) assert(y===0)
    if(classe==='stima') assert(y!==0)
    valori[m]=y
  }
  if(mosse.AlphaBeta===mosse.SogliaConferma)
    assert.deepEqual(giudizi.AlphaBeta,giudizi.SogliaConferma)
  const massimo=Math.max(...Object.values(valori))
  const migliori=metodi.filter(m=>valori[m]===massimo)
  return {mosse,giudizi,valori,massimo,migliori,mosseDistinte}
}

function sintetizza(righe) {
  const n=righe.length
  assert(n>0)
  const conta=f=>righe.filter(f).length
  const somma=f=>righe.reduce((s,x)=>s+f(x),0)
  const identiche=conta(x=>x.mosseDistinte===1), divergenti=n-identiche
  const treMosse=conta(x=>x.mosseDistinte===3), figli=2*divergenti+treMosse
  const saldi=perMetodo(m=>somma(x=>x.valori[m]))
  const massimo=somma(x=>x.massimo), migliorFisso=Math.max(...Object.values(saldi))
  const ottimiFissi=metodi.filter(m=>saldi[m]===migliorFisso)
  const margine=massimo-migliorFisso
  const unico=perMetodo(m=>conta(x=>x.migliori.length===1 && x.migliori[0]===m))
  const pariDue={}
  for(const [i,m] of metodi.entries()) for(const b of metodi.slice(i+1)) {
    const pari=x=>x.migliori.length===2 && x.migliori[0]===m && x.migliori[1]===b
    const casi=conta(pari), stessaMossa=conta(x=>pari(x) && x.mosse[m]===x.mosse[b])
    pariDue[m+'+'+b]={casi,stessaMossa,mosseDiverse:casi-stessaMossa}
  }
  const pariTre=conta(x=>x.migliori.length===3)
  assert.equal(metodi.reduce((s,m)=>s+unico[m],0)+
    Object.values(pariDue).reduce((s,v)=>s+v.casi,0)+pariTre,n)
  const dettagli=Object.fromEntries(metodi.slice(1).map(m=>{
    const guadagni=conta(x=>x.valori[m]>0), regressioni=conta(x=>x.valori[m]<0)
    const esiti=Object.fromEntries(classi.map(c=>[c,conta(x=>x.giudizi[m].classe===c)]))
    const cambi=n-esiti.invariata
    assert.equal(guadagni-regressioni,saldi[m])
    return [m,{cambi,guadagni,regressioni,senzaSaldo:cambi-guadagni-regressioni,classi:esiti}]
  }))
  const divari=perMetodo(m=>massimo-saldi[m])
  assert(margine>=0 && margine<=massimo)
  return {n,identiche,divergenti,treMosse,figli,saldi,massimo,migliorFisso,ottimiFissi,
    margine,perCento:100*margine/n,unico,pariDue,pariTre,metodi:dettagli,divari}
}

export function margine(storie,righe) {
  assert.equal(storie.length,righe.length)
  const indice=new Map(righe.map(r=>[r.id,r]))
  assert.equal(indice.size,righe.length)
  const risultati=storie.map(({id,famiglia})=>{
    const r=indice.get(id)
    assert(indice.delete(id),'ID assente o ripetuto '+id)
    return {famiglia,...esamina(r)}
  })
  const totale=sintetizza(risultati)
  const riferimento=totale.ottimiFissi[0], famiglie={}
  for(const [nome,gruppo] of Map.groupBy(risultati,r=>r.famiglia)) {
    const dati=sintetizza(gruppo)
    famiglie[nome]={...dati,contributo:dati.divari[riferimento]}
  }
  assert.equal(Object.values(famiglie).reduce((s,r)=>s+r.contributo,0),totale.margine)
  // Una scelta netta ogni cento, sempre sul campione integrale.
  const soglia=Math.ceil(storie.length/100)
  return {...totale,riferimento,famiglie,soglia,prosegue:totale.margine>=soglia}
}
