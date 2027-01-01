import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pipeline } from 'node:stream/promises'
import { root } from '../pilota/archivio.mjs'

const pausa=()=>Object.assign(Error('Pausa richiesta'),{pausa:true})
export const python=process.env.ANDREA_PYTHON??join(tmpdir(),'Andrea-AUTO-01-v1/cuda/Scripts/python.exe')
export const dati=join(root,'build/dati.exe')
export const rete=['-B','auto13/rete.py']

export async function invoca(exe,args,{input,fermo=()=>false,log=false}={}) {
  if(fermo()) throw pausa()
  const p=spawn(exe,args,{cwd:root,windowsHide:true,stdio:[input?'pipe':'ignore','pipe','inherit']})
  const uscita=once(p,'close')
  const chunks=[]
  p.stdout.on('data',b=>{
    if(log) process.stdout.write(b)
    else chunks.push(b)
  })
  let sospeso=false
  const stop=()=>{sospeso=true;p.kill()}
  const check=setInterval(()=>{if(fermo()) stop()},1000)
  const invio=input?pipeline(input,p.stdin).catch(e=>{p.kill();return e}):null
  try {
    const [code,signal]=await uscita
    const errore=await invio
    if(sospeso || code===75 || errore?.pausa) throw pausa()
    if(errore) throw errore
    assert.equal(code,0,'Programma locale interrotto '+(signal??code))
    if(!log) return JSON.parse(Buffer.concat(chunks).toString())
  } finally {clearInterval(check)}
}
