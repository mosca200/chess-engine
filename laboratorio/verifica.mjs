// Da qualunque posizione: node .\laboratorio\verifica.mjs
// Legge i log senza riscriverli. Ogni gruppo si esegue in un processo nuovo.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
const path=file=>fileURLToPath(new URL(file,import.meta.url));
const requireLocal=createRequire(new URL('./tattica/package.json',import.meta.url));
try{
  if(!existsSync(requireLocal.resolve('chess.js')))throw Error();
}catch{
  console.error('Dipendenza mancante. Dalla cartella del prompt esegui');
  console.error('npm.cmd --prefix .\\laboratorio\\tattica ci --ignore-scripts --no-audit --no-fund');
  process.exit(1);
}
for(const file of ['test.mjs','test-congiunta.mjs','tattica/test-sfida.mjs',
  'controlla.mjs','tattica/controllo.mjs','tattica/verifica-estesa.mjs']){
  console.log('\n'+file);
  const r=spawnSync(process.execPath,[path(file)],{stdio:'inherit',windowsHide:true});
  if(r.error)throw r.error;
  if(r.status!==0)process.exit(r.status||1);
}
console.log('\nTutti i gruppi di verifica sono stati superati.');
