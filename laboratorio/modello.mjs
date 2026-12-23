// Decisione tra due continuazioni dallo stesso albero. Nessun input dall'oracolo
// durante l'inferenza. I pesi si ottengono solo da esempi di apprendimento.
import {Search} from './ricerche.mjs';

export const names=['mosse','valore','margine','ampiezza','rischio','rivale','vicine',
  'indagate','quotaPrima','quotaMassima','profondita','espansioni','incertezzaMedia'];
export function features(s) {
  const arr=[...s.root.kids].sort((a,b)=>b.v-a.v), a=arr[0];
  const rest=arr.slice(1);
  return [arr.length,a.v,a.v-arr[1].v,a.u-a.l,a.v-a.l,
    Math.max(...rest.map(c=>c.u))-a.v,arr.filter(c=>c.v>=a.v-0.03).length/arr.length,
    arr.filter(c=>!!c.kids).length/arr.length,a.size/s.used,
    Math.max(...arr.map(c=>c.size))/s.used,Math.max(...s.order.map(c=>c.depth)),
    s.iter,arr.reduce((v,c)=>v+c.u-c.l,0)/arr.length];
}

export function paired(t,id,model=null) {
  const prefix=new Search(t.game,id).run('duello',128), x=features(prefix);
  const choice=model?predict(model,x)>0:null;
  // Le copie non condividono né nodi né lo stato della ricerca.
  const a=prefix.fork().run('duello',512), b=prefix.fork().run('costo',512);
  const ra=+t.judge(id,a.move).optimal, rb=+t.judge(id,b.move).optimal;
  return {x,y:rb-ra,a:ra,b:rb,choice,picked:choice?rb:ra,upper:Math.max(ra,rb),
    moves:[t.uci(id,a.move),t.uci(id,b.move)]};
}
export function ridge(rows,lambda=0.1) {
  const n=rows.length,p=names.length;
  const mean=f=>rows.reduce((s,r)=>s+f(r),0)/n;
  const offset=mean(r=>r.y);
  const mu=names.map((_,j)=>mean(r=>r.x[j]));
  const sd=names.map((_,j)=>Math.sqrt(mean(r=>(r.x[j]-mu[j])**2))||1);
  const a=Array.from({length:p},()=>new Float64Array(p+1));
  for (const {x,y} of rows) {
    const z=x.map((v,j)=>(v-mu[j])/sd[j]);
    for(let i=0;i<p;i++){
      for(let j=0;j<p;j++) a[i][j]+=z[i]*z[j]/n;
      a[i][p]+=z[i]*(y-offset)/n;
    }
  }
  for(let i=0;i<p;i++) a[i][i]+=lambda;
  // Matrice simmetrica definita positiva grazie alla penalizzazione.
  for(let i=0;i<p;i++){
    const pivot=a[i][i];
    for(let j=i;j<=p;j++) a[i][j]/=pivot;
    for(let r=0;r<p;r++) if(r!==i) {
      const k=a[r][i];
      for(let j=i;j<=p;j++) a[r][j]-=k*a[i][j];
    }
  }
  return {names,mu,sd,w:a.map(r=>r[p]),offset,lambda,n};
}
export function predict(model,x) {
  const {w,mu,sd,offset}=model;
  return offset+x.reduce((s,v,j)=>s+(v-mu[j])/sd[j]*w[j],0);
}
