import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, release } from 'node:os'
import { root, leggi, hash, sha, json, ora } from '../auto01/comune.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { manifesto as archivio10, verifica as verifica10 } from '../auto10/piano.mjs'
import { configurazione, calendarioBase } from './protocollo.mjs'
import { genera } from './aperture.mjs'

const mandato='db5c8b54ea172ffdc9fd6d28df412a484c81083c'
const storico='a7a0235e46c5f68e4c0c015c9354268abd7ecb74'
const integrazione='91411535707ecb299fc714b3ab08f5a537b5f85a'
export const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
export const out=join(root,'runs/AUTO-11')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
const config=()=>leggi(join(root,'auto11/config.json'))
function impronta(file) {
  const name=join(root,file)
  if (file.startsWith('../')) return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

export function provenienza(offline) {
  const dir=join(root,'runs/AUTO-10')
  assert.equal(hash(join(dir,'SHA256SUMS')),'a38eba9f2135d154477b6a3340ed56c80c36ac47090d291223b0455a17a1f5cc')
  archivio10()
  const piano=verifica10(offline)
  assert.equal(piano,'66649034e641f1161a11588775d3a5c365205fd421c833f44679be47c2f182eb')
  const e=leggi(join(dir,'esito.json')), t=leggi(join(dir,'tempi.json'))
  assert.deepEqual([e.impronta,e.completa,e.partite,e.anomalie,t.stato],[piano,true,1440,0,'conclusa'])
  assert(readFileSync(join(dir,'RAPPORTO.md'),'utf8').includes('299 punti su 576'))
  return leggi(join(dir,'piano.json')).eseguibili
}

export function ramo() {
  assert.equal(git('branch','--show-current'),'esperimenti/auto-11')
  assert.equal(git('diff','--name-only',mandato,'--','incarichi','ORCHESTRATORE.md'),'')
  assert.equal(git('diff','--name-only',storico,'--','ricerca',':!ricerca/auto11',':!ricerca/runs/AUTO-11'),'')
}

export function verifica(offline) {
  const piano=leggi(f('piano.json'))
  for(const [k,v] of Object.entries(configurazione(config()))) assert.deepEqual(piano[k],v,k)
  assert.deepEqual([piano.mandato,piano.storico,piano.integrazione,piano.collaudo],[mandato,storico,integrazione,false])
  assert.deepEqual(piano.eseguibili,provenienza(offline))
  if(!offline) assert.deepEqual(piano.ambiente,ambiente())
  for(const [file,v] of Object.entries(piano.sha256)) assert.equal(impronta(file),v,file)
  return hash(f('piano.json'))
}

function congela() {
  ramo()
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-parse','HEAD^'),integrazione)
  assert.equal(git('rev-parse','HEAD^^1'),mandato)
  assert.equal(git('rev-parse','HEAD^^2'),storico)
  const protocollo=configurazione(config()), eseguibili=provenienza(false)
  assert.equal(impronta(protocollo.config.iniziale),eseguibili.modello)
  const files=git('ls-files','ricerca/auto11','ricerca/runs/AUTO-11',
    'ricerca/auto01','ricerca/auto03','ricerca/auto06','ricerca/auto07','ricerca/auto08','ricerca/auto09','ricerca/auto10',
    'ricerca/banco','ricerca/pilota/archivio.mjs','ricerca/replica/simmetrie.mjs',
    'ricerca/runs/AUTO-03/modello.txt','ricerca/runs/AUTO-03/sviluppo/confronti.json.gz',
    'ricerca/runs/AUTO-03/sviluppo/campione.json.gz','ricerca/runs/P03-01/C.pesi',
    'ricerca/runs/AUTO-10/piano.json','ricerca/runs/AUTO-10/SHA256SUMS').split('\n').map(s=>s.slice(8))
  files.push('../incarichi/AUTO-11.md','../ORCHESTRATORE.md')
  const aperture=genera(protocollo.semi.aperture)
  const calendario=calendarioBase(aperture)
  assert.deepEqual(calendario.map(x=>x.partite.length),[256,576,640])
  assert.equal(calendario[2].uscenteComune.length,576)
  for(const [k,v] of Object.entries({aperture,calendario})) {
    sigilla(f(k+'.json'),json(v),false)
    files.push('runs/AUTO-11/'+k+'.json')
  }
  const sha256=Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
  const piano={mandato,storico,integrazione,codice:git('rev-parse','HEAD'),utc:ora(),ambiente:ambiente(),
    eseguibili,collaudo:false,...protocollo,sha256}
  sigilla(f('piano.json'),json(piano),false)
  console.log('Piano',verifica(false))
}

export function registra(titolo,files) {
  ramo()
  assert.equal(git('diff','--name-only','HEAD','--','ricerca/auto11','ricerca/runs/AUTO-11/piano.json'),'')
  const nomi=files.map(n=>'ricerca/runs/AUTO-11/'+n).sort()
  const presenti=git('ls-tree','-r','--name-only','HEAD','--',...nomi)
  if(!presenti) {
    const staged=git('diff','--cached','--name-only')
    if(staged) assert(staged.split('\n').every(n=>nomi.includes(n)))
    for(const n of files) if(n.endsWith('.json'))
      assert(!/Users[\\/]|AppData|password|Bearer |private.key|access.token/i.test(readFileSync(f(n),'utf8')))
    git('add','--',...nomi)
    assert.deepEqual(git('diff','--cached','--name-only').split('\n'),nomi)
    git('diff','--cached','--check')
    git('commit','-m','AUTO-11 '+titolo,'--',...nomi)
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
