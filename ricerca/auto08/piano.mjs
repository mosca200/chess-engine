import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, release } from 'node:os'
import { root, leggi, hash, sha, json, invariato, ora, go } from '../auto01/comune.mjs'

import { provenienza as precedente } from '../auto07/piano.mjs'

const mandato='e9b3767dc1a56edbcdf3b71d5a75d4b7f1c09342'
const storico='492be8f43a9938d63263e69070b882b39c01dd8c'
export const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
const semi={ER:18011,E:[18022,18023],R:[18032,18033],aperture:18061,bootstrap:18081}
export const out=join(root,'runs/AUTO-08')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
function impronta(file) {
  const name=join(root,file)
  if (file==='../ORCHESTRATORE.md') return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

export function provenienza(offline) {
  const eseguibili=precedente(offline)
  const piano=join(root,'runs/AUTO-07/piano.json')
  assert.equal(hash(piano),'c2950e821c33125f96fde6ab0f189e9d846d7a8faaeeacd7f9a30f986607f06b')
  assert.equal(hash(join(root,'runs/AUTO-07/SHA256SUMS')),'6ca07f6cc453a7c529e7c8847f8b281d72453ee56e7f156926c6cb45c5ab696e')
  assert.deepEqual(leggi(piano).eseguibili,eseguibili)
  for(const [file,s] of Object.entries(leggi(piano).sha256)) {
    if(file==='../ORCHESTRATORE.md') {
      if(!offline) assert.equal(sha(execFileSync('git',['show',storico+':ORCHESTRATORE.md'],{cwd:root})),s)
    } else assert.equal(impronta(file),s,file)
  }
  assert.equal(hash(join(root,'runs/AUTO-03/SHA256SUMS')),'df25bebbbed508decb14c8cb00ed98fe68bad788bd58d6dded8b9a3e5c4d597f')
  const modello=impronta('runs/AUTO-03/modello.txt')
  assert.equal(modello,'b3f04e07fe640d99a64f184201aca3895a2c12b2bfd633e411b7f23ee2e7df6b')
  const interprete='2aac6c8567297b11788a3d67f08d41a26cd46a11ccfcdfd4d3ff136080702101'
  if(!offline) assert.equal(impronta('build/interprete.exe'),interprete)
  return {...eseguibili,modello,interprete}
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
  assert.equal(git('branch','--show-current'),'esperimenti/auto-08')
  assert.equal(git('diff','--name-only',mandato,'--','ORCHESTRATORE.md'),'')
  assert.equal(git('diff','--name-only',storico,'--','ricerca',':!ricerca/auto08',':!ricerca/runs/AUTO-08'),'')
}

function congela() {
  ramo()
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-parse','HEAD^^1'),mandato)
  assert.equal(git('rev-parse','HEAD^^2'),storico)
  const files=git('ls-files','ricerca/auto08','ricerca/runs/AUTO-08',
    'ricerca/auto07','ricerca/runs/AUTO-07/piano.json','ricerca/runs/AUTO-07/SHA256SUMS',
    'ricerca/runs/AUTO-03/modello.txt','ricerca/runs/AUTO-03/SHA256SUMS','ricerca/runs/AUTO-05/piano.json','ricerca/runs/AUTO-05/SHA256SUMS',
    'ricerca/auto06','ricerca/runs/AUTO-06/piano.json','ricerca/runs/AUTO-06/SHA256SUMS',
    'ricerca/runs/AUTO-03/build.json','ricerca/runs/AUTO-01/requirements.txt').split('\n').map(s=>s.slice(8))
  files.push('../ORCHESTRATORE.md')
  const sha256=Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
  const piano={mandato,storico,codice:git('rev-parse','HEAD'),utc:ora(),ambiente:ambiente(),
    eseguibili:provenienza(false),secondi:7200,riservaMs:30000,
    semi,quota:go,tettoA:2*go,flussi:12,ttMiB:120,thread:1,ponder:false,modalita:['C','A','S'],
    generazioni:3,gruppo:5,studio:{famiglie:8,radici:24,massimo:1200},campione:5920*4,
    finale:{famiglie:24,radici:48,massimo:384,bootstrap:10000,primaria:'R'},
    criterio:'E candidato solo con almeno due modalità in finale, quattro risultati sopra 50% senza identità di E né anomalie',sha256}
  invariato(f('piano.json'),json(piano))
  console.log('Piano',verifica(false))
}

export function registra(titolo,files) {
  ramo()
  verifica(false)
  const nomi=files.map(n=>'ricerca/runs/AUTO-08/'+n).sort()
  const presenti=git('ls-tree','-r','--name-only','HEAD','--',...nomi)
  if(!presenti) {
    const staged=git('diff','--cached','--name-only')
    if(staged) assert(staged.split('\n').every(n=>nomi.includes(n)))
    for(const n of files) if(n.endsWith('.json'))
      assert(!/Users[\\/]|AppData|password|Bearer |private.key|access.token/i.test(readFileSync(f(n),'utf8')))
    git('add','--',...nomi)
    assert.deepEqual(git('diff','--cached','--name-only').split('\n'),nomi)
    git('diff','--cached','--check')
    git('commit','-m','AUTO-08 '+titolo,'--',...nomi)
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
