import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, release } from 'node:os'
import { root, leggi, hash, sha, json, invariato, ora, go } from '../auto01/comune.mjs'

import { provenienza as precedente, manifesto as archivio09 } from '../auto09/piano.mjs'
import { coppie } from './calendario.mjs'

const mandato='7f95a62c3c314e4cd3e3c79af9d193af8c466176'
const storico='3ff63af77444a2ec7d054e7d9d7c2895502a4012'
export const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
const semi={B1:20011,B2:20012,aperture:20061,bootstrap:20081}
export const out=join(root,'runs/AUTO-10')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
function impronta(file) {
  const name=join(root,file)
  if (file==='../ORCHESTRATORE.md') return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

export function provenienza(offline) {
  const eseguibili=precedente(offline)
  const piano=join(root,'runs/AUTO-09/piano.json')
  assert.equal(hash(piano),'5521a319a7883a2ebc34217aee2b4ece4c0a1b48c2bca4bf6d8ee83f1f810d45')
  assert.equal(hash(join(root,'runs/AUTO-09/SHA256SUMS')),'dd2619c65d0ff0a2664d88d328a27185de9f44a36bcf43e4f9ced58c82dba7c1')
  archivio09()
  assert.deepEqual(leggi(piano).eseguibili,eseguibili)
  for(const [file,s] of Object.entries(leggi(piano).sha256)) {
    if(file==='../ORCHESTRATORE.md') {
      if(!offline) assert.equal(sha(execFileSync('git',['show',storico+':ORCHESTRATORE.md'],{cwd:root})),s)
    } else assert.equal(impronta(file),s,file)
  }
  return eseguibili
}

export function verifica(offline) {
  const piano=leggi(f('piano.json'))
  assert.deepEqual(piano.semi,semi)
  assert.deepEqual([piano.mandato,piano.storico,piano.eseguibili],[mandato,storico,provenienza(offline)])
  if(!offline) assert.deepEqual(piano.ambiente,ambiente())
  for(const [file,v] of Object.entries(piano.sha256)) assert.equal(impronta(file),v,file)
  return hash(f('piano.json'))
}

export function ramo() {
  assert.equal(git('branch','--show-current'),'esperimenti/auto-10')
  assert.equal(git('diff','--name-only',mandato,'--','ORCHESTRATORE.md'),'')
  assert.equal(git('diff','--name-only',storico,'--','ricerca',':!ricerca/auto10',':!ricerca/runs/AUTO-10'),'')
}

function congela() {
  ramo()
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-parse','HEAD^^1'),mandato)
  assert.equal(git('rev-parse','HEAD^^2'),storico)
  const files=git('ls-files','ricerca/auto10','ricerca/runs/AUTO-10',
    'ricerca/auto03','ricerca/runs/AUTO-03/sviluppo/confronti.json.gz',
    'ricerca/auto08','ricerca/runs/AUTO-08/piano.json','ricerca/runs/AUTO-08/SHA256SUMS',
    'ricerca/auto09','ricerca/runs/AUTO-09/piano.json','ricerca/runs/AUTO-09/SHA256SUMS',
    'ricerca/auto07','ricerca/runs/AUTO-07/piano.json','ricerca/runs/AUTO-07/SHA256SUMS',
    'ricerca/runs/AUTO-03/modello.txt','ricerca/runs/AUTO-03/SHA256SUMS','ricerca/runs/AUTO-05/piano.json','ricerca/runs/AUTO-05/SHA256SUMS',
    'ricerca/auto06','ricerca/runs/AUTO-06/piano.json','ricerca/runs/AUTO-06/SHA256SUMS',
    'ricerca/runs/AUTO-03/build.json','ricerca/runs/AUTO-01/requirements.txt').split('\n').map(s=>s.slice(8))
  files.push('../ORCHESTRATORE.md')
  const sha256=Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
  const piano={mandato,storico,codice:git('rev-parse','HEAD'),utc:ora(),ambiente:ambiente(),
    eseguibili:provenienza(false),secondi:7200,riservaMs:30000,
    semi,quota:go,tettoA:2*go,flussi:12,ttMiB:120,thread:1,ponder:false,modalita:['C','A'],
    giocatori:['A','B1','B2','C'],coppie,famiglie:24,radici:144,riserve:144,blocchi:6,
    partite:1440,perConfronto:288,bootstrap:10000,primaria:'A-B',
    tolleranze:{azioniPP:5,nodiPercento:5},
    criterio:'Segnali sostenuti solo con prova completa e regolare, entrambe le repliche comparabili, A sopra il 50% contro B1, B2 e C, limite inferiore primario sopra il 50%',sha256}
  invariato(f('piano.json'),json(piano))
  console.log('Piano',verifica(false))
}

export function registra(titolo,files) {
  ramo()
  verifica(false)
  const nomi=files.map(n=>'ricerca/runs/AUTO-10/'+n).sort()
  const presenti=git('ls-tree','-r','--name-only','HEAD','--',...nomi)
  if(!presenti) {
    const staged=git('diff','--cached','--name-only')
    if(staged) assert(staged.split('\n').every(n=>nomi.includes(n)))
    for(const n of files) if(n.endsWith('.json'))
      assert(!/Users[\\/]|AppData|password|Bearer |private.key|access.token/i.test(readFileSync(f(n),'utf8')))
    git('add','--',...nomi)
    assert.deepEqual(git('diff','--cached','--name-only').split('\n'),nomi)
    git('diff','--cached','--check')
    git('commit','-m','AUTO-10 '+titolo,'--',...nomi)
  }
  assert.deepEqual(git('ls-tree','-r','--name-only','HEAD','--',...nomi).split('\n'),nomi)
  assert.equal(git('diff','--name-only','HEAD','--',...nomi),'')
  console.log(titolo,git('log','-1','--format=%H','--',nomi[0]))
}

export function manifesto(controlla=true) {
  const files=readdirSync(out,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()&&x.name!=='SHA256SUMS')
    .map(x=>join(x.parentPath,x.name).slice(out.length+1).replaceAll('\\','/')).sort()
  const b=files.map(n=>hash(f(n))+'  '+n+'\n').join('')
  if(controlla) assert.equal(readFileSync(f('SHA256SUMS'),'utf8'),b)
  return b
}

if(import.meta.main) {
  if(process.argv[2]==='congela') congela()
  else if(process.argv[2]==='manifesto') invariato(f('SHA256SUMS'),manifesto(false))
  else throw Error('Scegli congela o manifesto')
}
