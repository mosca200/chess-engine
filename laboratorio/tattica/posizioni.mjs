// Utilità comuni alle prove tattiche a budget di visite e di tempo.
import {Chess} from 'chess.js';
import {readFileSync} from 'node:fs';
import {createZstdDecompress} from 'node:zlib';
import assert from 'node:assert/strict';
const bytes=readFileSync(new URL('../lichess-inizio.zst',import.meta.url));
assert.equal(bytes.readUInt32LE(0),0x184d2a50);
const stream=createZstdDecompress(),parts=[];
for(let i=8+bytes.readUInt32LE(4);i<bytes.length;i+=65536)stream.write(bytes.subarray(i,i+65536));
stream.end();
for await(const chunk of stream)parts.push(chunk);
export const lines=Buffer.concat(parts).toString().split('\n').slice(1,-1);

export function push(b,u) {
  return b.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
}

const square=n=>'abcdefgh'[n&7]+String(8-(n>>4));
export const uci=m=>square(m.from)+square(m.to)+(m.promotion||'');
const piece={p:1,n:3.2,b:3.3,r:5,q:9,k:0};
const order=m=>(m.promotion?piece[m.promotion]:0)+(m.captured?piece[m.captured]-piece[m.piece]*0.04:0);
export function boardGame(fen) {
  const b=new Chess(fen), color=b.turn();
  const root={parent:null,move:null};
  // API interna vincolata a chess.js 1.4.0, solo per risparmiare conversioni SAN.
  function setup(n){
    if(n===root)return;
    setup(n.parent);b._makeMove(n.move);
  }
  function load(n){
    if(n.ev)return;
    setup(n);
    const check=b.isCheck(),legal=b._moves(),us=b.turn()===color;
    let score=0,terminal=false;
    n.hash=b.hash();n.check=check;
    if(legal.length===0) {
      terminal=true;score=check?(us?0:1):0.5;
    } else {
      let repeats=1;
      for(let p=n.parent;p;p=p.parent)if(p.hash===n.hash)repeats++;
      if(b._halfMoves>=100 || repeats>=3 || b.isInsufficientMaterial()){
        terminal=true;score=0.5;
      } else {
        let v=0;
        for(let i=0;i<120;i++){
          if(i&8){i+=7;continue;}
          const a=b._board[i];
          if(!a)continue;
          const center=7-Math.abs((i&7)-3.5)-Math.abs((i>>4)-3.5);
          const bonus=a.type==='n'||a.type==='b'?0.04*center:0;
          v+=(a.color===color?1:-1)*(piece[a.type]+bonus);
        }
        v+=(us?-1:1)*(check?0.65:0);
        score=0.5+0.48*Math.tanh(v/6);
      }
    }
    n.ev=[score,terminal?0:0.065+0.12*check+0.045*!!n.move?.captured,terminal];
    n.legal=legal;
    for(let p=n;p!==root;p=p.parent)b._undoMove();
  }
  function kids(n) {
    load(n);
    if(!n.children) n.children=n.legal.sort((a,b)=>order(b)-order(a)).map(move=>({parent:n,move}));
    return n.children;
  }
  return {root,game:{evaluate(n){load(n);return n.ev;},kids},verify(){assert.equal(b.fen(),fen);}};
}
