import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import test from 'node:test'
import { open } from '../banco/sessione.mjs'
import { parse } from '../banco/risposta.mjs'
import { BASE, features, score } from '../pilota/training.mjs'
import { batch, C, modello, opzioni, peso, predittore, rete, rng, root, sha } from '../auto01/comune.mjs'
import { leggiModello, predici, scegli } from '../auto03/modello.mjs'

const exe=join(root,'build/wdl.exe')
const start='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const castle='r3k2r/8/8/8/8/8/8/R3K2R w Kq - 0 1'
const ep='4k3/8/8/2pP4/8/8/8/4K3 w - c6 0 4'
const pinned='3rk3/8/8/2pP4/8/8/8/3K4 w - c6 0 4'
const opposite=fen=>{
  const [board,turn,castling,target,hm,n]=fen.split(' ')
  const swap=s=>s.replace(/[a-z]/gi,c=>String.fromCharCode(c.charCodeAt(0)^32))
  const rights=[...'KQkq'].filter(k=>swap(castling).includes(k)).join('') || '-'
  const ep=target==='-'?'-':target[0]+(9-Number(target[1]))
  return [swap(board.split('/').reverse().join('/')),turn==='w'?'b':'w',rights,ep,hm,n].join(' ')
}

function finish(b) {
  let h=14695981039346656037n
  for(const x of b.subarray(0,-8)) h=BigInt.asUintN(64,(h^BigInt(x))*1099511628211n)
  b.writeBigUInt64LE(h,b.length-8)
  return b
}
function encode(logits) {
  const b=Buffer.alloc(28+4*(783*32+33*3))
  b.write('ANDWDL01')
  for(const [j,n] of [782,32,3].entries()) b.writeUInt32LE(n,8+j*4)
  // Numeri diadici per isolare gli errori degli indici dagli arrotondamenti.
  const next=rng(23031)
  if(logits) logits.forEach((v,j)=>b.writeFloatLE(v,b.length-20+4*j))
  else for(let j=20;j<b.length-8;j+=4) b.writeFloatLE((next(61)-30)/128,j)
  return finish(b)
}
function sample(t,b=encode()) {
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto13-wdl-'))
  t.after(()=>tmp.remove())
  const path=join(tmp.path,'modello sintetico.wdl')
  writeFileSync(path,b)
  return path
}
function predict(path,positions) {
  const input=positions.join('\n')+'\n'
  const s=execFileSync(exe,['--wdl',path,'--predict'],{input,encoding:'utf8',windowsHide:true})
  const rows=s.trimEnd().split(/\r?\n/).map(x=>x.split(' ').map(Number))
  assert.equal(rows.length,positions.length)
  return rows
}

// Riscontro in JS. Sono sufficienti qui le FEN con il campo EP legale.
function independent(b,fen) {
  const [placement,,castle,target]=fen.split(' ')
  const indices=[768]
  const board=placement.replaceAll('/','').replace(/\d/g,x=>'.'.repeat(+x))
  for(const [k,p] of [...board].entries()) if(p!=='.')
    indices.push(64*'PNBRQKpnbrqk'.indexOf(p)+(k^56))
  if(castle!=='-') for(const c of castle) indices.push(770+'KQkq'.indexOf(c))
  if(target!=='-') indices.push(774+'abcdefgh'.indexOf(target[0]))
  const w=i=>b.readFloatLE(20+4*i)
  const z=[0,1,2].map(j=>w(783*32+96+j))
  for(let i=0;i<32;i++) {
    const x=indices.reduce((s,k)=>s+w(k*32+i),w(782*32+i))
    for(let j=0;j<3;j++) z[j]+=Math.max(0,x)*w(783*32+3*i+j)
  }
  const p=z.map(x=>Math.exp(x)/z.reduce((s,q)=>s+Math.exp(q),0))
  return [...p,Math.round((p[0]-p[2])*1000)]
}

test('ANDWDL01, parità con il lettore JS, inversione, arrocco e solo en passant legale',t=>{
  const b=encode(), path=sample(t,b)
  const fens=[start,castle,castle.replace('Kq','-'),ep,ep.replace('c6','-'),
    pinned.replace('c6','-'),'1Q6/8/2R1P3/8/7k/8/2BN4/7K w - - 22 42']
  const rows=predict(path,fens)
  for(const [i,fen] of fens.entries()) {
    const expected=independent(b,fen)
    assert.equal(rows[i].length,4)
    for(const [k,v] of expected.entries()) assert(Math.abs(rows[i][k]-v)<1e-12)
  }
  assert.notDeepEqual(rows[1],rows[2])
  assert.notDeepEqual(rows[3],rows[4])
  assert.deepEqual(predict(path,[pinned,opposite(pinned)]),[rows[5],rows[5]])
  assert.deepEqual(rows,predict(relative(process.cwd(),path),fens.map(opposite)))
  assert.deepEqual(rows[0],predict(path,[start.replace('0 1','51 72')])[0])
})

test('nessun ripiego su dati corrotti, formato diverso o modalità incompatibili',t=>{
  const path=sample(t), b=readFileSync(path)
  function rejects(args) {
    const run=spawnSync(exe,args,{input:'uci\nquit\n',encoding:'utf8',windowsHide:true})
    assert.equal(run.status,2)
    assert.equal(run.stdout,'')
    assert.match(run.stderr,/^Errore /)
  }
  for(const args of [[],['--weights',peso],['--net',rete('G1')],['--features'],['--allocate',path]])
    rejects(['--wdl',...(args.length?[path,...args]:[])])
  rejects(['--wdl',path+'-manca'])
  rejects(['--weights',peso,'--wdl',path])
  const corrupt=Buffer.from(b)
  corrupt[432]^=4
  const wrong=Buffer.from(b), nan=Buffer.from(b), badMagic=Buffer.from(b)
  wrong.writeUInt32LE(781,8)
  nan.writeFloatLE(NaN,100)
  badMagic[7]^=1
  for(const bad of [b.subarray(0,-1),Buffer.concat([b,Buffer.alloc(1)]),corrupt,
    finish(wrong),finish(nan),finish(badMagic)]) {
    writeFileSync(path,bad)
    rejects(['--wdl',path])
  }
})

async function uci(args,fn,engine=exe) {
  const s=await open(engine,{args})
  try {
    assert.equal(sha(s.greeting.join('\n')),'4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00')
    return await fn(async(position,go='go depth 1')=>{
      const r=await s.search({position,go,options:opzioni})
      const p=parse(r,'PVS')
      assert.equal(p.ttbytes,120*1024*1024)
      return {...p,lines:r.lines}
    })
  } finally {await s.close()}
}

test('UCI PVS, valore esclusivamente WDL, segno negamax e indipendenza dai pesi di C',async t=>{
  for(const [logits,value] of [[[16,0,0],1000],[[0,0,16],-1000],[[0,16,0],0]]) {
    const path=sample(t,encode(logits))
    const predictions=predict(path,[start,ep,castle,opposite(ep)])
    assert(predictions.every(x=>x[3]===value))
    await uci(['--wdl',path],async search=>{
      const d=(await search('position startpos','go depth 2')).levels
      assert.deepEqual(d.map(x=>x.lower),[value===0?0:-value,value])
    })
  }
})

test('PVS conserva matto, stallo e patte automatiche anche con probabilità estreme',async t=>{
  const path=sample(t,encode([0,0,18]))
  await uci(['--wdl',path],async search=>{
    for(const [fen,reason] of [
      ['fen 7k/6Q1/6K1/8/8/8/8/8 b - - 150 82','checkmate'],
      ['fen 7k/5Q2/6K1/8/8/8/8/8 b - - 0 1','stalemate'],
      ['fen 7k/8/8/8/8/8/8/K7 b - - 0 1','dead position'],
      ['fen 7k/8/8/8/8/8/8/KR6 b - - 150 105','75 moves'],
      ['startpos moves'+' g1f3 g8f6 f3g1 f6g8'.repeat(4),'fivefold repetition']]) {
      const r=await search('position '+fen)
      assert(r.lines.includes('info string terminal '+reason))
      assert.equal(r.move==='0000',reason==='checkmate'||reason==='stalemate')
      assert.equal(r.levels.length,0)
      assert.equal(r.nodes,1)
      assert.equal(r.evaluations,0)
    }
    const mate=await search('position fen 7k/5Q2/6K1/8/8/8/8/8 w - - 0 1')
    assert.equal(mate.levels[0].lower,29999)
    for(const [fen,move] of [[castle,'e1g1'],[ep,'d5c6'],['7k/P7/8/8/8/8/8/7K w - - 0 1','a7a8r']]) {
      const p=await search('position fen '+fen+' moves '+move)
      assert.notEqual(p.move,'0000')
    }
  })
})

test('senza --wdl, percorsi classico, C, residuo AUTO-01 e allocatore AUTO-03 invariati',async()=>{
  const fens=[start,castle,ep,opposite(ep),'rnbqkbnr/1ppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1']
  assert.deepEqual(batch({exe,args:[]},fens),fens.map(f=>score(features(f),BASE)))
  assert.deepEqual(batch({exe,args:['--weights',peso]},fens),fens.map(C))
  const correct=predittore(readFileSync(rete('G1')))
  assert.deepEqual(batch({exe,args:['--weights',peso,'--net',rete('G1')]},fens),fens.map(f=>C(f)+correct(f)))
  const model=join(root,'runs/AUTO-03/modello.txt'), net=leggiModello(model)
  const trials=[-127,0,23,127].map((k,i)=>({x:Array(20).fill(k),balance:i*262144}))
  const input=trials.map(({x,balance})=>[balance,...x].join(' ')+'\n').join('')
  const got=execFileSync(exe,['--forecast',model],{input,encoding:'utf8',windowsHide:true})
  const expected=trials.map(({x,balance})=>[...predici(net,x),scegli(net,x,balance)].join(' ')+'\n').join('')
  assert.equal(got.replaceAll('\r\n','\n'),expected)
  const run=async engine=>uci(['--weights',peso],async search=>{
    const result=await search('position startpos moves d2d4 d7d5','go nodes 8192')
    return result.lines.map(s=>s.replace(/ (time|peakbytes) \d+/g,''))
  },engine)
  assert.deepEqual(await run(exe),await run(modello('C').exe))
})
