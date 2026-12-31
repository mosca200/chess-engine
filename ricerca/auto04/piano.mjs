import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, release } from 'node:os'
import { root, modello, leggi, peso, hash, sha, json, invariato, ora, go, cerca, apri } from '../auto01/comune.mjs'
import { compare, parse } from '../banco/risposta.mjs'

const mandato='b62414a4cc57c4938518b9552c37588dc6b8e872'
const storico='a628bd6536b998b4d44704fb289561d5f2b2065a'
const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
export const out=join(root,'runs/AUTO-04')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
function impronta(file) {
  const name=join(root,file)
  if (file==='../ORCHESTRATORE.md') return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

function provenienza(offline) {
  const percorso=join(root,'runs/AUTO-03/piano.json')
  assert.equal(hash(percorso),'ac1c1723f62d35685cd019498e532d2cb54208ebc939ccccc6a8b5fab44c7d38')
  const {eseguibili,sha256}=leggi(percorso)
  for(const [file,s] of Object.entries(sha256)) {
    if(file!=='../ORCHESTRATORE.md') assert.equal(impronta(file),s,file)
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
  assert.deepEqual([piano.mandato,piano.storico,piano.eseguibili],[mandato,storico,provenienza(offline)])
  if(!offline) assert.deepEqual(piano.ambiente,ambiente())
  for(const [file,v] of Object.entries(piano.sha256)) assert.equal(impronta(file),v,file)
  return hash(f('piano.json'))
}

async function collaudo() {
  const a=await apri('C'), b=await apri('spento')
  const dati=[]
  try {
    assert.deepEqual(a.greeting,b.greeting)
    for (const storia of [[],['e2e4'],['e2e4','a7a5','e4e5','d7d5'],['g1f3','g8f6','f3g1','f6g8']]) {
      const x=await cerca(a,storia,go), y=await cerca(b,storia,go)
      for(const q of [x,y]) assert.equal(parse(q,'PVS').nodes,go)
      compare(x.lines,y.lines,storia)
      dati.push({storia,x,y})
    }
  } finally { await Promise.all([a.close(),b.close()]) }
  invariato(f('ripristino.json'),json(dati))
  console.log('Ripristino C verificato',provenienza(false))
}

function ramo() {
  assert.equal(git('branch','--show-current'),'esperimenti/auto-04')
  assert.equal(git('diff','--name-only',mandato,'--','ORCHESTRATORE.md'),'')
  assert.equal(git('diff','--name-only',storico,'--','ricerca',':!ricerca/auto04',':!ricerca/runs/AUTO-04'),'')
}

function congela() {
  ramo()
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-parse','HEAD^^1'),mandato)
  assert.equal(git('rev-parse','HEAD^^2'),storico)
  const files=git('ls-files','ricerca/auto04','ricerca/runs/AUTO-04','ricerca/src','ricerca/auto01','ricerca/auto02','ricerca/auto03',
    'ricerca/banco/*.mjs','ricerca/sel','ricerca/pilota','ricerca/replica/simmetrie.mjs',
    'ricerca/qualita/base.mjs','ricerca/esterno/storico.mjs','ricerca/conferma/aperture.mjs',
    'ricerca/runs/*/SHA256SUMS').split('\n').map(s=>s.slice(8))
  files.push('../ORCHESTRATORE.md','../laboratorio/tattica/package-lock.json',
    '../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js')
  const sha256=Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
  const piano={mandato,storico,codice:git('rev-parse','HEAD'),utc:ora(),ambiente:ambiente(),
    eseguibili:provenienza(false),secondi:3600,semi:{aperture:53106,studio:[15000,16000],verifica:[17000,18000],
      baseControllo:14010,baseConservazione:14020,baseCampione:14030,basePeso:14035,baseTraining:14040,
      costo:14071,bootstrap:14081},
    quota:go,figlio:2097152,flussi:12,partite:[48,96,48,96,480],turniPerColore:16,
    storiePerProposta:96,stabilita:45,margineCp:40,passi:320,costo:60,limiteCosto:1.10,repliche:10000,sha256}
  invariato(f('piano.json'),json(piano))
  console.log('Piano',verifica(false))
}

export function registra(titolo,files) {
  ramo()
  verifica(false)
  const nomi=files.map(n=>'ricerca/runs/AUTO-04/'+n).sort()
  const presenti=git('ls-tree','-r','--name-only','HEAD','--',...nomi)
  if(!presenti) {
    const staged=git('diff','--cached','--name-only')
    if(staged) assert(staged.split('\n').every(n=>nomi.includes(n)))
    for(const n of files) if(n.endsWith('.json'))
      assert(!/Users[\\/]|AppData|password|Bearer |private.key|access.token/i.test(readFileSync(f(n),'utf8')))
    git('add','--',...nomi)
    assert.deepEqual(git('diff','--cached','--name-only').split('\n'),nomi)
    git('diff','--cached','--check')
    git('commit','-m','AUTO-04 '+titolo,'--',...nomi)
  }
  for(const n of nomi) assert.equal(git('rev-parse','HEAD:'+n),git('hash-object',n))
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
  if(process.argv[2]==='prova') await collaudo()
  else if(process.argv[2]==='congela') congela()
  else throw Error('Scegli prova o congela')
}
