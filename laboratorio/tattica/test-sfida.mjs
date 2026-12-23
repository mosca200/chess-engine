// Un minimax senza tagli né memoria verifica ogni confronto di soglia,
// incluse le parità e le evasioni dallo scacco alla frontiera.
import assert from 'node:assert/strict';
import {random} from '../alberi.mjs';
import {decide,methods,score} from './sfida.mjs';

const counts={trees:0,depths:0,probes:0,stops:0};
function tree(seed){
  const rng=random(seed);
  function node(d) {
    const n={check:rng()<0.17,move:{captured:rng()<0.29,promotion:rng()<0.04},
      v:Math.floor(6*rng())/5,children:[]};
    if(d===0 || (d<5 && rng()<0.08))return n;
    for(let i=1+Math.floor(4*rng());i>0;i--)n.children.push(node(d-1));
    return n;
  }
  return node(5);
}
const game={evaluate:n=>[n.v,0,!n.children.length],kids:n=>n.children};
function exact(n,ply,left){
  if(!n.children.length)return score(n.v);
  const allow=!left&&!n.check,values=allow?[score(n.v)]:[];
  for(const c of n.children)if(!allow||c.move.captured||c.move.promotion)
    values.push(exact(c,ply+1,Math.max(left-1,0)));
  return (ply%2?Math.min:Math.max)(...values);
}
function examine(root) {
  counts.trees++;
  let pv=null;
  const answers=[];
  for(let h=1;h<=5;h++){
    const a=new Map(root.children.map(c=>[c,exact(c,1,h-1)]));
    const v=Math.max(...a.values());
    if(!pv||a.get(pv)!==v)pv=root.children.find(c=>a.get(c)===v);
    answers.push({a,pv,v});
  }
  for(const method of methods){
    const result=decide(game,root,method,{depth:5,force:true,trace:true,onProbe({h,n,lo,hi,beta,v}){
      const truth=answers[h-1].a.get(n);
      assert(lo<=truth && truth<=hi);
      assert.equal(v>=beta,truth>=beta);
      counts.probes++;
    }});
    assert.equal(result.timeline.length,5);
    for(const [i,t] of result.timeline.entries()){
      const a=answers[i], [lo,hi]=t.interval;
      assert(lo<=a.v && a.v<=hi);
      assert.equal(t.move,a.pv);
      counts.depths++;
    }
    const last=result.timeline.at(-1),prev=result.timeline.at(-2);
    const partial=decide(game,root,method,{cap:last.used-1,depth:5,force:true});
    assert.equal(partial.used,last.used-1);
    assert.equal(partial.depth,4);
    assert.equal(partial.move,prev.move);
    assert.deepEqual(partial.interval,prev.interval);
    counts.stops++;
  }
}
for(let s=1;s<=1000;s++)examine(tree(s));
const root=tree(11111);
for(const kind of methods){
  for(const opt of [{cap:0},{ms:0}]){
    const z=decide(game,root,kind,opt);
    assert.equal(z.used,0);assert(z.fallback);assert(root.children.includes(z.move));
  }
}
console.log('Minimax diretto, limiti, parità e interruzioni verificati',counts);
