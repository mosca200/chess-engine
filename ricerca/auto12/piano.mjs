import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { cpus, release } from 'node:os'
import { root, leggi, hash, sha, json, ora } from '../auto01/comune.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { manifesto as archivio11, verifica as verifica11 } from '../auto11/piano.mjs'
import { modelliCostanti } from './strategie.mjs'

const mandato='93c5c2e6ae709196a3c4cbfad88f2a87af3c7c45'
const storico='b8f12f717d9be85e3a1c4cdd3f516607a12e1a44'
const integrazione='6e941547fd7454a44593b56553fcc6377521b4b9'
export const standard=join(root,'runs/AUTO-11/finalisti.json')
export const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
export const out=join(root,'runs/AUTO-12')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
export const config=()=>leggi(join(root,'auto12/config.json'))
function impronta(file) {
  const name=join(root,file)
  if (file.startsWith('../')) return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

export function ramo() {
  assert.equal(git('branch','--show-current'),'esperimenti/auto-12')
  assert.equal(git('diff','--name-only',mandato,'--','incarichi','ORCHESTRATORE.md'),'')
  assert.equal(git('diff','--name-only',storico,'--','ricerca',':!ricerca/auto12',':!ricerca/runs/AUTO-12'),'')
}

function parametri(file,ufficiale) {
  const dir=join(root,'runs/AUTO-11')
  assert.equal(hash(join(dir,'SHA256SUMS')),'326007b0d75d8785f221b08200e352346717bfcabefc053ccc14460e9fad41cd')
  archivio11()
  assert.equal(verifica11(true),'3eaa4a0b87b88985ace2f117b4ffae854d7372323ded48afbf8f57384652130e')
  const manifesto=hash(file), cfg=config()
  if(ufficiale) assert.equal(manifesto,cfg.attese.sha256)
  else {
    assert.notEqual(manifesto,cfg.attese.sha256)
    cfg.attese=null
  }
  const doc=leggi(file)
  assert.equal(doc.schema,'andrea.auto11.finalisti')
  assert.equal(doc.versione,1)
  assert.equal(doc.stato,'completo')
  const modelli={A:doc.A.sha256,E:doc.finalisti.E.sha256,R:doc.finalisti.R.sha256}
  for(const [k,v] of Object.entries(modelliCostanti())) modelli['K'+k[1]]=sha(v)
  const coincidenti=modelli.E===modelli.R
  const eseguibili={...leggi(join(dir,'piano.json')).eseguibili,modello:modelli.A,modelli}
  if(coincidenti) for(const k of ['E-R','R-A','R-C']) cfg.partite[k]=0
  return {mandato,storico,integrazione,ufficiale,manifesto,eseguibili,coincidenti,...cfg}
}

// Il piano fissa il codice e la configurazione prima del calcolo.
// Il secondo sigillo blocca anche i dati derivati prima di aprire il banco.
function fonti(ufficiale) {
  const nomi=['auto12','auto11','auto10','auto09','auto08','auto07','auto06','auto05','auto04',
    'auto03','auto01','banco','pilota','replica']
  const files=nomi.flatMap(d=>readdirSync(join(root,d),{recursive:true,withFileTypes:true})
    .filter(x=>x.isFile() && /\.(mjs|json)$/.test(x.name))
    .map(x=>relative(root,join(x.parentPath,x.name)).replaceAll('\\','/')))
  files.push('../incarichi/AUTO-12.md','runs/P03-01/C.pesi','runs/AUTO-03/sviluppo/confronti.json.gz',
    'runs/AUTO-11/SHA256SUMS','runs/AUTO-11/piano.json','runs/AUTO-11/finalisti.json')
  if(ufficiale) for(const n of ['PIANO.md','MISURE.md','APERTURE.md','IMPORTAZIONE.md','test.log'])
    files.push('runs/AUTO-12/'+n)
  return Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
}

export function verifica(offline,file=standard,dir=out) {
  const ufficiale=dir===out, path=join(dir,'piano.json'), piano=leggi(path)
  const {codice,utc,ambiente:host,sha256,...dati}=piano
  assert.deepEqual(dati,parametri(file,ufficiale))
  if(!offline) assert.deepEqual(host,ambiente())
  assert.deepEqual(sha256,fonti(ufficiale))
  return hash(path)
}

export function congela(file=standard,dir=out) {
  const ufficiale=dir===out
  if(ufficiale) {
    ramo()
    assert.equal(git('status','--porcelain'),'')
    assert.equal(git('rev-list','--first-parent','--merges','-1','HEAD'),integrazione)
    assert.equal(git('rev-parse',integrazione+'^1'),mandato)
    assert.equal(git('rev-parse',integrazione+'^2'),storico)
  }
  const dati=parametri(file,ufficiale)
  const piano={codice:ufficiale?git('rev-parse','HEAD'):null,utc:ora(),ambiente:ambiente(),
    ...dati,sha256:fonti(ufficiale)}
  sigilla(join(dir,'piano.json'),json(piano),false)
  console.log('Piano',verifica(false,file,dir))
}

export function registra(titolo,files) {
  ramo()
  assert.equal(git('diff','--name-only','HEAD','--','ricerca/auto12','ricerca/runs/AUTO-12/piano.json'),'')
  const nomi=files.map(n=>'ricerca/runs/AUTO-12/'+n).sort()
  const presenti=git('ls-tree','-r','--name-only','HEAD','--',...nomi)
  if(!presenti) {
    const staged=git('diff','--cached','--name-only')
    if(staged) assert(staged.split('\n').every(n=>nomi.includes(n)))
    for(const n of files) if(n.endsWith('.json'))
      assert(!/Users[\\/]|AppData|password|Bearer |private.key|access.token/i.test(readFileSync(f(n),'utf8')))
    git('add','--',...nomi)
    assert.deepEqual(git('diff','--cached','--name-only').split('\n'),nomi)
    git('diff','--cached','--check')
    git('commit','-m','AUTO-12 '+titolo,'--',...nomi)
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
