import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { hash, root, sha } from '../pilota/archivio.mjs'
import { leggiModello as leggi03, predici, scegli } from '../auto03/modello.mjs'
import { motore, quota as T } from '../auto03/ricerca.mjs'

const Q = 8192, S = Q * Q, intercetta = Q * (1 + 20 * 128)
const crediti = Object.freeze([0,T-1,T,T+1,2*T-1,2*T,2*T+1,3*T-1,3*T,3*T+1,4*T,64*T])
const intervallo = (a,b) => Object.freeze([a,b])
export const limiti = Object.freeze({
  dominio: 'AUTO-11/mutazione/v1', tentativi: 48, minimoPercento: 1,
  prezzo: 32, crediti, ingressiModificati: 3,
  intercettaNascosta: intervallo(512,2048), ingresso: intervallo(2,8),
  beneficio: intervallo(2,6), completamento: intervallo(32,128), costo: intervallo(16,64),
  intercettaBeneficio: intervallo(32768,131072)
})

function intero(n,max) {
  assert(Number.isSafeInteger(n) && Math.abs(n) <= max)
}

export function testo({prezzo,righe,finale}) {
  assert.equal(prezzo, limiti.prezzo)
  assert.equal(righe.length,16)
  for (const r of righe) {
    assert.equal(r.length,27)
    for (const [j,v] of r.entries()) intero(v,j===0 ? intercetta : Q)
  }
  assert.equal(finale.length,6)
  for (const v of finale) intero(v,S)
  return ['ANDREA03 20 16 6 '+prezzo,...righe.map(r => r.join(' ')),finale.join(' ')].join('\n')+'\n'
}

export function leggiModello(file) {
  const m = leggi03(file)
  assert.equal(m.prezzo,limiti.prezzo)
  return m
}

// Il testo canonico e la firma sono sufficienti anche dopo una ripresa.
// Non occorre conservare in memoria le matrici della sessione precedente.
function decodifica(p) {
  assert.equal(sha(p.testo),p.sha256)
  const righe = p.testo.trimEnd().split('\n').slice(1).map(s => s.split(' ').map(Number))
  const m = {prezzo:limiti.prezzo,finale:righe.pop(),righe}
  assert.equal(testo(m),p.testo)
  return m
}

export function proietta(righe) {
  const input = []
  let storie = 0
  for (const r of righe) {
    if (r.validazione !== false) continue
    storie++
    if (r.x === null) continue
    input.push(Object.freeze([...r.x]))
  }
  return {storie,input:Object.freeze(input)}
}

export function studio() {
  const b = readFileSync(join(root,'runs/AUTO-03/sviluppo/confronti.json.gz'))
  assert.equal(sha(b),'2b145b4657fefb8fb0d531d77d84383b4bab094c47681223d3799d512ee739c4')
  const {storie,input} = proietta(JSON.parse(gunzipSync(b)))
  assert.deepEqual([storie,input.length],[5920,5330])
  return input
}

// Una matrice di prova indipendente dal catalogo e dai punti di studio.
export function sintetici() {
  return Array.from({length:256},(_,i) => {
    const b = Buffer.from(sha('AUTO-11/test/'+i),'hex')
    const u = j => b[j]%129
    return [12*(4+b[0]%7),32+b[1]%96,u(2),u(3),u(4),u(5),u(6),u(7),u(8),
      b[9]-128,Math.abs(b[9]-128),b[10]-128,Math.abs(b[10]-128),b[11]-128,u(12),
      u(13),u(14),u(15),24*(1+b[16]%5),128*(b[17]%2)]
  })
}

export function firma(m,input) {
  assert(input.length>0)
  assert.equal(m.prezzo,limiti.prezzo)
  const azioni = Buffer.alloc(4*input.length)
  const conteggi = Array.from({length:4},()=>[0,0,0])
  for (const [i,x] of input.entries()) {
    assert(Array.isArray(x))
    for (let f=0;f<4;f++) {
      const a = scegli(m,x,f*T)
      azioni[4*i+f] = a
      conteggi[f][a]++
    }
  }
  return {firma:sha(azioni),conteggi,azioni}
}

export function distanza(a,b) {
  assert.equal(a.length,b.length)
  let d=0
  for (let i=0;i<a.length;i++) if (a[i]!==b[i]) d++
  return d
}

export function iniziale(file,input) {
  const m = leggiModello(file)
  const {firma:impronta,conteggi} = firma(m,input)
  const s = testo(m)
  assert.equal(sha(s),hash(file))
  return {id:'A',genitore:null,seme:null,tentativo:0,modifiche:[],sha256:sha(s),
    firma:impronta,conteggi,distanze:{},testo:s}
}

// Ogni tentativo è indipendente dai numeri già consumati dagli altri.
// Il verso si inverte al bordo, senza tentativi aggiuntivi o saturazioni.
function muta(modello,genitore,seme,id,tentativo) {
  const base = [limiti.dominio,seme,genitore.sha256,id,tentativo]
  let ordine=0
  const scegliIndice = n => Math.floor(n*Number.parseInt(sha(JSON.stringify([...base,ordine++])).slice(0,8),16)/2**32)
  const m = structuredClone(modello), modifiche = []
  function varia(riga,colonna,[min,max]) {
    const v = riga===16 ? m.finale : m.righe[riga]
    const limite = riga===16 ? S : colonna===0 ? intercetta : Q
    const prima = v[colonna]
    let delta = (min+scegliIndice(max-min+1))*(scegliIndice(2) ? 1 : -1)
    if (Math.abs(prima+delta)>limite) delta = -delta
    v[colonna] = prima+delta
    modifiche.push({riga,colonna,prima,dopo:v[colonna]})
  }
  varia(scegliIndice(16),0,limiti.intercettaNascosta)
  const posizioni = Array.from({length:320},(_,i)=>i)
  for (let j=0;j<limiti.ingressiModificati;j++) {
    const [p] = posizioni.splice(scegliIndice(posizioni.length),1)
    varia(Math.floor(p/20),1+p%20,limiti.ingresso)
  }
  for (const colonna of [21,22]) varia(scegliIndice(16),colonna,limiti.beneficio)
  varia(scegliIndice(16),23+scegliIndice(2),limiti.completamento)
  varia(scegliIndice(16),25+scegliIndice(2),limiti.costo)
  for (const colonna of [0,1]) varia(16,colonna,limiti.intercettaBeneficio)
  return {m,modifiche}
}

export function proponi({genitore,input,seme,ids,escludi=[]}) {
  assert(Number.isSafeInteger(seme) && seme>=0 && seme<2**32)
  assert(ids.length && ids.length===new Set(ids).size)
  const modello = decodifica(genitore), confronti = new Map()
  for (const p of [genitore,...escludi]) {
    const v = firma(decodifica(p),input)
    assert.equal(v.firma,p.firma)
    if (confronti.has(p.id)) assert.deepEqual(confronti.get(p.id),v.azioni)
    confronti.set(p.id,v.azioni)
  }
  const minimo = Math.ceil(4*input.length*limiti.minimoPercento/100)
  const proposte=[], scarti=[]
  for (const id of ids) {
    assert.match(id,/^[a-zA-Z0-9_-]+$/)
    assert(!confronti.has(id))
    for (let tentativo=1;tentativo<=limiti.tentativi;tentativo++) {
      const {m,modifiche} = muta(modello,genitore,seme,id,tentativo)
      const s = testo(m)
      const {firma:impronta,conteggi,azioni} = firma(m,input)
      const distanze = Object.fromEntries([...confronti].map(([k,a])=>[k,distanza(azioni,a)]))
      const p = {id,genitore:genitore.id,seme,tentativo,modifiche,sha256:sha(s),firma:impronta,conteggi,distanze}
      if (Object.values(distanze).some(d=>d<minimo)) {
        scarti.push(p)
        continue
      }
      proposte.push({...p,testo:s})
      confronti.set(id,azioni)
      break
    }
    if (!confronti.has(id)) {
      const diagnosi = {id,genitore:genitore.id,sha256Genitore:genitore.sha256,seme,ids,limiti,minimo,proposte,scarti}
      throw Object.assign(Error('Filtro di diversità esaurito per '+id),{code:'ESAURITO',diagnosi})
    }
  }
  return {proposte,scarti}
}

export function parita(file,politica,input,offline=false) {
  const m = leggiModello(file)
  assert.equal(hash(file),politica.sha256)
  const v = firma(m,input)
  assert.equal(v.firma,politica.firma)
  assert.deepEqual(v.conteggi,politica.conteggi)
  let richieste='', atteso=''
  for (const [i,x] of input.entries()) {
    const valori = x.join(' '), uscite = predici(m,x).join(' ')
    for (const c of crediti) {
      richieste+=c+' '+valori+'\n'
      const a = v.azioni[4*i+Math.min(3,Math.floor(c/T))]
      assert.equal(scegli(m,x,c),a)
      atteso+=uscite+' '+a+'\n'
    }
  }
  if (!offline) {
    const reale = execFileSync(motore('A').exe,['--forecast',file],{
      windowsHide:true, input:richieste, encoding:'utf8', maxBuffer:32*1024*1024, timeout:120000
    }).replaceAll('\r\n','\n')
    assert(reale===atteso,'Parità C++20 fallita per '+politica.id)
  }
  return {modello:politica.sha256,firma:v.firma,crediti,righe:input.length*crediti.length,
    richieste:sha(richieste),risposte:sha(atteso)}
}
