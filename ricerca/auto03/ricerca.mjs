import assert from 'node:assert/strict'
import { join } from 'node:path'
import { open } from '../banco/sessione.mjs'
import { parse } from '../banco/risposta.mjs'
import { root, modello, go, opzioni } from '../auto01/comune.mjs'
import { position } from '../banco/partite.mjs'
import { predici, scegli } from './modello.mjs'

export const out=join(root,'runs/AUTO-03'), quota=go, minimo=65536
const file=join(out,'modello.txt')
export function motore(tipo) {
  const m=modello(tipo==='C'?'C':'spento')
  if (tipo==='H') m.args.push('--heuristic')
  else if (tipo==='A'||tipo==='I') m.args.push(tipo==='A'?'--allocate':'--advise',file)
  else assert(['C','spento'].includes(tipo))
  return m
}
export function apri(tipo) {
  const {exe,args}=motore(tipo)
  return open(exe,{args,timeoutMs:120000})
}
export async function interroga(uci,storia,tipo,credito,nodi=quota) {
  const options=[...opzioni]
  if (!['C','spento'].includes(tipo)) options.push('credito '+credito)
  await uci.ready(options)
  const q={position:position(storia),go:'go nodes '+nodi,timeoutMs:120000}
  return {...q,...await uci.search(q)}
}

const clip=x=>Math.max(-128,Math.min(128,Math.trunc(x)))||0
const quota128=(a,b)=>Math.min(128,Math.floor(128*a/Math.max(1,b)))
export const punto=levels=>levels.find(l=>l.nodes>=minimo && l.nodes<quota && l.depth<128)
export function segnali(livelli) {
  const p=punto(livelli)
  if (!p) return null
  const d=p.depth, prev=livelli[d-2]??p, old=livelli[d-3]??prev
  const n=p.nodes, prima=d>1?prev.nodes:0, costo=n-prima, passato=prima-(d>2?old.nodes:0)
  let cambi=0,somma=0,freq=0,serie=0,alto=p.lower,basso=p.lower
  for (const [i,l] of livelli.slice(0,d).entries()) {
    alto=Math.max(alto,l.lower)
    basso=Math.min(basso,l.lower)
    freq+=Number(l.move===p.move)
    serie=l.move===p.move?serie+1:0
    if (i) {
      cambi+=Number(l.move!==livelli[i-1].move)
      somma+=Math.abs(l.lower-livelli[i-1].lower)
    }
  }
  return [clip(12*d),quota128(n,quota),quota128(costo,quota),quota128(costo,n),
    quota128(prima,quota),quota128(costo,8*passato),quota128(quota-n,4*costo),
    quota128((quota-n)*passato,costo*costo),quota128((2*quota-n)*passato,costo*costo),
    clip(p.lower/4),clip(Math.abs(p.lower)/4),clip(p.lower-prev.lower),clip(Math.abs(p.lower-prev.lower)),
    clip(p.lower-old.lower),clip(alto-basso),clip(somma/d),quota128(freq,d),quota128(cambi,d),
    clip(24*serie),128*Number(d>1 && p.move===prev.move)]
}
export function regola(levels,credito) {
  const p=punto(levels)
  if (!p || p.depth<2) return 1
  if (p.move===levels[p.depth-2].move) return 0
  return credito>=quota?2:1
}

const tag='info string auto03 '
export function valuta(raw,tipo,credito,model) {
  assert(Number.isSafeInteger(credito)&&credito>=0)
  assert(['C','spento','H','A','I'].includes(tipo))
  const diag=raw.lines.filter(l=>l.startsWith(tag)), attiva=['H','A','I'].includes(tipo)
  assert.equal(diag.length,Number(attiva))
  const canoniche=raw.lines.filter(l=>!l.startsWith(tag))
  assert(!canoniche.some(l=>/limite di sicurezza|term[i]nal |errore |auto02/.test(l)))
  const v=parse({lines:canoniche,ns:raw.ns},'PVS')
  assert.equal(v.ttbytes,125829120)
  assert(v.levels.length && v.levels.every(l=>l.lower===l.upper))
  const p=punto(v.levels), h=regola(v.levels,credito)
  const x=attiva?segnali(v.levels):null, inferenza=x && tipo!=='H'
  const s=inferenza?predici(model,x):null
  const consiglio=inferenza?scegli(model,x,credito):tipo==='H'?h:1
  const a=tipo==='I'?1:consiglio
  const traccia={d:p?.depth??0,n:p?.nodes??0,a,h,credito,consiglio,x,s}
  if (attiva) assert.deepEqual(JSON.parse(diag[0].slice(tag.length)),traccia)
  assert([0,1,2].includes(a) && (p || a===1) && (a!==2 || credito>=quota))
  const limite=a===0?p.nodes:a*quota
  assert(v.nodes===limite || (v.decisions===128 && v.nodes>0 && v.nodes<limite))
  if (a===0) assert.equal(v.decisions,p.depth)
  assert(v.nodes<=credito+quota)
  return {...v,canoniche,traccia}
}
