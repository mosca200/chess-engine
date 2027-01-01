import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, release } from 'node:os'
import { root, modello, leggi, peso, hash, sha, json, invariato, ora, go } from '../auto01/comune.mjs'

const mandato='2b3583aa28b4615a6cd92cbecba601e34e2ffb0d'
const storico='2ca5e1e2f635565239130215195511f973e49410'
export const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
export const semi=[17011,17012,17013]
export const out=join(root,'runs/AUTO-07')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
function impronta(file) {
  const name=join(root,file)
  if (file==='../ORCHESTRATORE.md') return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

export function provenienza(offline) {
  const percorso=join(root,'runs/AUTO-05/piano.json')
  assert.equal(hash(percorso),'d86db184879444d1bf6bdb47046c9953a2a2d73235fe0805c7f0155aa4ab2d63')
  const previo=join(root,'runs/AUTO-06/piano.json')
  assert.equal(hash(previo),'0425e0300a77cce0d7be6de487e2e066c02749f4fca3e3d44c0c901f733a3253')
  assert.equal(hash(join(root,'runs/AUTO-06/SHA256SUMS')),'9a1cf3639e94cef268d43adf13904f9b322d1b0e58c38cd94200944ab5276bb6')
  const {eseguibili,sha256}=leggi(previo)
  const antico=leggi(percorso)
  assert.deepEqual(antico.eseguibili,eseguibili)
  for(const [file,s] of Object.entries(antico.sha256)) {
    if(file==='../ORCHESTRATORE.md') {
      if(!offline) assert.equal(sha(execFileSync('git',['show',leggi(previo).storico+':ORCHESTRATORE.md'],{cwd:root})),s)
    } else assert.equal(impronta(file),s,file)
  }
  for(const [file,s] of Object.entries(sha256)) {
    if(file==='../ORCHESTRATORE.md') {
      if(!offline) assert.equal(sha(execFileSync('git',['show',storico+':ORCHESTRATORE.md'],{cwd:root})),s)
    } else assert.equal(impronta(file),s,file)
  }
  assert.equal(eseguibili.base,'e22deec7f97f349a35d3035d3a855d3a6123278e')
  assert.equal(hash(peso),eseguibili.pesi)
  assert.equal(eseguibili.politica,leggi(join(root,'runs/AUTO-03/build.json')).artifacts['build/motore.exe'])
  if (!offline) {
    assert.equal(hash(modello('C').exe),eseguibili.C)
    assert.equal(hash(modello('spento').exe),eseguibili.politica)
  }
  return eseguibili
}

export function verifica(offline) {
  const piano=leggi(f('piano.json'))
  assert.deepEqual(piano.semi.training,semi)
  assert.deepEqual([piano.mandato,piano.storico,piano.eseguibili],[mandato,storico,provenienza(offline)])
  if(!offline) assert.deepEqual(piano.ambiente,ambiente())
  for(const [file,v] of Object.entries(piano.sha256)) assert.equal(impronta(file),v,file)
  return hash(f('piano.json'))
}

export function ramo() {
  assert.equal(git('branch','--show-current'),'esperimenti/auto-07')
  assert.equal(git('diff','--name-only',mandato,'--','ORCHESTRATORE.md'),'')
  assert.equal(git('diff','--name-only',storico,'--','ricerca',':!ricerca/auto07',':!ricerca/runs/AUTO-07'),'')
}

function congela() {
  ramo()
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-parse','HEAD^^1'),mandato)
  assert.equal(git('rev-parse','HEAD^^2'),storico)
  const files=git('ls-files','ricerca/auto07','ricerca/runs/AUTO-07',
    'ricerca/runs/AUTO-05/piano.json','ricerca/runs/AUTO-05/SHA256SUMS',
    'ricerca/auto06','ricerca/runs/AUTO-06/piano.json','ricerca/runs/AUTO-06/SHA256SUMS',
    'ricerca/runs/AUTO-03/build.json','ricerca/runs/AUTO-01/requirements.txt').split('\n').map(s=>s.slice(8))
  files.push('../ORCHESTRATORE.md')
  const sha256=Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
  const piano={mandato,storico,codice:git('rev-parse','HEAD'),utc:ora(),ambiente:ambiente(),
    eseguibili:provenienza(false),secondi:7200,riservaMs:30000,
    semi:{training:semi,aperture:17061,bootstrap:17081},
    quota:go,figlio:2097152,flussi:12,ttMiB:120,thread:1,ponder:false,mode:'PVS',
    passi:120,lr:.001,deriva:.03,scala:180,varianti:['P','V'],stabilita:45,margineCp:40,
    verifica:1760,famiglie:24,aperture:48,partitePerSeme:192,massimo:576,bootstrap:10000,
    criterio:'Primo seme soltanto, nessuna anomalia e minimo delle due percentuali di P > 50',sha256}
  invariato(f('piano.json'),json(piano))
  console.log('Piano',verifica(false))
}

export function registra(titolo,files) {
  ramo()
  verifica(false)
  const nomi=files.map(n=>'ricerca/runs/AUTO-07/'+n).sort()
  const presenti=git('ls-tree','-r','--name-only','HEAD','--',...nomi)
  if(!presenti) {
    const staged=git('diff','--cached','--name-only')
    if(staged) assert(staged.split('\n').every(n=>nomi.includes(n)))
    for(const n of files) if(n.endsWith('.json'))
      assert(!/Users[\\/]|AppData|password|Bearer |private.key|access.token/i.test(readFileSync(f(n),'utf8')))
    git('add','--',...nomi)
    assert.deepEqual(git('diff','--cached','--name-only').split('\n'),nomi)
    git('diff','--cached','--check')
    git('commit','-m','AUTO-07 '+titolo,'--',...nomi)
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
