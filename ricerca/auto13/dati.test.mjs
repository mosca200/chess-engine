import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempDisposableSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { keys } from '../replica/simmetrie.mjs'

const lab=createRequire(new URL('../../laboratorio/tattica/package.json',import.meta.url))
const {Chess}=lab('chess.js')
const exe=fileURLToPath(new URL('../build/dati.exe',import.meta.url))
const sets=['train','val','test']
const start=new Chess().fen()
const opening='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O'
const notes='1.e4! {[%eval -9.90]\n testo} e5 2. Nf3 $15 (2. Qh9 (2. Qa0)) Nc6?! 3.Bb5 a6 4.Ba4 Nf6 ; ignora Qxg8\n 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O'
const game=(moves=opening,result='1-0',term='Normal',name='A')=>
  '[Event "Sintetico"]\n[White "'+name+'"]\n[Black "B"]\n[Result "'+result+'"]\n'+
  (term?'[Termination "'+term+'"]\n':'')+'\n'+moves+' '+result+'\n\n'

function fixture(t,blocked=[],studio=[]) {
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto13-dati-'))
  t.after(()=>tmp.remove())
  const dir=tmp.path
  const path=n=>join(dir,n)
  writeFileSync(path('protette.fen'),blocked.join('\n'))
  writeFileSync(path('studio.fen'),studio.join('\n'))
  const args=mode=>[mode,dir,path('protette.fen'),...mode==='umano'?[path('studio.fen')]:[]]
  function run(input,mode='umano',status=0) {
    const p=spawnSync(exe,args(mode),{input,encoding:'utf8',windowsHide:true})
    assert.equal(p.status,status,p.stderr)
    return status===0?JSON.parse(p.stdout):p.stderr
  }
  function rows(k) {
    const b=readFileSync(path(k+'.bin'))
    assert.equal(b.length%80,0)
    return Array.from({length:b.length/80},(_,i)=>{
      const r=b.subarray(80*i,80*i+80)
      const x=Array.from({length:38},(_,j)=>r.readUInt16LE(2*j))
      assert.equal(r[77],0)
      return {x,y:r[76],n:r.readUInt16LE(78)}
    })
  }
  return {dir,path,run,rows,args}
}

// Rete sintetica diadica. Il passaggio diretto dagli indici del corpus
// viene confrontato con --predict sulle FEN, senza riutilizzare l'encoder C++.
function predict(dir,rows,fens) {
  const b=Buffer.alloc(28+4*(783*32+33*3))
  b.write('ANDWDL01')
  for(const [j,n] of [782,32,3].entries()) b.writeUInt32LE(n,8+j*4)
  const w=(i,j)=>(((i+1)*(j+1))%67-33)/128
  const v=(j,k)=>(((j+1)*(k+1))%53-26)/128
  for(let i=0;i<782;++i) for(let j=0;j<32;++j) b.writeFloatLE(w(i,j),20+4*(32*i+j))
  for(let j=0;j<32;++j) for(let k=0;k<3;++k) b.writeFloatLE(v(j,k),20+4*(32*783+3*j+k))
  let h=14695981039346656037n
  for(const z of b.subarray(0,-8)) h=BigInt.asUintN(64,(h^BigInt(z))*1099511628211n)
  b.writeBigUInt64LE(h,b.length-8)
  const path=join(dir,'rete-sintetica.wdl')
  writeFileSync(path,b)
  const ref=rows.map(({x})=>{
    const a=Array(32).fill(0)
    for(const i of x) if(i!==782) for(let j=0;j<32;++j) a[j]+=w(i,j)
    const p=[0,1,2].map(k=>Math.exp(a.reduce((s,t,j)=>s+Math.max(0,t)*v(j,k),0)))
    const sum=p.reduce((s,x)=>s+x)
    return p.map(e=>e/sum)
  })
  const cpp=execFileSync(fileURLToPath(new URL('../build/wdl.exe',import.meta.url)),
    ['--wdl',path,'--predict'],{input:fens.join('\n')+'\n',encoding:'utf8',windowsHide:true})
      .trim().split(/\r?\n/).map(line=>line.split(' ').slice(0,3).map(Number))
  assert.equal(cpp.length,ref.length)
  for(const [j,p] of cpp.entries()) for(let k=0;k<3;++k) assert(Math.abs(p[k]-ref[j][k])<1e-12)
  return cpp
}

// Codifica indipendente delle case a partire da una FEN di chess.js.
function vector(fen) {
  const [board,turn,castle,ep]=fen.split(' '), x=[768]
  const pieces='PNBRQKpnbrqk', white=turn==='w'
  let pos=0
  for(const c of board.replaceAll('/','')) {
    if(pieces.includes(c)) {
      const type=(pieces.indexOf(c)+(white?0:6))%12
      x.push(type*64+(pos^(white?56:0)))
      ++pos
    } else pos+=Number(c)
  }
  for(const c of castle) if(c!=='-') x.push(770+('KQkq'.indexOf(c)^(white?0:2)))
  if(ep!=='-') x.push(774+'abcdefgh'.indexOf(ep[0]))
  while(x.length<38) x.push(782)
  return x.sort((a,b)=>a-b)
}

function positions(moves) {
  const b=new Chess(), list=[]
  for(const token of moves.split(' ')) {
    list.push(b.fen())
    b.move(token)
  }
  return list
}

test('linea SAN legale prima della mossa, annotazioni scartate, filtri ed esito dal tratto',t=>{
  const f=fixture(t)
  const pgn=game(notes)+game()+game(opening,'0-1')+
    game('f3 e5 g4 Qh4# e4 c5 Nf3 d6')+game('f3 e5 g4 Qh4#','0-1')+
    game('e5 d5')+game('e4 {')+game(opening,'*')+game(opening,'0-1','Time forfeit')+
    game(opening,'1/2-1/2','Abandoned')+game(opening,'1-0','')+
    game().replace('[White','[SetUp "1"]\n[White')+game().replace('O-O 1-0','O-O 0-1')
  const s=f.run(pgn.replaceAll('\n','\r\n'))
  assert.equal(s.partite,13)
  assert.equal(s.partiteUsate,1)
  assert.equal(s.duplicatiConEsitoDiverso,1)
  assert.equal(s.senzaTermination,1)
  assert.deepEqual(s.scarti,{risultato:2,tempo:1,termineTecnicoOAnomalo:2,posizioneOVariante:1,
    sintassi:1,mossaIllegale:1,terminaleIncoerente:1,menoDiOttoSemimosse:1,lineaDuplicata:2,solePosizioniProtette:0})
  assert.equal(s.righe,2)
  const pos=positions(opening)
  const rows=sets.flatMap(f.rows)
  const offset=pos.findIndex(fen=>String(vector(fen))===String(rows[0].x))
  assert(offset>=0 && offset<8)
  for(const [j,{x,y,n}] of rows.entries()) {
    assert.equal(n,2)
    assert.equal(y,offset%2?2:0)
    assert.deepEqual(x,vector(pos[offset+8*j]))
  }
})

test('stessa posizione, nomi, commenti, continuazioni ed esiti differenti danno gli stessi 782 ingressi',t=>{
  const board=new Chess()
  for(const s of opening.split(' ')) board.move(s)
  const next=board.moves()
  const original=fixture(t)
  original.run(game(notes+' '+next[0]))
  const first=sets.flatMap(original.rows)[0]
  const others=fixture(t)
  others.run(next.slice(1).map(s=>game(opening+' '+s,'0-1','Normal','Z')).join(''))
  const match=sets.flatMap(others.rows).find(r=>String(r.x)===String(first.x))
  assert(match)
  assert.deepEqual(match.x,first.x)
  assert.equal(match.y,2-first.y)
  const fens=positions(opening)
  const other=sets.flatMap(original.rows)[1]
  const rows=[first,match,other]
  const p=predict(original.dir,rows,rows.map(r=>fens.find(f=>String(vector(f))===String(r.x))))
  assert.deepEqual(p[0],p[1])
  assert.notDeepEqual(p[0],p[2])
})

test('tutte le partite ammissibili pesano uno e le orbite sono disgiunte anche per simmetria',t=>{
  const openingFens=positions(opening)
  // La posizione invertita corrisponde alla stessa orbita del primo campione.
  const invert=fen=>{
    const [board,turn,castle,ep,hm,n]=fen.split(' ')
    const flip=c=>String.fromCharCode(c.charCodeAt(0)^32)
    const b=board.split('/').reverse().join('/').replace(/[a-z]/gi,flip)
    return [b,turn==='w'?'b':'w',[...'KQkq'].filter(c=>castle.includes(flip(c))).join('')||'-',
      ep==='-'?'-':ep[0]+(9-Number(ep[1])),hm,n].join(' ')
  }
  const f=fixture(t,openingFens.map(invert))
  const blocked=f.run(game())
  assert.equal(blocked.scarti.solePosizioniProtette,1)
  assert.equal(blocked.campioniProtetti,2)
  const u=fixture(t,[],openingFens)
  const gameList=[]
  for(let i=0;i<200;++i) {
    const b=new Chess(), list=[]
    let state=i+7
    for(let ply=0;ply<16;++ply) {
      const legal=b.moves()
      state=(Math.imul(state,1664525)+1013904223)>>>0
      const token=legal[state%legal.length]
      list.push(token)
      b.move(token)
    }
    gameList.push(list.join(' '))
  }
  const human=u.run(gameList.map(moves=>game(moves,'1/2-1/2')).join(''))
  assert.equal(human.partiteUsate,gameList.length)
  assert(human.campioniAltraPartizione>0)
  const lookup=new Map(), fenByKey=new Map()
  for(const moves of gameList) for(const fen of positions(moves)) {
    lookup.set(String(vector(fen)),keys(fen).orbit)
    fenByKey.set(keys(fen).orbit,fen)
  }
  const owners=new Map()
  for(const k of sets) {
    const rows=u.rows(k)
    assert(rows.length>0)
    let weight=0
    for(const row of rows) {
      weight+=1/row.n
      assert.equal(row.y,1)
      const key=lookup.get(String(row.x))
      assert(key)
      if(k!=='train') assert(!openingFens.some(f=>keys(f).orbit===key))
      if(owners.has(key)) assert.equal(owners.get(key),k)
      owners.set(key,k)
    }
    assert.equal(weight,human[k].partite)
  }
  assert.equal(owners.size,human.orbite)
  const entries=sets.map(k=>fenByKey.get(lookup.get(String(u.rows(k)[0].x))))
  const self=u.run(entries.map(fen=>'1\t1/2-1/2\tgioco\t'+fen+'\n').join(''),'self')
  assert.equal(self.esclusiPerValidazione,1)
  assert.equal(self.esclusiPerTest,1)
  assert.equal(self.self.righe,1)
  assert.deepEqual(u.rows('self')[0].x,vector(entries[0]))
})

test('esperienza separata dalle posizioni di prova, EP legale e indipendenza dai contatori',t=>{
  const root='4k3/8/8/8/8/8/8/4K2R w - - 0 1'
  const ep='4k3/8/8/2pP4/8/8/8/4K3 w - c6 0 4'
  const pinned='3rk3/8/8/2pP4/8/8/8/3K4 w - c6 0 4'
  const a=fixture(t,[root])
  a.run(game())
  const row=(role,fen)=>'1\t0-1\t'+role+'\t'+fen+'\n'
  const self=a.run(row('libro',start)+row('gioco',ep)+row('gioco',pinned)+row('gioco',root)+
    row('gioco',root.replace('4k3','3k4').replace('4K2R','R2K4'))+row('fine',ep),'self')
  assert.equal(self.self.righe,2)
  assert.equal(self.esclusiPerProtezione,2)
  assert.deepEqual(a.rows('self'),[{x:vector(ep),y:2,n:2},{x:vector(pinned.replace('c6','-')),y:2,n:2}])
  const final=a.run(row('libro',start)+row('gioco',root)+row('gioco',ep.replace('0 4','0 8')),'finale')
  assert.equal(final.radice.self,0)
  assert.equal(final.seguito.self,1)
  a.run(row('gioco',root),'self',1)
})

test('pausa al confine del frammento, ricalcolo identico, rifiuto di registro alterato',async t=>{
  const a=fixture(t), b=fixture(t)
  const pgn=game().repeat(8192)+game(notes)+' '.repeat(1100000)
  const proc=spawn(exe,a.args('umano'),{windowsHide:true})
  const closing=once(proc,'close')
  proc.stdin.write(pgn)
  for(let k=0;k<200 && !existsSync(a.path('avanzamento.json'));++k) await wait(50)
  writeFileSync(a.path('ARRESTA'),'')
  proc.stdin.end()
  assert.equal((await closing)[0],75)
  const progress=JSON.parse(readFileSync(a.path('avanzamento.json')))
  assert.equal(progress.partite,8192)
  unlinkSync(a.path('ARRESTA'))
  const continuous=b.run(pgn), resumed=a.run(pgn)
  assert.deepEqual(resumed,continuous)
  assert.deepEqual(resumed,a.run(pgn))
  assert.equal(resumed.bytePGN,Buffer.byteLength(pgn))
  assert.equal(resumed.scarti.lineaDuplicata,8192)
  for(const k of sets) assert.deepEqual(a.rows(k),b.rows(k))
  writeFileSync(a.path('frammento-0.dat'),'danneggiato')
  a.run(pgn,'umano',1)
})
