import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, release } from 'node:os'
import { root, modello, leggi, peso, hash, sha, json, invariato, ora, go, cerca, apri } from '../auto01/comune.mjs'
import { compare, parse } from '../banco/risposta.mjs'

const mandato='33bd1c8e05c1c9f0c5f7c6bdaad2fb4ec5856061'
const storico='b1909f64607ed7be635c9b52234edab4d5bca5a5'
const git=(...args)=>execFileSync('git',args,{cwd:join(root,'..'),windowsHide:true,encoding:'utf8'}).trim()
export const out=join(root,'runs/AUTO-05')
const f=nome=>join(out,nome)
const ambiente=()=>({cpu:cpus()[0].model.trim(),logici:cpus().length,sistema:release(),node:process.version})
function impronta(file) {
  const name=join(root,file)
  if (file==='../ORCHESTRATORE.md') return sha(readFileSync(name,'utf8').replaceAll('\r\n','\n'))
  return hash(name)
}

function provenienza(offline) {
  const percorso=join(root,'runs/AUTO-04/piano.json')
  assert.equal(hash(percorso),'d7280420e913d58e58db3478bcdd37c729cf8ff8901e1c682c307c04d11d0552')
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
  ramo()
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
  assert.equal(git('branch','--show-current'),'esperimenti/auto-05')
  assert.equal(git('diff','--name-only',mandato,'--','ORCHESTRATORE.md'),'')
  assert.equal(git('diff','--name-only',storico,'--','ricerca',':!ricerca/auto05',':!ricerca/runs/AUTO-05'),'')
}

function congela() {
  ramo()
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-parse','HEAD^^1'),mandato)
  assert.equal(git('rev-parse','HEAD^^2'),storico)
  const files=git('ls-files','ricerca/auto05','ricerca/runs/AUTO-05','ricerca/src','ricerca/auto01','ricerca/auto02','ricerca/auto03','ricerca/auto04','ricerca/runs/AUTO-04/piano.json',
    'ricerca/banco/*.mjs','ricerca/sel','ricerca/pilota','ricerca/replica/simmetrie.mjs',
    'ricerca/qualita/base.mjs','ricerca/esterno/storico.mjs','ricerca/conferma/aperture.mjs',
    'ricerca/runs/*/SHA256SUMS').split('\n').map(s=>s.slice(8))
  files.push('../ORCHESTRATORE.md','../laboratorio/tattica/package-lock.json',
    '../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js')
  const sha256=Object.fromEntries(files.sort().map(file=>[file,impronta(file)]))
  const piano={mandato,storico,codice:git('rev-parse','HEAD'),utc:ora(),ambiente:ambiente(),
    eseguibili:provenienza(false),secondi:7200,preparazioneMs:45000,
    semi:{aperture:54106,studio:'20000 + i * 1000',controllo:'30000 + i * 1000',
      storie:'15010 + i * 100',ricette:'15020 + i * 100',training:'15040 + i * 100 + j',
      costo:15071,bootstrap:15081},
    quota:go,figlio:2097152,flussi:12,ttMiB:120,thread:1,ponder:false,mode:'PVS',
    cicli:6,percorsi:['D','R'],studio:40,controllo:12,sfida:32,massimo:1408,turniPerColore:16,
    storiePerPercorso:128,varianti:4,stabilita:45,margineCp:40,passi:120,lr:.001,deriva:.03,
    gpu:'RTX 3090',costo:60,limiteCosto:1.10,repliche:10000,sha256}
  invariato(f('piano.json'),json(piano))
  console.log('Piano',verifica(false))
}

export function registra(titolo,files) {
  ramo()
  verifica(false)
  const nomi=files.map(n=>'ricerca/runs/AUTO-05/'+n).sort()
  const presenti=git('ls-tree','-r','--name-only','HEAD','--',...nomi)
  if(!presenti) {
    const staged=git('diff','--cached','--name-only')
    if(staged) assert(staged.split('\n').every(n=>nomi.includes(n)))
    for(const n of files) if(n.endsWith('.json'))
      assert(!/Users[\\/]|AppData|password|Bearer |private.key|access.token/i.test(readFileSync(f(n),'utf8')))
    git('add','--',...nomi)
    assert.deepEqual(git('diff','--cached','--name-only').split('\n'),nomi)
    git('diff','--cached','--check')
    git('commit','-m','AUTO-05 '+titolo,'--',...nomi)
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
  if(process.argv[2]==='prova') await collaudo()
  else if(process.argv[2]==='congela') congela()
  else throw Error('Scegli prova o congela')
}
