import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { cpus, release, totalmem } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { compare } from '../banco/risposta.mjs'
import { eseguibili as pilot, pesi } from '../sel/processi.mjs'
import { limiti } from './partite.mjs'
import { out, root, hash, sha, peso, modello, leggi, batch, C, apri, cerca, controlla, go,
  gameFromStart, conserva, ora, controlloPersonale } from './comune.mjs'

const git = (...args) => execFileSync('git', args, { cwd:join(root,'..'), windowsHide:true, encoding:'utf8' }).trim()
const mandato = '5bf1feceb490f67b6223cca3aea1800330b22917'
const pilota = '0fec750ee2be28ed50725ffb6d12dfdeac78ea0b'
const G0 = 'e22deec7f97f349a35d3035d3a855d3a6123278e'
const piano = join(out,'piano.json')
const firma = f => f === '../ORCHESTRATORE.md' ?
  sha(readFileSync(join(root,f),'utf8').replaceAll('\r\n','\n')) : hash(join(root,f))
const ambiente = () => ({ node:process.version, sistema:process.platform, arch:process.arch,
  versione:release(), cpu:cpus()[0].model.trim(), logici:cpus().length, ram:totalmem() })
const exe = () => ({ C:hash(modello('C').exe), rete:hash(modello('G1').exe) })
function build() {
  const b = leggi(join(out,'build-C.json')), s = leggi(join(root,'runs/P03-01-SEL/build-C.json'))
  const n = leggi(join(out,'build-rete.json'))
  for (const k of ['inputs','toolchain','configuration','versions']) assert.deepEqual(b[k],s[k])
  assert.equal(n.configuration.buildType,'Release')
  for (const [f,d] of Object.entries(n.inputs)) assert.equal(firma(f),d,f)
  assert.equal(b.artifacts['build/motore.exe'],pilot.C)
  const sel = leggi(join(root,'runs/P03-01-SEL/piano.json')).configurazione
  assert.deepEqual([sel.commit.C,sel.eseguibili.C,sel.pesi],[G0,pilot.C,pesi])
  assert.equal(hash(peso),pesi)
  assert.equal(readFileSync(peso,'utf8'),'Andrea-P03-01-v1\n5 3 3 17 -2 4 200\n')
  return { C:pilot.C, rete:n.artifacts['build/motore.exe'] }
}

export function verifica(offline) {
  const info = leggi(piano)
  assert.deepEqual([info.mandato, info.pilota, info.G0, info.pesi, info.limiti],[mandato,pilota,G0,pesi,limiti])
  for (const [f,d] of Object.entries(info.sha256)) assert.equal(firma(f),d,f)
  assert.deepEqual(info.eseguibili,build())
  if (!offline) {
    assert.deepEqual(info.eseguibili,exe())
    assert.deepEqual(info.ambiente,ambiente())
  }
  return hash(piano)
}

export async function provaBase() {
  controlloPersonale()
  const a = await apri('C'), b = await apri('spento')
  const storie = [[],['e2e4','c7c5'],['d2d4','d7d5','c2c4'],['e2e4','a7a5','e4e5','d7d5']]
  const test = []
  try {
    assert.deepEqual(a.greeting,b.greeting)
    for (const storia of storie) {
      const game = gameFromStart(storia)
      const r = await cerca(a,storia,go), s = await cerca(b,storia,go)
      controlla(r,game,go)
      controlla(s,game,go)
      compare(r.lines,s.lines,storia)
      test.push({storia,C:r,spento:s})
    }
  } finally { await Promise.all([a.close(),b.close()]) }
  const fens = storie.map(s => gameFromStart(s).board.fen())
  assert.deepEqual(batch(modello('C'),fens),fens.map(C))
  assert.deepEqual(batch({exe:modello('spento').exe,args:[]},fens),batch({exe:modello('C').exe,args:[]},fens))
  conserva('ripristino.json', test)
  console.log('Ripristino C e avvio senza opzioni verificati')
}

function congela() {
  assert.equal(git('branch','--show-current'),'esperimenti/auto-01')
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-parse','HEAD^^1'),mandato)
  assert.equal(git('rev-parse','HEAD^^2'),pilota)
  assert.equal(git('diff','--name-only',mandato,'HEAD','--','ORCHESTRATORE.md'),'')
  const modifiche = git('diff','--name-only',pilota,'HEAD','--','ricerca').split('\n')
  for (const f of modifiche) assert(/^ricerca\/(auto01\/|runs\/AUTO-01\/|src\/|tests\/modules\/network.cpp$)/.test(f),f)
  assert.deepEqual(exe(),build())
  const gpu = leggi(join(out,'gpu.json'))
  assert(gpu.dispositivo === 'cuda:0' && gpu.prima !== gpu.dopo && gpu.picco > 0)
  const files = ['../ORCHESTRATORE.md','../laboratorio/tattica/package-lock.json',
    '../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js',
    ...git('ls-files','ricerca/auto01','ricerca/src','ricerca/tests/modules/network.cpp',
      'ricerca/runs/AUTO-01','ricerca/sel','ricerca/pilota','ricerca/banco/*.mjs',
      'ricerca/replica/simmetrie.mjs','ricerca/qualita/base.mjs','ricerca/conferma/aperture.mjs',
      'ricerca/esterno/storico.mjs','ricerca/runs/P03-01/SHA256SUMS',
      'ricerca/runs/P03-01-SEL/SHA256SUMS','ricerca/runs/P03-01-SEL/piano.json')
      .split('\n').map(f=>f.slice(8))]
  assert(files.includes('auto01/rete.py') && files.includes('runs/AUTO-01/PIANO.md'))
  const sha256 = Object.fromEntries(files.sort().map(f=>[f,firma(f)]))
  conserva('piano.json',{mandato,pilota,G0,codice:git('rev-parse','HEAD'),utc:ora(),
    ambiente:ambiente(),gpu:gpu.ambiente,eseguibili:exe(),pesi,limiti,
    semi:{G1:11011,aggiornamento:11012,esplorazione:11021,casuale:11022,aperture:53103,bootstrap:11050},
    rete:{ingressi:782,nascoste:8,Q:1024,limiteCp:96,tolleranzaCp:0,lotto:512,passi:[2400,400]},
    radici:256,esplorazione:64,nodiFiglio:7*go,nodiPrimaDopo:go,massimoRadice:4194304,
    partite:[128,384],repliche:10000,sogliaCosto:.1,sha256})
  console.log('Piano',verifica(false))
}

export function manifesto(offline) {
  const files = readdirSync(out, { recursive:true, withFileTypes:true })
    .filter(x=>x.isFile() && x.name!=='SHA256SUMS')
    .map(x=>join(x.parentPath,x.name).slice(out.length+1).replaceAll('\\','/')).sort()
  const s = files.map(f=>hash(join(out,f))+'  '+f+'\n').join('')
  if (offline) assert.equal(readFileSync(join(out,'SHA256SUMS'),'utf8'),s)
  return s
}

if (import.meta.main) {
  if (process.argv[2] === 'prova') await provaBase()
  else if (process.argv[2] === 'congela') congela()
  else throw Error('Scegli prova o congela')
}