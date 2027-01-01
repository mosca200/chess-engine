import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, release } from 'node:os'
import { root, modello, leggi, peso, hash, sha, json, invariato, ora, go, cerca, gameFromStart } from '../auto01/comune.mjs'
import { compare } from '../banco/risposta.mjs'
import { apri, valuta, interroga } from './ricerca.mjs'

const mandato='5063c20afdeb7f56a04bd11c8d4275d4845228e4'
const storico='bcc8631a834880e45354f5729c77656128ceef97'
const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
export const out=join(root,'runs/AUTO-03')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
function impronta(file) {
  const name=join(root,file)
  if (file==='../ORCHESTRATORE.md') return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

function provenienza(offline) {
  const percorso=join(root,'runs/AUTO-02/piano.json')
  assert.equal(hash(percorso),'11d39058f632476160436f2997fc4ec9dd33e8df3dca5378642c9e5e292ef297')
  const prev=leggi(percorso).eseguibili
  const build=leggi(f('build.json'))
  for (const [file,s] of Object.entries(build.inputs)) assert.equal(impronta(file),s,file)
  const sel=leggi(join(root,'runs/P03-01-SEL/piano.json')).configurazione
  const C=prev.C, pesi=hash(peso)
  assert.deepEqual([prev.base,C,pesi],[sel.commit.C,sel.eseguibili.C,sel.pesi])
  assert.equal(pesi,prev.pesi)
  const originale=leggi(join(root,'runs/AUTO-01/build-C.json'))
  assert.equal(C,originale.artifacts['build/motore.exe'])
  for (const campo of ['toolchain','versions']) assert.deepEqual(build[campo],originale[campo])
  assert.equal(build.configuration.buildType,'Release')
  const politica=build.artifacts['build/motore.exe']
  if (!offline) {
    assert.equal(hash(modello('C').exe),C)
    assert.equal(hash(modello('spento').exe),politica)
  }
  return {base:prev.base,C,pesi,politica}
}

export function verifica(offline) {
  const piano=leggi(f('piano.json'))
  assert.deepEqual([piano.mandato,piano.storico,piano.eseguibili],[mandato,storico,provenienza(offline)])
  if (!offline) assert.deepEqual(piano.ambiente,ambiente())
  for (const [file,v] of Object.entries(piano.sha256)) assert.equal(impronta(file),v,file)
  return hash(f('piano.json'))
}

async function collaudo() {
  const a=await apri('C'), b=await apri('spento'), c=await apri('H')
  const dati=[]
  try {
    assert.deepEqual(a.greeting,b.greeting)
    for (const storia of [[],['e2e4'],['e2e4','a7a5','e4e5','d7d5'],['g1f3','g8f6','f3g1','f6g8']]) {
      const r={storia,fen:gameFromStart(storia).board.fen()}
      const risposte=[]
      for (const s of [a,b]) risposte.push(await cerca(s,storia,go))
      const [x,y]=risposte.map((v,i)=>valuta(v,['C','spento'][i],0))
      compare(x.canoniche,y.canoniche,r)
      for (const credito of [go-1,go]) {
        const h=await interroga(c,storia,'H',credito)
        const z=valuta(h,'H',credito)
        const prova=z.nodes===go?x.canoniche:(await cerca(a,storia,z.nodes)).lines
        compare(prova,z.canoniche,r)
        risposte.push({credito,h,prova})
      }
      dati.push({storia,risposte})
    }
  } finally { await Promise.all([a.close(),b.close(),c.close()]) }
  invariato(f('ripristino.json'),json(dati))
  console.log('Ripristino C verificato',provenienza(false))
}

function congela() {
  assert.equal(git('branch','--show-current'),'esperimenti/auto-03')
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-parse','HEAD^^1'),mandato)
  assert.equal(git('rev-parse','HEAD^^2'),storico)
  assert.equal(git('diff','--name-only',mandato,'HEAD','--','ORCHESTRATORE.md'),'')
  for (const file of git('diff','--name-only',storico,'HEAD','--','ricerca').split('\n'))
    assert(/^ricerca\/(auto03\/|runs\/AUTO-03\/|src\/|tests\/modules\/allocation.cpp$)/.test(file),file)
  const files=git('ls-files','ricerca/auto03','ricerca/runs/AUTO-03','ricerca/src','ricerca/auto01','ricerca/auto02','ricerca/runs/AUTO-02/piano.json',
    'ricerca/banco/*.mjs','ricerca/sel','ricerca/pilota','ricerca/replica/simmetrie.mjs',
    'ricerca/qualita/base.mjs','ricerca/esterno/storico.mjs','ricerca/conferma/aperture.mjs',
    'ricerca/runs/*/SHA256SUMS','ricerca/tests/modules/allocation.cpp').split('\n').map(s=>s.slice(8))
  files.push('../ORCHESTRATORE.md','../laboratorio/tattica/package-lock.json',
    '../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js')
  const sha256=Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
  const piano={mandato,storico,codice:git('rev-parse','HEAD'),utc:ora(),ambiente:ambiente(),
    eseguibili:provenienza(false),secondi:3600,semi:{famiglie:12000,iniziale:12001,aggiunte:13000,prefissi:13001,
      training:13021,aperture:53105,costo:13002,bootstrap:13044},
    quota:go,estesa:2*go,controllo:65536,figlio:2097152,flussi:12,partite:192,turni:16,stabilita:45,
    margineCp:40,passi:240,limiteCuda:120,costo:96,prefissi:96,repliche:10000,sha256}
  invariato(f('piano.json'),json(piano))
  console.log('Piano',verifica(false))
}

// Congelamento locale prima del costo e del primo incontro. Nessun push
// dal programma, solo i file generati e controllati dal ciclo corrente.
export function registraTorneo() {
  const campi=['aperture.json','calendario.json','separazione.json','modello.txt',
    'training.json','parita.json','simulazione.json.gz','congelamento.json']
  const nomi=campi.map(n=>'ricerca/runs/AUTO-03/'+n)
  assert.equal(git('branch','--show-current'),'esperimenti/auto-03')
  assert.equal(git('diff','--name-only',mandato,'HEAD','--','ORCHESTRATORE.md'),'')
  const versione=leggi(f('piano.json')).codice
  assert.equal(git('diff','--name-only',versione,'--','ricerca/src','ricerca/auto03'),'')
  for (const nome of campi.filter(x=>!x.endsWith('.gz')))
    assert(!/Users[\\/]|AppData|password|Bearer |private.key|access.token/i.test(readFileSync(f(nome),'utf8')))
  const presenti=git('ls-tree','-r','--name-only','HEAD','--',...nomi)
  if (!presenti) {
    const staged=git('diff','--cached','--name-only')
    if (staged) assert(staged.split('\n').every(n=>nomi.includes(n)))
    git('add','--',...nomi)
    assert.deepEqual(git('diff','--cached','--name-only').split('\n'),nomi.toSorted())
    git('diff','--cached','--check')
    git('commit','-m','AUTO-03 congela modello, prezzo e 192 incontri prima del torneo','--',...nomi)
  }
  for (const n of nomi) assert.equal(git('rev-parse','HEAD:'+n),git('hash-object',n))
  console.log('Torneo congelato',git('rev-parse','HEAD'))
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
