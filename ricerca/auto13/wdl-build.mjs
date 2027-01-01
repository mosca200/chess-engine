// Compilazione separata. Il motore storico rimane compilabile come prima
// senza sovrascrivere i binari e i sorgenti di alcuna prova precedente.
import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { root, bin, tools, inputs, hash, hashes } from '../build-tools/provenienza.mjs'

const toolRoot=resolve(process.argv[2]??process.env.ANDREA_TOOLS??join(root,'.tools'))
const compiler=join(toolRoot,tools.compiler)
const dir='build/wdl-stage'
const opts={cwd:root,windowsHide:true,env:{...process.env,SOURCE_DATE_EPOCH:'0',
  PATH:[join(toolRoot,bin),toolRoot,process.env.PATH].join(';')}}
const read=()=>({...inputs(toolRoot),wdl:hashes(root,['auto13/wdl-build.mjs','auto13/wdl.cpp','auto13/wdl.hpp'])})
const before=read()
const version=execFileSync(compiler,['--version'],{...opts,encoding:'utf8'}).split(/\r?\n/)[0]
console.log(version)
mkdirSync(join(root,dir),{recursive:true})

// Due soli punti di innesto. Rifiutare altri sorgenti o più occorrenze.
// La modalità WDL precede l'intero parser storico e non ne eredita flag.
const overlay={}
function innesto(source,sha,marker,patch) {
  assert.equal(before.inputs[source],sha)
  const parts=readFileSync(join(root,source),'utf8').split(marker)
  assert.equal(parts.length,2)
  const target=dir+source.slice(source.lastIndexOf('/'))
  overlay[source]=target
  writeFileSync(join(root,target),'#include "wdl.hpp"\n'+parts[0]+marker+'\n'+patch+parts[1])
}
innesto('src/uci.cpp','a8a5099622a9bb9b52c4086a0290528781493f792915277be1b97ad50cb94063',
  '    try {',`        if (argc > 1 && std::string_view(argv[1]) == "--wdl") {
            if (argc != 3 && !(argc == 4 && std::string_view(argv[3]) == "--predict"))
                throw std::invalid_argument("uso previsto --wdl file [--predict]");
            chess::wdl::load(argv[2]);
            if (argc == 4) chess::wdl::batch(std::cin, std::cout);
            else chess::uci::serve(std::cin, std::cout);
            return 0;
        }`)
innesto('src/engine/evaluation.cpp','bf26d58aacf0d8849235fa82352800cff15a9a822fdd8b9181fef0f585c65a37',
  'int evaluate(const Board& pos) {','    if (wdl::active()) return wdl::predict(pos).score();')

const units=Object.keys(before.inputs).filter(k=>k.startsWith('src/')&&k.endsWith('.cpp'))
  .map(k=>overlay[k]??k).concat('auto13/wdl.cpp')
const flags=['-std=c++20','-O3','-DNDEBUG','-Wall','-Wextra','-Wpedantic','-Isrc','-Isrc/engine','-Iauto13']
const extra=['-mavx2','-ffp-contract=off']
const linker=['-static','-Wl,--no-insert-timestamp','-lpsapi']
const objects=units.map((_,i)=>dir+'/'+i+'.o')
let idx=0
async function compile(){
  while(idx<units.length) {
    const i=idx++, source=units[i]
    const args=[...flags,...(source==='auto13/wdl.cpp'?extra:[]),'-c',source,'-o',objects[i]]
    const {stderr}=await promisify(execFile)(compiler,args,opts)
    if(stderr) process.stderr.write(stderr)
  }
}
await Promise.all(Array.from({length:4},compile))
const output='build/wdl.exe'
execFileSync(compiler,[...objects,...linker,'-o',output],{...opts,stdio:'inherit'})
const pe=readFileSync(join(root,output)), off=pe.readUInt32LE(60)
assert.equal(pe.readUInt32LE(off),0x4550)
assert.equal(pe.readUInt32LE(off+8),0)
assert.deepEqual(before,read())
const record={schema:'andrea.auto13.wdl.build',versione:1,version,...before,
  generati:hashes(root,Object.values(overlay)),units,flags,extra,linker,sha256:hash(join(root,output))}
writeFileSync(join(root,'build/wdl.json'),JSON.stringify(record,null,2)+'\n')
console.log('SHA-256',output,record.sha256)
