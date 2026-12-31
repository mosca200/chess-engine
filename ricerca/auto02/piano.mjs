import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, release } from 'node:os'
import { root, modello, leggi, peso, hash, sha, json, invariato, ora, go, cerca, gameFromStart } from '../auto01/comune.mjs'
import { compare } from '../banco/risposta.mjs'
import { apri, valuta } from './ricerca.mjs'

const mandato='ae5817bd778af83cdb1a6cf4fa7b296382772160'
const storico='3268783711f4e9a35ea1218a4a5397d66c24f3bd'
const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
export const out=join(root,'runs/AUTO-02')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
function impronta(file) {
  const name=join(root,file)
  if (file==='../ORCHESTRATORE.md') return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

function provenienza(offline) {
  const prev=leggi(join(root,'runs/AUTO-01/piano.json'))
  const build=leggi(f('build.json'))
  for (const [file,s] of Object.entries(build.inputs)) assert.equal(impronta(file),s,file)
  const sel=leggi(join(root,'runs/P03-01-SEL/piano.json')).configurazione
  const C=prev.eseguibili.C, pesi=hash(peso)
  assert.deepEqual([prev.G0,C,pesi],[sel.commit.C,sel.eseguibili.C,sel.pesi])
  assert.equal(pesi,prev.pesi)
  const originale=leggi(join(root,'runs/AUTO-01/build-C.json'))
  assert.equal(C,originale.artifacts['build/motore.exe'])
  for (const campo of ['toolchain','versions']) assert.deepEqual(build[campo],originale[campo])
  assert.equal(build.configuration.buildType,'Release')
  const selettore=build.artifacts['build/motore.exe']
  if (!offline) {
    assert.equal(hash(modello('C').exe),C)
    assert.equal(hash(modello('spento').exe),selettore)
  }
  return {base:prev.G0,C,pesi,selettore}
}

export function verifica(offline) {
  const piano=leggi(f('piano.json'))
  assert.deepEqual([piano.mandato,piano.storico,piano.eseguibili],[mandato,storico,provenienza(offline)])
  if (!offline) assert.deepEqual(piano.ambiente,ambiente())
  for (const [file,v] of Object.entries(piano.sha256)) assert.equal(impronta(file),v,file)
  return hash(f('piano.json'))
}

async function collaudo() {
  const a=await apri('C'), b=await apri('spento'), c=await apri('0')
  const dati=[]
  try {
    assert.deepEqual(a.greeting,b.greeting)
    for (const storia of [[],['e2e4'],['e2e4','a7a5','e4e5','d7d5'],['g1f3','g8f6','f3g1','f6g8']]) {
      const r={storia,fen:gameFromStart(storia).board.fen()}
      const risposte=[]
      for (const s of [a,b,c]) risposte.push(await cerca(s,storia,go))
      const [x,y,z]=risposte.map((v,i)=>valuta(v,r,['C','spento','0'][i]))
      compare(x.canoniche,y.canoniche,r)
      compare(x.canoniche,z.canoniche,r)
      dati.push({storia,risposte})
    }
  } finally { await Promise.all([a.close(),b.close(),c.close()]) }
  invariato(f('ripristino.json'),json(dati))
  console.log('Ripristino C verificato',provenienza(false))
}

function congela() {
  assert.equal(git('branch','--show-current'),'esperimenti/auto-02')
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-parse','HEAD^^1'),mandato)
  assert.equal(git('rev-parse','HEAD^^2'),storico)
  assert.equal(git('diff','--name-only',mandato,'HEAD','--','ORCHESTRATORE.md'),'')
  for (const file of git('diff','--name-only',storico,'HEAD','--','ricerca').split('\n'))
    assert(/^ricerca\/(auto02\/|runs\/AUTO-02\/|src\/|tests\/modules\/selector.cpp$)/.test(file),file)
  const files=git('ls-files','ricerca/auto02','ricerca/runs/AUTO-02','ricerca/src','ricerca/auto01',
    'ricerca/banco/*.mjs','ricerca/sel','ricerca/pilota','ricerca/replica/simmetrie.mjs',
    'ricerca/qualita/base.mjs','ricerca/esterno/storico.mjs','ricerca/conferma/aperture.mjs',
    'ricerca/runs/*/SHA256SUMS','ricerca/tests/modules/selector.cpp').split('\n').map(s=>s.slice(8))
  files.push('../ORCHESTRATORE.md','../laboratorio/tattica/package-lock.json',
    '../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js')
  const sha256=Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
  const piano={mandato,storico,codice:git('rev-parse','HEAD'),utc:ora(),ambiente:ambiente(),
    eseguibili:provenienza(false),secondi:3600,semi:{famiglie:12000,sviluppo:12001,esplorazione:12003,
      training:12021,aperture:53104,finale:22000,costo:12002,bootstrap:12044},
    nodi:go,controllo:65536,figlio:2097152,flussi:12,partite:192,turni:[8,10],stabilita:45,
    margineCp:40,soglia100:1,passi:160,costo:120,limiteCosto:1.10,repliche:10000,sha256}
  invariato(f('piano.json'),json(piano))
  console.log('Piano',verifica(false))
}

export function manifesto(controlla=true) {
  const files=readdirSync(out,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()&&x.name!=='SHA256SUMS')
    .map(x=>join(x.parentPath,x.name).slice(out.length+1).replaceAll('\\','/')).sort()
  const b=files.map(n=>hash(f(n))+'  '+n+'\n').join('')
  if(controlla) assert.equal(readFileSync(f('SHA256SUMS'),'utf8'),b)
  return b
}

if(import.meta.main) {
  if(process.argv[2]==='prova') await collaudo()
  else if(process.argv[2]==='congela') congela()
  else throw Error('Scegli prova o congela')
}
