import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { C, batch, hash, json, leggi, modello, p, peso, predittore, root, sha } from '../auto01/comune.mjs'
import { sigilla } from '../auto06/archivio.mjs'

const nomi = ['P','V']
export const filesReti = ['iniziale.bin', ...nomi.flatMap(k => [k+'/rete.bin', k+'/training.json'])]
const firma = /^[a-f0-9]{64}$/

// Il codice della rete legge esclusivamente la FEN del singolo figlio.
// C è orientato al Bianco, cp è orientato a chi muove alla radice.
export function ingresso(studio, seme, impronta) {
  assert(Number.isSafeInteger(seme) && seme > 0)
  assert.match(impronta, firma)
  assert(studio.length)
  const righe = studio.map(({fen, figli}) => {
    const turno = fen.split(' ')[1]
    assert(['w','b'].includes(turno))
    assert.equal(figli.length, 2)
    assert.notEqual(figli[0].fen, figli[1].fen)
    return figli.map(({fen, cp}) => {
      const parti = fen.split(' ')
      assert.equal(parti.length, 6)
      assert.equal(parti[1], turno==='w' ? 'b' : 'w')
      assert(Number.isSafeInteger(cp) && Math.abs(cp)<28001)
      return [fen, C(fen), cp]
    })
  })
  return {seme, impronta, righe}
}

export function perdite(coppia, correzioni) {
  const [a,b] = coppia.map(([fen,c,cp],i) =>
    p((fen.split(' ')[1] === 'w' ? -1 : 1) * (c + correzioni[i])) - p(cp))
  const P = ((a-b)/2)**2, V = (a*a+b*b)/2, comune = ((a+b)/2)**2
  const deriva = ((correzioni[0]/96)**2 + (correzioni[1]/96)**2)/2
  assert(Math.abs(V - P - comune) < 1e-14)
  return {P,V,comune,deriva}
}

// Ricalcolo dalle reti intere, indipendente dall'addestramento in float32.
export function ricostruisci(righe, bin, traccia) {
  const delta = predittore(bin), raw = Buffer.alloc(4*righe.length)
  const medie = {P:0,V:0,comune:0,deriva:0}
  for (const [i,coppia] of righe.entries()) {
    const d = coppia.map(([fen],j)=>{
      const v = delta(fen)
      raw.writeInt16LE(v,4*i+2*j)
      return v
    })
    const v = perdite(coppia,d)
    assert.deepEqual(v,perdite(coppia.toReversed(),d.toReversed()))
    for (const k of Object.keys(v)) medie[k] += v[k]/righe.length
  }
  assert.equal(sha(raw), traccia.correzioni)
  assert.equal(traccia.scambi, righe.length)
  assert(traccia.identita>=0 && traccia.identita<3e-7)
  for (const [k,v] of Object.entries(medie)) assert(Math.abs(v-traccia[k])<1e-6, k)
}

export function controllaBinario(bin, iniziale=false) {
  predittore(bin)
  const w = i => bin.readInt16LE(8+2*i)
  const n = 783*8
  for (let i=0; i<n+9; i++) {
    assert(Math.abs(w(i)) <= (i<n ? 768 : i<n+8 ? 256 : 128))
    if (iniziale && i<n && i%2===0) assert.equal(w(i),w(i+1))
  }
  if (iniziale) {
    for(let i=0; i<8; i++) assert.equal(w(n+i), i%2 ? -32 : 32)
    assert.equal(w(n+8),0)
  }
}

function controlla(nome, d, input, base, bin) {
  assert.deepEqual([d.nome,d.ingresso,d.seme,d.n,d.partenza],
    [nome,sha(JSON.stringify(input)),input.seme,input.righe.length,sha(base)])
  assert.match(d.inizialeFloat32, firma)
  assert.equal(d.sha256,sha(bin))
  assert.match(d.ambiente.gpu,/RTX 3090/)
  assert(d.ambiente.deterministico && !d.ambiente.tf32)
  assert(d.ns>0 && d.picco>0)
  assert.deepEqual([d.passi,d.lr,d.regolarizzazione,d.scala],[120,.001,.03,180])
  assert.equal(d.aggiornamenti.length,3)
  for (const [i,a] of d.aggiornamenti.entries()) {
    assert.equal(a.passo,40*(i+1))
    assert(Number.isFinite(a.perdita) && a.perdita>=0)
    assert.match(a.sha256,firma)
  }
  assert.equal(d.aggiornamenti.at(-1).sha256,d.sha256)
  controllaBinario(bin)
  assert.equal(d.prima.deriva,0)
  ricostruisci(input.righe,base,d.prima)
  ricostruisci(input.righe,bin,d.dopo)
}

async function cuda(python, area, fermo) {
  // Ogni invocazione ha un segnale proprio. Un segnale precedente non
  // interrompe una ripresa. Il processo Python lo legge fra due blocchi.
  const segnale = join(area, 'pausa-' + randomUUID())
  const child = spawn(python, ['-I', '-B', join(import.meta.dirname, 'rete.py'), area, segnale],
    { windowsHide: true, timeout: 90000, stdio: ['ignore', 'ignore', 'pipe'] })
  let errore = '', sospendi = false, guasto
  child.stderr.setEncoding('utf8').on('data', s => { errore += s })
  const timer = setInterval(() => {
    if (sospendi || guasto) return
    try {
      if (fermo()) {
        sigilla(segnale, 'pausa', false)
        sospendi = true
      }
    } catch (e) { guasto = e }
  }, 50)
  try {
    await new Promise((ok, ko) => {
      child.once('error', ko)
      child.once('close', (status, signal) =>
        status === 0 ? ok() : ko(Error('CUDA ' + (signal ?? status) + ' ' + errore)))
    })
  } finally { clearInterval(timer) }
  if (guasto) throw guasto
  return !sospendi
}

// La parità esterna è una fase separata, successiva al congelamento Git.
export async function addestra({area,out,offline,seme,python,impronta,tempo},studio) {
  const input = ingresso(studio,seme,impronta)
  const completo = offline || filesReti.every(n=>existsSync(join(out,n)))
  if (!completo) {
    if (tempo.fermo()) return null
    const dir = join(area,'reti-'+seme)
    sigilla(join(dir,'ingresso.json'),JSON.stringify(input),false)
    if (!nomi.every(k=>existsSync(join(dir,k,'cuda.json'))) &&
        !await cuda(python,dir,()=>tempo.fermo())) return null
    if (tempo.fermo()) return null
    sigilla(join(out,'iniziale.bin'),readFileSync(join(dir,'iniziale.bin')),false)
    for (const k of nomi) {
      sigilla(join(out,k,'rete.bin'),readFileSync(join(dir,k,'rete.bin')),false)
      sigilla(join(out,k,'training.json'),json(leggi(join(dir,k,'cuda.json'))),false)
    }
  }
  const base = readFileSync(join(out,'iniziale.bin')), log = {}
  controllaBinario(base,true)
  for (const k of nomi) {
    const bin = readFileSync(join(out,k,'rete.bin'))
    log[k] = leggi(join(out,k,'training.json'))
    controlla(k,log[k],input,base,bin)
  }
  for(const campo of ['ambiente','inizialeFloat32','partenza','prima'])
    assert.deepEqual(log.P[campo],log.V[campo])
  return log
}

export function parita({out,offline,seme}, {studio,diagnosi,verifica}) {
  const piano = leggi(join(root,'runs/AUTO-06/piano.json')).eseguibili
  assert.equal(hash(peso),piano.pesi)
  const path = join(out,'parita.json')
  const completo = offline || existsSync(path)
  const figli = coppie => coppie.flatMap(x=>x.figli.map(f=>f.fen))
  const fens = [...figli(studio),...figli(diagnosi),...verifica.map(x=>x.fen)]
  const base = fens.map(C)
  const risultato = {seme,n:fens.length,figliStudio:2*studio.length,figliDiagnosi:2*diagnosi.length,
    radiciVerifica:verifica.length,fen:sha(JSON.stringify(fens)),pesi:piano.pesi}
  for (const k of ['C',...nomi]) {
    const m = modello(k==='C'?'C':'spento'), exe = k==='C'?piano.C:piano.politica
    const file = k==='C'?null:join(out,k,'rete.bin')
    if (file) {
      const d = leggi(join(out,k,'training.json'))
      assert.equal(d.seme,seme)
      assert.equal(d.sha256,hash(file))
      m.args.push('--net',file)
    }
    const delta = file ? predittore(readFileSync(file)) : ()=>0
    const cp = fens.map((fen,i)=>base[i]+delta(fen))
    if (!completo) {
      assert.equal(hash(m.exe),exe)
      assert.deepEqual(batch(m,fens),cp)
    }
    risultato[k] = {exe,rete:file?hash(file):null,sha256:sha(JSON.stringify(cp)),
      cambi:cp.filter((v,i)=>v!==base[i]).length,erroreMassimoCp:0}
  }
  sigilla(path,json(risultato),completo)
  return risultato
}
