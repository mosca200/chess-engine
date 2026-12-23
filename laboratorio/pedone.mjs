// Re e pedone bianco contro re. Si termina alla promozione.
// La ricerca usa solo regole di scacchi e un'euristica geometrica.
import assert from 'node:assert/strict';
import {x,y,dist,adj,TURN,DRAW,code,unpack,safe} from './finali.mjs';

const Qwin=DRAW+1, Qdraw=DRAW+2, Rwin=DRAW+3, Rdraw=DRAW+4,
      Bdraw=DRAW+5, Ndraw=DRAW+6;
const success=n=>n===Qwin || n===Rwin;
const attacks=(p,b)=> y(b)===y(p)+1 && Math.abs(x(b)-x(p))===1;

function moves(n) {
  const [w,p,b,t]=unpack(n), out=[];
  if(t) {
    for(const z of adj[b]) if(dist(z,w)>1 && !attacks(p,z))
      out.push(z===p ? DRAW : code(w,p,z,false));
  } else {
    for(const z of adj[w]) if(z!==p && dist(z,b)>1) out.push(code(z,p,b,true));
    const a=p+8;
    if(w!==a && b!==a) {
      if(y(a)===7) out.push(safe(w,a,b,true)?Qwin:Qdraw,safe(w,a,b,false)?Rwin:Rdraw,Bdraw,Ndraw);
      else {
        out.push(code(w,a,b,true));
        if(y(p)===1 && p+16!==w && p+16!==b) out.push(code(w,p+16,b,true));
      }
    }
  }
  return out;
}

export function pawns() {
  const data=new Uint32Array(3_500_000), index=new Uint32Array(DRAW+8);
  const win=new Int8Array(DRAW+7).fill(-1), pool=[];
  const stats={material:'P',legal:0,won:0,critical:0,passes:0};
  let used=0;
  for(let n=0;n<DRAW;n++){
    index[n]=used;
    const [w,p,b,t]=unpack(n);
    if(y(p)<1 || y(p)>6 || w===p || b===p || dist(w,b)<=1 || (!t && attacks(p,b))) continue;
    const kids=moves(n);
    for(const c of kids)data[used++]=c;
    win[n]=+(t && kids.length===0 && attacks(p,b));
    stats.legal++;
  }
  assert(used<=data.length);
  for(let i=DRAW;i<index.length;i++) index[i]=used;
  for(let i=DRAW;i<win.length;i++) win[i]=+success(i);
  // Attrattore di vittoria al minimo punto fisso. I cicli residui sono patte.
  let changed;
  do {
    changed=false; stats.passes++;
    for(let n=0;n<DRAW;n++) if(win[n]===0 && index[n+1]!==index[n]){
      const black=!!(n&TURN);
      let result=black;
      for(let j=index[n];j<index[n+1];j++) {
        if(!!win[data[j]]!==black){result=!black;break;}
      }
      if(result){ win[n]=1;changed=true; }
    }
  } while(changed);
  const kids=n=>data.subarray(index[n],index[n+1]);
  for(let n=0;n<DRAW;n++) if(win[n]!==-1) {
    const k=kids(n);
    if(win[n]) stats.won++;
    if(k.length) {
      assert(!k.some(c=>win[c]===-1));
      assert.equal(win[n],+(n&TURN?k.every(c=>win[c]):k.some(c=>win[c])));
    }
    // Solo posizioni vinte con almeno una patta, senza doppioni speculari.
    if(!(n&TURN) && win[n] && x(n>>6)<4 && k.some(c=>win[c]===0)) pool.push(n);
  }
  stats.critical=pool.length;
  assert.equal(stats.legal,331352);
  assert.equal(stats.won,222564);

  function evaluate(n,depth,ancestor) {
    if(n>=DRAW) return [success(n)?1:0.5,0,true];
    const [w,p,b,t]=unpack(n);
    if(index[n]===index[n+1]) return [attacks(p,b)?1:0.5,0,true];
    // Dopo 100 semimosse consecutive senza spinta di pedone: patta assunta.
    let reps=1, quiet=0;
    for(let a=ancestor;a && ((a.id>>6)&63)===p;a=a.parent){
      if(a.id===n && ++reps===3) return [0.5,0,true];
      if(++quiet===100) return [0.5,0,true];
    }
    const finish=56+x(p);
    const danger=t && dist(b,p)===1 && dist(w,p)>1;
    const v=0.56+0.03*y(p)+0.019*(dist(b,p)-dist(w,p))+
        0.012*(dist(b,finish)-dist(w,finish))-(danger?0.12:0);
    return [Math.max(0.505,Math.min(0.98,v)),0.08+0.04*(dist(w,b)<=3)+0.06*danger,false];
  }
  function judge(root,move) {
    assert(kids(root).includes(move));
    return {optimal:!!win[move],draw:!win[move],delay:null,loss:win[move]?0:0.5};
  }
  function fen(n){
    const [w,p,b,t]=unpack(n), rows=[];
    for(let j=7;j>=0;j--){
      let row='';
      for(let i=j*8;i<j*8+8;i++) row+=i===w?'K':i===b?'k':i===p?'P':'_';
      rows.push(row.replace(/_+/g,a=>String(a.length)));
    }
    return rows.join('/')+(t?' b':' w')+' - - 0 1';
  }
  function uci(n,c){
    const [w,p,b,t]=unpack(n);
    const sq=a=>'abcdefgh'[x(a)]+(1+y(a));
    if(t) return sq(b)+sq(c===DRAW?p:c&63);
    if(c>DRAW) return sq(p)+sq(p+8)+'qqrrbn'[c-Qwin];
    const [W,P]=unpack(c);
    return w===W?sq(p)+sq(P):sq(w)+sq(W);
  }
  return {stats,game:{evaluate,kids},judge,pool,fen,uci};
}
