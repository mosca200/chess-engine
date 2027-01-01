import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { root, bin, tools, inputs, hash, hashes } from '../build-tools/provenienza.mjs'

const toolRoot=resolve(process.argv[2]??process.env.ANDREA_TOOLS??join(root,'.tools'))
const cc=join(toolRoot,tools.compiler)
const opts={cwd:root,windowsHide:true,env:{...process.env,SOURCE_DATE_EPOCH:'0',
  PATH:[join(toolRoot,bin),toolRoot,process.env.PATH].join(';')}}
const read=()=>({...inputs(toolRoot),dati:hashes(root,['auto13/dati-build.mjs','auto13/dati.cpp'])})
const before=read()
const version=execFileSync(cc,['--version'],{...opts,encoding:'utf8'}).split(/\r?\n/)[0]
const flags=['-std=c++20','-O3','-DNDEBUG','-Wall','-Wextra','-Wpedantic','-static','-Wl,--no-insert-timestamp','-Isrc']
const units=['auto13/dati.cpp','src/board.cpp','src/position/legal.cpp','src/position/notation.cpp','src/position/result.cpp']
const output='build/dati.exe'
mkdirSync(join(root,'build'),{recursive:true})
execFileSync(cc,[...flags,...units,'-o',output],{...opts,stdio:'inherit'})
const pe=readFileSync(join(root,output)), off=pe.readUInt32LE(60)
assert.equal(pe.readUInt32LE(off),0x4550)
assert.equal(pe.readUInt32LE(off+8),0)
assert.deepEqual(before,read())
const record={schema:'andrea.auto13.dati.build',versione:1,version,...before,
  units,flags,sha256:hash(join(root,output))}
writeFileSync(join(root,'build/importatore.json'),JSON.stringify(record,null,2)+'\n')
console.log('SHA-256',output,record.sha256)
