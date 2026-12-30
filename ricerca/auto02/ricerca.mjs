import assert from 'node:assert/strict'
import { join } from 'node:path'
import { open } from '../banco/sessione.mjs'
import { compare, parse } from '../banco/risposta.mjs'
import { position } from '../banco/partite.mjs'
import { Chess } from '../qualita/base.mjs'
import { ricostruisci } from '../auto01/scelte.mjs'
import { root, modello, cerca, controlla, go } from '../auto01/comune.mjs'
import { predici, scegli } from './modello.mjs'

const file = join(root,'runs/AUTO-02/modello.txt')
const tag = 'info string auto02 '
const profondo = 2097152
export function apri(tipo) {
  const {exe,args} = modello(tipo === 'C' ? 'C' : 'spento')
  if (tipo === 'attivo' || tipo === 'ignora') args.push(tipo === 'attivo' ? '--selector' : '--ignore', file)
  else if (tipo !== 'C' && tipo !== 'spento') {
    assert.match(tipo,/^[0-3]$/)
    args.push('--priority',tipo)
  }
  return open(exe, {args,timeoutMs:120000})
}

const punto = v => v.levels.find(l => l.nodes >= 65536 && l.nodes < go && l.depth < 128)
const senzaTempo = v => v.levels.map(({ms,...l})=>l)
const offerte = t => t.proposte.map(({m,x},i)=>({a:i+1,m,x}))

export function valuta(raw,r,tipo,model) {
  if (raw.position) assert.equal(raw.position,position(r.storia))
  if (raw.go) assert.equal(raw.go,'go nodes '+go)
  const diagnostica = raw.lines.filter(l=>l.startsWith(tag))
  const canoniche = raw.lines.filter(l=>!l.startsWith(tag))
  assert.equal(diagnostica.length,['C','spento'].includes(tipo) ? 0 : 1)
  const traccia = diagnostica.length ? JSON.parse(diagnostica[0].slice(tag.length)) : null
  assert(!canoniche.some(l=>/term[i]nal |limite di sicurezza|errore /.test(l)))
  const lines = [...canoniche], move = lines.at(-1).split(' ')[1]
  // UCI annuncia solo profondità intere. La traccia giustifica l'eventuale
  // bestmove diverso dalla PV dell'ultima iterazione completata.
  if (traccia?.usata) {
    assert.match(lines.at(-1),/^bestmove [a-h][1-8][a-h][1-8][qrbn]?$/)
    lines[lines.length-1] = 'bestmove '+lines.findLast(l=>l.startsWith('info depth ')).split(' ').at(-1)
  }
  const v=parse({lines,ns:raw.ns},'PVS')
  assert.equal(v.ttbytes,125829120)
  assert(v.nodes === go || (v.decisions===128 && v.nodes > 0 && v.nodes < go))
  const legal = new Set(new Chess(r.fen).moves({verbose:true}).map(m=>m.lan))
  assert(legal.has(move) && v.levels.length && v.levels.every(l=>legal.has(l.move)&&l.lower===l.upper))
  if (traccia) {
    const t=traccia, p=punto(v), live=tipo==='attivo'||tipo==='ignora'
    assert.equal(t.d,p?.depth??0)
    assert.equal(t.n,p?.nodes??0)
    assert.equal(t.rami.length,p?legal.size:0)
    assert.equal(t.proposte.length,p?Math.min(3,legal.size-1):0)
    if (p) {
      assert.deepEqual(new Set(t.rami.map(b=>b[0])),legal)
      assert.equal(t.rami.reduce((n,b)=>n+b[3],1),p.nodes-(v.levels[p.depth-2]?.nodes??0))
      assert(t.rami.some(([m,s,e])=>m===p.move && s===p.lower && e===1))
      assert(t.rami.every(([,s,e,n])=>n>0 && (e===0||e===1) && s<=p.lower))
      const op = new Set()
      for (const [j,{m,x,s}] of t.proposte.entries()) {
        assert(legal.has(m) && m!==p.move && !op.has(m))
        op.add(m)
        assert(x.length===24 && x.every(k=>Number.isInteger(k)&&Math.abs(k)<=128))
        assert.deepEqual(x.slice(-3),[0,1,2].map(k=>k===j?128:0))
        assert.equal(s,live?predici(model,x):0)
      }
    }
    const a=live?scegli(model,offerte(t)):(Number(tipo)<=t.proposte.length?Number(tipo):0)
    assert.equal(t.consiglio,a)
    assert.equal(t.a,tipo==='ignora'?0:a)
    if (t.finePrima) assert(t.a && t.finePrima>t.n && t.finePrima<=v.nodes)
    if (t.fineCoppia) assert(t.finePrima && t.fineCoppia>t.finePrima && t.fineCoppia<=v.nodes)
    if (t.a && v.decisions>t.d) assert(t.fineCoppia && t.fineCoppia<=v.levels[t.d].nodes)
    const usa=Boolean(t.fineCoppia && t.limite>t.prima && v.decisions===t.d)
    assert.equal(t.usata,Number(usa))
    assert.equal(move,usa?t.proposte[t.a-1].m:v.move)
  }
  return {...v,move,traccia,canoniche}
}

export function confronto(a,b) {
  if (!a || !b || a===b) return {classe:'invariata',y:0}
  const vantaggio=b.cp-a.cp, prima=b.precedente-a.precedente
  const provata=a.prova && b.prova
  const stabile=a.stabile && b.stabile
  const classe=provata?'dimostrata':!stabile?'incerta':Math.abs(vantaggio)<40?'neutra':'stima'
  const segno=v=>Math.abs(v)<40?0:Math.sign(v)
  return {classe,vantaggio,prima, cambio:segno(prima)!==segno(vantaggio),
    inversione:prima*vantaggio<0, y:classe==='stima'||provata?Math.sign(vantaggio):0}
}

function giudica(ref,fine,raw) {
  const fen=ref.board.fen()
  if (fine) {
    assert.equal(raw,null)
    const cp=fine.reason==='matto'?30000:0
    return {fen,cp,precedente:cp,prova:fine.reason,stabile:true,nodi:0,d:0}
  }
  const v=controlla(raw,ref,profondo), last=v.levels.at(-1), pen=v.levels.at(-2)
  ref.play(v.move)
  const prova=ref.end()?.reason==='matto'?'matto in una':null
  const cp=prova?-30000:-last.lower
  const precedente=pen?-pen.lower:cp
  return {fen,cp,precedente,prova,stabile:Boolean(prova || (pen && Math.abs(cp-precedente)<=45)),
    nodi:v.nodes,d:v.decisions, risposta:v.move, seguito:ref.board.fen()}
}

function dettaglio(v,base) {
  const t=v.traccia, p=punto(base)
  const verifica=!t?.a?'astensione':!t.fineCoppia?'incompleta':t.limite>t.prima?'superiore':'respinta'
  return {a:t?.a??0,mossa:v.move,d:v.decisions,nodi:v.nodes,verifica,
    coppia:Boolean(t?.usata),terza:Boolean(t?.a && v.move!==p.move && v.move!==t.proposte[t.a-1].m),
    livelloPerso:v.decisions<base.decisions,
    residuo:v.nodes-v.levels.at(-1).nodes}
}

// Un record contiene una ricerca C, le sole azioni richieste e, in caso
// di disaccordo, una ricerca per ogni figlio distinto della stessa storia.
export async function osserva(r,raw,model,fisso,richiedi) {
  const finale=Boolean(model)
  const base=valuta(await richiedi('C',r.storia,go),r,'C')
  const p=punto(base), prove=[], mosse=new Set([base.move])
  let proposte=[], rami
  const tipi=finale?['attivo',String(fisso)]:p?['1','2','3']:[]
  for (const tipo of tipi) {
    if (!finale && prove.length && Number(tipo)>proposte.length) break
    const v=valuta(await richiedi(tipo,r.storia,go),r,tipo,model)
    const t=v.traccia
    assert.deepEqual(senzaTempo(v).slice(0,p?.depth),senzaTempo(base).slice(0,p?.depth))
    if (!t.a) compare(base.canoniche,v.canoniche,r.id)
    if (rami) {
      assert.deepEqual(t.rami,rami)
      assert.deepEqual(offerte(t),proposte)
    }
    rami=t.rami
    proposte=offerte(t)
    if (finale || t.a) prove.push(dettaglio(v,base))
    mosse.add(v.move)
  }
  const figli={}
  if (mosse.size>1) for (const m of mosse) {
    const ref=ricostruisci(r.storia)
    assert.equal(ref.board.fen(),r.fen)
    assert(!ref.end())
    ref.play(m)
    const fine=ref.end()
    figli[m]=giudica(ref,fine,fine?null:await richiedi('figlio-'+m,ref.moves,profondo))
  }
  const risultati=prove.map(v=>({...v,...confronto(figli[base.move],figli[v.mossa])}))
  const dati={id:r.id,partita:r.partita,ply:r.ply,famiglia:r.famiglia,validazione:r.validazione,
    d:p?.depth??0,n:p?.nodes??0,favorita:p?.move??null,base:dettaglio(base,base),figli,risultati}
  if (finale) return {...dati,attivo:risultati[0].y,fisso:risultati[1].y}
  assert.equal(proposte.length,risultati.length)
  return {...dati,azioni:proposte.map((z,i)=>({...z,y:risultati[i].y}))}
}
