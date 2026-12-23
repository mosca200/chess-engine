// Dominio chiuso: re bianco e donna (Q) o torre (R) contro re nero.
// Nessuna rete. Coordinate a1=0 .. h8=63. ID = turno | Rb | pezzo | Rn.
import assert from 'node:assert/strict';

const TURN = 1 << 18;
const DRAW = TURN * 2;
const steps = [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[-1,-1],[1,-1]];
const x = s => s & 7, y = s => s >> 3;
const dist = (a,b) => Math.max(Math.abs(x(a)-x(b)), Math.abs(y(a)-y(b)));
const board = Array.from({length:64}, (_,i) => i);
const adj = board.map(a => board.filter(b => dist(a,b) === 1));
const rays = board.map(a => steps.map(([dx,dy]) => {
  const r = [];
  for (let i=x(a)+dx,j=y(a)+dy; i>=0&&i<8&&j>=0&&j<8; i+=dx,j+=dy) r.push(i+8*j);
  return r;
}));
const sym = Array.from({length:8},(_,k)=>board.map(s=>{
  const [a,b] = (k&1) ? [y(s),x(s)] : [x(s),y(s)];
  return ((k&2)?7-a:a)+8*((k&4)?7-b:b);
}));
const code = (w,p,b,t) => (w<<12)|(p<<6)|b|(t?TURN:0);
const unpack = n => [(n>>12)&63,(n>>6)&63,n&63,!!(n&TURN)];
export {x,y,dist,adj,TURN,DRAW,code,unpack,check};
function canonical(n) {
  const [w,p,b,t]=unpack(n);
  return Math.min(...sym.map(s=>code(s[w],s[p],s[b],t)));
}
function check(w,p,b,q) {
  const dx=x(b)-x(p), dy=y(b)-y(p);
  if (dx && dy && !(q && Math.abs(dx)===Math.abs(dy))) return false;
  const step=Math.sign(dx)+8*Math.sign(dy);
  for (let a=p+step; a!==b; a+=step) if (a===w) return false;
  return true;
}
function legal(w,p,b,t,q) {
  return w!==p && b!==p && dist(w,b)>1 && (t || !check(w,p,b,q));
}
// Se dopo la promozione non c'è stallo né cattura immediata, la partita è vinta.
export function safe(w,p,b,q) {
  if(dist(b,p)===1 && dist(w,p)>1) return false;
  return check(w,p,b,q) || adj[b].some(a=>dist(w,a)>1 && a!==p && !check(w,p,a,q));
}

function build(kind) {
  assert(['R','Q'].includes(kind));
  const q = kind==='Q';
  const start = new Uint32Array(DRAW+2);
  const links = new Uint32Array(8_000_000);
  const d = new Int8Array(DRAW+1).fill(-2); // -2 illegale, -1 patta, 0+ plies al matto
  const queue = new Uint32Array(DRAW);
  let e=0, head=0, tail=0;
  for (let n=0; n<DRAW; n++) {
    start[n]=e;
    const [w,p,b,t]=unpack(n);
    if (!legal(w,p,b,t,q)) continue;
    d[n]=-1;
    if (t) {
      for (const z of adj[b]) {
        if (dist(w,z)<=1) continue;
        if (z===p) links[e++]=DRAW;
        else if (!check(w,p,z,q)) links[e++]=code(w,p,z,false);
      }
      if (e===start[n] && check(w,p,b,q)) { d[n]=0; queue[tail++]=n; }
    } else {
      for (const z of adj[w]) if (z!==p && dist(z,b)>1) links[e++]=code(z,p,b,true);
      for (let i=0; i<(q?8:4); i++) {
        for (const z of rays[p][i]) {
          if (z===w || z===b) break;
          links[e++]=code(w,z,b,true);
        }
      }
    }
  }
  assert(e<=links.length);
  d[DRAW]=-1;
  start[DRAW]=start[DRAW+1]=e;
  // Analisi retrograda: un solo figlio vinto basta al Bianco, al Nero servono tutti.
  const reverse = new Uint32Array(DRAW+2);
  const remaining = new Uint8Array(DRAW);
  for(let i=0;i<e;i++) reverse[links[i]+1]++;
  for(let i=1;i<reverse.length;i++) reverse[i]+=reverse[i-1];
  const cursor=reverse.slice(), pred=new Uint32Array(e);
  for(let n=0;n<DRAW;n++){
    remaining[n]=start[n+1]-start[n];
    for(let i=start[n];i<start[n+1];i++) pred[cursor[links[i]]++]=n;
  }
  while(head<tail){
    const c=queue[head++];
    for(let i=reverse[c];i<reverse[c+1];i++){
      const n=pred[i];
      if(d[n]===-1 && (!(n&TURN)||--remaining[n]===0)){
        d[n]=d[c]+1;
        queue[tail++]=n;
      }
    }
  }
  return {d,links,start,e};
}

export function endings(kind) {
  const {d,links,start,e} = build(kind);
  const q=kind==='Q', pool=[], stats={material:kind,edges:e,legal:0,draws:0,blackClasses:0,maxWhite:0,maxBlack:0};
  // Verifica l'equazione minimax locale per ogni stato e la chiusura del grafo.
  for(let n=0;n<DRAW;n++) {
    if(d[n]===-2) continue;
    stats.legal++;
    const t=!!(n&TURN);
    if(d[n]<0) stats.draws++;
    if(t) stats.maxBlack=Math.max(stats.maxBlack,d[n]);
    else stats.maxWhite=Math.max(stats.maxWhite,d[n]);
    if(n===canonical(n)){
      if(t) stats.blackClasses++;
      else if(d[n]>=5) pool.push(n);
    }
    if(t) {
      const [w,p,b]=unpack(n);
      if(y(p)===7) assert.equal(safe(w,p,b,q),d[n]>=0);
    }
    let best=t?-1:Infinity;
    for(let i=start[n];i<start[n+1];i++) {
      const c=links[i];
      assert(d[c]!==-2 && (c===DRAW || ((c^n)&TURN)!==0));
      const v=d[c]===-1?Infinity:d[c]+1;
      best=t?Math.max(best,v):Math.min(best,v);
    }
    if(start[n]!==start[n+1]) assert.equal(d[n],Number.isFinite(best)?best:-1);
    else assert.equal(d[n],check(...unpack(n).slice(0,3),q)?0:-1);
  }
  if(!q) assert.equal(stats.blackClasses,28056);
  assert.equal(stats.maxWhite,q?19:31);
  assert.equal(stats.maxBlack,q?20:32);

  // L'interfaccia passata alla ricerca non espone le distanze né gli esiti non terminali.
  // Punteggio di laboratorio: 1 - 0.01 * semimosse per vittoria, 0.5 per patta.
  function evaluate(n,depth,ancestor) {
    if(n===DRAW) return [0.5,0,true];
    const [w,p,b,t]=unpack(n);
    const attacked=check(w,p,b,q);
    if(start[n]===start[n+1]) return [attacked?Math.max(0.51,1-0.01*depth):0.5,0,true];
    if(depth>=100) return [0.5,0,true];
    let reps=1;
    for(let a=ancestor;a;a=a.parent) if(a.id===n && ++reps===3) return [0.5,0,true];
    const edge=Math.min(x(b),7-x(b),y(b),7-y(b));
    const danger=t && dist(b,p)===1 && dist(w,p)>1;
    // Euristica deliberatamente semplice: confinamento, avvicinamento del re e pezzo appeso.
    const v=0.62+0.038*(3-edge)+0.014*(7-dist(w,b))+0.006*attacked
            +0.003*(7-dist(p,b)) - (danger?0.21:0);
    return [v,0.055+0.032*attacked+0.075*danger+0.008*(3-edge),false];
  }
  const game={kids:n=>links.subarray(start[n],start[n+1]), evaluate};
  function fen(n) {
    const [w,p,b,t]=unpack(n);
    const rows=[];
    for(let rank=7;rank>=0;rank--) {
      let row='';
      for(let f=0;f<8;f++){
        const s=8*rank+f;
        row+=s===w?'K':s===p?kind:s===b?'k':'_';
      }
      rows.push(row.replace(/_+/g,a=>String(a.length)));
    }
    return rows.join('/')+(t?' b':' w')+' - - 0 1';
  }
  function uci(n,c) {
    const [w,p,b,t]=unpack(n), [W,P,B]=unpack(c);
    const square=a=>'abcdefgh'[x(a)]+(1+y(a));
    if(t) return square(b)+square(c===DRAW?p:B);
    return w===W?square(p)+square(P):square(w)+square(W);
  }
  function judge(root,move) {
    assert(game.kids(root).includes(move));
    const delay=d[move]<0?null:1+d[move]-d[root];
    assert(delay===null || (delay>=0 && delay%2===0));
    return {optimal:delay===0,draw:delay===null,delay,loss:delay===null?0.5-0.01*d[root]:0.01*delay};
  }
  return {stats,game,pool,judge,fen,uci,mate:n=>d[n]};
}
