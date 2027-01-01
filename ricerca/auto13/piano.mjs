import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { cpus, release } from 'node:os'
import { root, leggi, hash, sha, json, ora } from '../auto01/comune.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { manifesto as archivio12, verifica as verifica12 } from '../auto12/piano.mjs'
import { fonte, directory, mese } from './fonte.mjs'
import { limiti } from '../auto01/coda.mjs'

const mandato='ef23723497e9917708abbad1812e871bf9afbb10'
const storico='4f4aa190b16b50a4318c9a10ebcb31d3c66562df'
const integrazione='91511f7a6589e2f8f8a505bff2c3cf57d23348de'
export const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
export const out=join(root,'runs/AUTO-13')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
function impronta(file) {
  const name=join(root,file)
  if (file.startsWith('../')) return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

export function ramo() {
  assert.equal(git('branch','--show-current'),'esperimenti/auto-13')
  assert.equal(git('diff','--name-only',mandato,'--','incarichi','ORCHESTRATORE.md'),'')
  assert.equal(git('diff','--name-only',storico,'--','ricerca',':!ricerca/auto13',':!ricerca/runs/AUTO-13'),'')
}

const dir12=join(root,'runs/AUTO-12')
const archivio='17394f9604f81011386232eda412a30b5b926905f36751b3e4ae864fe57d9427'
export const standard=()=>({origine:fonte(directory()),base:null})

function dati({origine,base}) {
  assert.equal(hash(join(dir12,'SHA256SUMS')),archivio)
  archivio12()
  const storico12=verifica12(true)
  const v=leggi(join(dir12,'verdetto.json')), t=leggi(join(dir12,'tempi.json'))
  assert.deepEqual([v.piano,t.impronta,v.completa,v.partite,v.anomalie,t.stato],
    [storico12,storico12,true,1440,0,'conclusa'])
  const verdetto=hash(join(dir12,'verdetto.json'))
  assert(readFileSync(join(dir12,'offline.log'),'utf8').includes('Ricalcolo offline conforme '+verdetto))
  assert(readFileSync(join(dir12,'RAPPORTO.md'),'utf8').includes(v.verdetto))
  const motori=leggi(join(dir12,'piano.json')).eseguibili
  assert.equal(hash(join(root,'runs/P03-01/C.pesi')),motori.pesi)
  const eseguibili={C:motori.C,pesi:motori.pesi,wdl:leggi(f('wdl.json')).sha256,dati:leggi(f('importatore.json')).sha256}
  return {schema:'andrea.auto13.piano',versione:1,revisione:3,mandato,storico,integrazione,archivio,verdetto,
    origine,base,ufficiale:origine.month===mese && !base,eseguibili,limiti,
    rete:leggi(f('rete.json')),ripartizione:[90,5,5],semePartizioni:23013,passo:8,semeCampioni:23014,
    semeAperture:23061,semeIntervalli:23081,repliche:10000,primaria:'N-C',
    esperienza:96,finale:864,massimo:960,limiteMs:7200000,
    candidato:'Completa e regolare, limite inferiore N-C sopra 50%. C resta il riferimento.',
    beneficio:'Completa e regolare, limiti inferiori sopra 50% in N-H e sopra zero per N-C meno H-C.'}
}

function fonti() {
  const files=['auto13','src','banco','replica','build-tools','conferma','qualita','esterno','pilota',
    ...Array.from({length:12},(_,i)=>'auto'+String(i+1).padStart(2,'0'))]
    .flatMap(d=>readdirSync(join(root,d),{recursive:true,withFileTypes:true})
      .filter(x=>x.isFile() && /\.(mjs|json|cpp|hpp|inc|py)$/.test(x.name))
      .map(x=>relative(root,join(x.parentPath,x.name)).replaceAll('\\','/')))
  files.push('../incarichi/AUTO-13.md','runs/AUTO-12/SHA256SUMS','runs/P03-01/C.pesi')
  for(const n of ['PIANO.md','MOTORE.md','DATI.md','RETE.md','MISURE.md','test.log','wdl.json','importatore.json','rete.json'])
    files.push('runs/AUTO-13/'+n)
  return Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
}

export function verifica(offline,dir=out,spec) {
  const path=join(dir,'piano.json')
  const {codice,utc,ambiente:host,sha256,...piano}=leggi(path)
  assert.deepEqual(piano,dati(spec??piano))
  assert.equal(piano.ufficiale,dir===out)
  if(!offline) {
    assert.deepEqual(host,ambiente())
    for(const k of ['C','wdl','dati']) assert.equal(hash(join(root,'build',k+'.exe')),piano.eseguibili[k])
  }
  assert.deepEqual(sha256,fonti())
  return hash(path)
}

export function congela(spec=standard(),dir=out) {
  const ufficiale=dir===out
  if(ufficiale) {
    ramo()
    assert.equal(git('status','--porcelain'),'')
    assert.equal(git('rev-list','--first-parent','--merges','-1','HEAD'),integrazione)
    assert.equal(git('rev-parse',integrazione+'^1'),mandato)
    assert.equal(git('rev-parse',integrazione+'^2'),storico)
  }
  const piano={codice:ufficiale?git('rev-parse','HEAD'):null,utc:ora(),ambiente:ambiente(),
    ...dati(spec),sha256:fonti()}
  assert.equal(piano.ufficiale,ufficiale)
  sigilla(join(dir,'piano.json'),json(piano),false)
  console.log('Piano',verifica(false,dir,spec))
}

export function registra(titolo,files) {
  ramo()
  assert.equal(git('diff','--name-only','HEAD','--','ricerca/auto13','ricerca/runs/AUTO-13/piano.json'),'')
  const nomi=files.map(n=>'ricerca/runs/AUTO-13/'+n).sort()
  const presenti=git('ls-tree','-r','--name-only','HEAD','--',...nomi)
  if(!presenti) {
    const staged=git('diff','--cached','--name-only')
    if(staged) assert(staged.split('\n').every(n=>nomi.includes(n)))
    for(const n of files) if(n.endsWith('.json'))
      assert(!/Users[\\/]|AppData|password|Bearer |private.key|access.token/i.test(readFileSync(f(n),'utf8')))
    git('add','--',...nomi)
    assert.deepEqual(git('diff','--cached','--name-only').split('\n'),nomi)
    git('diff','--cached','--check')
    git('commit','-m','AUTO-13 '+titolo,'--',...nomi)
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
  else if(process.argv[2]==='manifesto') sigilla(f('SHA256SUMS'),manifesto(false),false)
  else throw Error('Scegli congela o manifesto')
}
