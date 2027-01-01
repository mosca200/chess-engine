import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, release } from 'node:os'
import { root, leggi, hash, sha, json, invariato, ora, go } from '../auto01/comune.mjs'

import { provenienza as precedente, manifesto as archivio08 } from '../auto08/piano.mjs'
import { coppie } from './calendario.mjs'

const mandato='cd9e5fa9e40bd26c0086c860ca333ffcc6dde5dc'
const storico='6aeeb8c21b624a6a6526379f1e2fabc110c82b14'
export const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
const semi={M:19011,aperture:19061,bootstrap:19081}
export const out=join(root,'runs/AUTO-09')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
function impronta(file) {
  const name=join(root,file)
  if (file==='../ORCHESTRATORE.md') return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

export function provenienza(offline) {
  const eseguibili=precedente(offline)
  const piano=join(root,'runs/AUTO-08/piano.json')
  assert.equal(hash(piano),'59acd92a03e930433b8a8575d2004409f3caad6cb95c63f64c33eeb2f180b0b5')
  assert.equal(hash(join(root,'runs/AUTO-08/SHA256SUMS')),'8b5526c7d6b8f05799f4353710ba0825ac8ab3a65442835ef240698b3f5d1100')
  archivio08()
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
  assert.equal(git('branch','--show-current'),'esperimenti/auto-09')
  assert.equal(git('diff','--name-only',mandato,'--','ORCHESTRATORE.md'),'')
  assert.equal(git('diff','--name-only',storico,'--','ricerca',':!ricerca/auto09',':!ricerca/runs/AUTO-09'),'')
}

function congela() {
  ramo()
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-parse','HEAD^^1'),mandato)
  assert.equal(git('rev-parse','HEAD^^2'),storico)
  const files=git('ls-files','ricerca/auto09','ricerca/runs/AUTO-09',
    'ricerca/auto08','ricerca/runs/AUTO-08/piano.json','ricerca/runs/AUTO-08/SHA256SUMS',
    'ricerca/auto07','ricerca/runs/AUTO-07/piano.json','ricerca/runs/AUTO-07/SHA256SUMS',
    'ricerca/runs/AUTO-03/modello.txt','ricerca/runs/AUTO-03/SHA256SUMS','ricerca/runs/AUTO-05/piano.json','ricerca/runs/AUTO-05/SHA256SUMS',
    'ricerca/auto06','ricerca/runs/AUTO-06/piano.json','ricerca/runs/AUTO-06/SHA256SUMS',
    'ricerca/runs/AUTO-03/build.json','ricerca/runs/AUTO-01/requirements.txt').split('\n').map(s=>s.slice(8))
  files.push('../ORCHESTRATORE.md')
  const sha256=Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
  const piano={mandato,storico,codice:git('rev-parse','HEAD'),utc:ora(),ambiente:ambiente(),
    eseguibili:provenienza(false),secondi:7200,riservaMs:30000,
    semi,quota:go,tettoA:2*go,flussi:12,ttMiB:120,thread:1,ponder:false,modalita:['C','A'],
    giocatori:['R34','A','C','M'],coppie,famiglie:24,radici:144,riserve:144,blocchi:6,
    partite:1728,perConfronto:288,bootstrap:10000,primaria:'R34-A',
    tolleranze:{quotaAPP:5,cambiPP:5,nodiPercento:5},
    criterio:'R34 candidato solo sopra il 50% contro A, C e M, con M comparabile e prova completa senza anomalie',sha256}
  invariato(f('piano.json'),json(piano))
  console.log('Piano',verifica(false))
}

export function registra(titolo,files) {
  ramo()
  verifica(false)
  const nomi=files.map(n=>'ricerca/runs/AUTO-09/'+n).sort()
  const presenti=git('ls-tree','-r','--name-only','HEAD','--',...nomi)
  if(!presenti) {
    const staged=git('diff','--cached','--name-only')
    if(staged) assert(staged.split('\n').every(n=>nomi.includes(n)))
    for(const n of files) if(n.endsWith('.json'))
      assert(!/Users[\\/]|AppData|password|Bearer |private.key|access.token/i.test(readFileSync(f(n),'utf8')))
    git('add','--',...nomi)
    assert.deepEqual(git('diff','--cached','--name-only').split('\n'),nomi)
    git('diff','--cached','--check')
    git('commit','-m','AUTO-09 '+titolo,'--',...nomi)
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
