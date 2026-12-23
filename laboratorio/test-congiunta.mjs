import assert from 'node:assert/strict';
import {synthetic} from './alberi.mjs';
import {Search} from './ricerche.mjs';
import {Joint} from './congiunta.mjs';

function small(values) {
  const ids=values.map((_,i)=>i+1);
  return {
    kids:id=>id===0?ids:[id+10],
    evaluate:id=>id===0?[0.5,0.1,false]:id>10?[0.5,0,true]:values[id-1]
  };
}
function next(values,combined=true) {
  const tree=new Joint(small(values),0,combined);
  tree.expand(tree.root);
  return tree.select('costo')?.id;
}

// Unilaterale 17 sulla favorita. Il punto medio con la terza mossa
// costa circa 13,6 e richiede di verificare prima la rivale.
const three=[[0.75,0.125,false],[0.25,0.05,false],[0.1875,0.11,false]];
assert.equal(next(three,false),1);
assert.equal(next(three),3);
assert.equal(next([[0.75,0.11,false],[0.25,0.125,false]]),1);
assert.equal(next([[0.5,0.1,false]]),1);
assert.equal(next([[1,0,true],[0.2,0.1,false]]),2);
assert.equal(next([[1,0,true],[0,0,true]]),undefined);
assert.equal(next([[0.5,0.1,false],[0.5,0.1,false]]),1);

for(const family of ['regolare','tattico','distorto']) for(let seed=1;seed<=5;seed++) {
  const {game,size,exact}=synthetic(seed,family,3,4);
  const control=new Search(game,0),single=new Joint(game,0,false);
  const joint=new Joint(game,0);
  while(!control.root.done) {
    const a=control.select('costo'),b=single.select('costo');
    assert.equal(a.id,b.id);
    control.expand(a);single.expand(b);
  }
  joint.run('costo',31);
  assert.equal(joint.iter,10);
  assert.equal(joint.select('costo'),joint.oldest());
  const clone=joint.fork();
  assert(clone instanceof Joint);
  while(!joint.root.done) {
    const a=joint.select('costo'),b=clone.select('costo');
    assert.equal(a.id,b.id);
    assert.notEqual(a,b);
    joint.expand(a);clone.expand(b);
  }
  for(const s of [control,single,joint,clone]) {
    assert.equal(s.used,size);
    assert.equal(s.root.v,exact);
    assert.equal(s.select('costo'),null);
  }
}
console.log('OK: punto medio, rami vivi, controllo unilaterale e 15 alberi sintetici.');
