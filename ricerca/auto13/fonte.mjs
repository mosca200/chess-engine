import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { closeSync, createReadStream, createWriteStream, existsSync, linkSync, mkdirSync,
  openSync, readFileSync, readSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { createZstdDecompress } from 'node:zlib'
import { hash, leggi, json } from '../pilota/archivio.mjs'
import { scrivi, sigilla } from '../auto06/archivio.mjs'

const indice='catalogo-2013-01_2026-11.json'
const database='https://database.lichess.org/standard/'
export const directory=()=>process.env.ANDREA_DATABASE ??
  join(process.env.LOCALAPPDATA,'AndreaChess','Dati','Lichess','standard')
export const mese='2015-01'
const attese={compressi:285559460,pgn:1504279575,blocchi:45,partite:1497237,
  risultati:{'1-0':748608,'0-1':693341,'1/2-1/2':55288}}
export function fonte(dir,month=mese) {
  const cat=join(dir,indice), righe=leggi(cat), sha256=hash(cat)
  assert.equal(righe.length,167)
  assert.equal(sha256,'269c9fc02f94891544dc6a8678d270fcd3b851290a216e8757ffb42b27b5472b')
  const mesi=new Map()
  for (const r of righe) {
    assert.match(r.month,/^20\d\d-(0[1-9]|1[012])$/)
    assert.equal(r.filename,'lichess_db_standard_rated_'+r.month+'.pgn.zst')
    assert.match(r.sha256,/^[a-f0-9]{64}$/)
    assert.equal(r.url,database+r.filename)
    assert(!mesi.has(r.month))
    mesi.set(r.month,r)
  }
  assert(mesi.has(month),'Mese assente dal catalogo')
  assert.equal(mesi.get(mese).sha256,'9061f9dc0ab0d8710886d1745b5ca83a27b61fe5e504f9dcd549218fa3598f57')
  return {catalogo:{file:indice,sha256,mesi:mesi.size,elenco:database+'list.txt',impronte:database+'sha256sums.txt'},
    origine:'https://database.lichess.org/#standard',licenza:'CC0',...mesi.get(month),
    attese:month===mese?attese:null}
}

export async function impronta(percorso) {
  const h=createHash('sha256')
  for await (const b of createReadStream(percorso,{highWaterMark:1024*1024})) h.update(b)
  return h.digest('hex')
}

export async function controlla(dir,s,recupera=false) {
  const file=join(dir,s.filename)
  if (!existsSync(file) && recupera) {
    assert.deepEqual(s,fonte(dir,s.month))
    const tmp=file+'.'+randomUUID()+'.tmp'
    const risposta=await fetch(s.url,{redirect:'error'})
    assert(risposta.ok && risposta.body)
    await pipeline(risposta.body,createWriteStream(tmp,{flags:'wx'}))
    assert.equal(await impronta(tmp),s.sha256)
    linkSync(tmp,file) // creazione esclusiva, nessuna sostituzione
    unlinkSync(tmp)
  }
  if(s.attese) assert.equal(statSync(file).size,s.attese.compressi)
  assert.equal(await impronta(file),s.sha256,'Archivio difforme, copia preservata')
  return file
}

// Un decodificatore indipendente per frame. La lunghezza di ogni blocco è
// ricavata dall'intestazione Zstandard, anche senza indici skippable.
// La sorgente legge 1 MiB per volta e il flusso di uscita rimane continuo.
export async function* espandi(file,conto) {
  const fd=openSync(file,'r'), h=createHash('sha256')
  let buf=Buffer.alloc(0)
  Object.assign(conto,{compressi:0,blocchi:0,skippable:0,pgn:0})
  function prendi(n,fine=false) {
    if(buf.length<n) {
      const t=Buffer.allocUnsafe(1048576), m=readSync(fd,t,0,t.length,null)
      if(!m && fine && !buf.length) return null
      assert(m>0,'Frame troncato')
      h.update(t.subarray(0,m))
      buf=Buffer.concat([buf,t.subarray(0,m)])
      if(buf.length<n) return prendi(n)
    }
    const b=buf.subarray(0,n)
    buf=buf.subarray(n)
    conto.compressi+=n
    return b
  }
  function* frame(magic) {
    yield magic
    const flag=prendi(1)
    yield flag
    const a=flag[0], singolo=(a&32)!==0
    assert.equal(a&8,0)
    yield prendi((singolo?0:1)+[0,1,2,4][a&3]+[singolo?1:0,2,4,8][a>>>6])
    let ultimo=false
    do {
      const hdr=prendi(3), v=hdr.readUIntLE(0,3), tipo=(v>>>1)&3
      assert.notEqual(tipo,3)
      ultimo=Boolean(v&1)
      yield hdr
      yield prendi(tipo===1?1:v>>>3)
    } while(!ultimo)
    if(a&4) yield prendi(4)
  }
  const testo=createHash('sha256')
  try {
    let magic
    while((magic=prendi(4,true))) {
      const tipo=magic.readUInt32LE()
      if((tipo>>>4)===0x184d2a5) {
        conto.skippable++
        let n=prendi(4).readUInt32LE()
        while(n>0) { const k=Math.min(n,1048576); prendi(k); n-=k }
        continue
      }
      assert.equal(tipo,0xfd2fb528,'Firma Zstandard assente')
      const z=createZstdDecompress({chunkSize:262144})
      const fine=pipeline(Readable.from(frame(magic),{objectMode:false}),z).catch(e=>{z.destroy(e); return e})
      for await(const b of z) {
        conto.pgn+=b.length
        testo.update(b)
        yield b
      }
      const errore=await fine
      if(errore) throw errore
      conto.blocchi++
    }
    assert.equal(conto.compressi,statSync(file).size)
    assert(conto.blocchi>0)
    conto.sha256=h.digest('hex')
    conto.sha256PGN=testo.digest('hex')
  } finally { closeSync(fd) }
}

// Un secondo censimento indipendente dalle scelte del parser SAN.
// Si pubblicano solo conteggi aggregati. Il lettore C++ riceve i byte originali.
export async function* pgn(file,s,conto,fermo=()=>false,notifica=()=>{}) {
  const risultati={'1-0':0,'0-1':0,'1/2-1/2':0}
  let coda='', partite=0, eventi=0, n=0
  function esamina(righe) {
    for(const m of righe.matchAll(/^\[(Event|Result) "([^"\r\n]*)"\]\r?$/gm)) {
      if(m[1]==='Event') eventi++
      else if(Object.hasOwn(risultati,m[2])) { risultati[m[2]]++; partite++ }
    }
  }
  for await(const b of espandi(file,conto)) {
    if(fermo()) throw Object.assign(Error('Pausa di lettura'),{pausa:true})
    const r=coda+b.toString('latin1'), fine=r.lastIndexOf('\n')+1
    esamina(r.slice(0,fine))
    coda=r.slice(fine)
    if(conto.blocchi>n) { n=conto.blocchi; notifica({blocchi:n,eventi,partite}) }
    yield b
  }
  esamina(coda)
  Object.assign(conto,{eventi,partite,risultati})
  assert.equal(conto.sha256,s.sha256)
  if(s.attese) {
    assert.equal(eventi,s.attese.partite)
    for(const [k,v] of Object.entries(s.attese)) assert.deepEqual(conto[k],v,k)
  }
}

// Il mese selezionato ha una sola identità in un registro locale. Il
// consumatore conserva i frammenti di partite completi per le riprese.
export async function importaMese(dir,origine,area,esegui,fermo,progresso,recupera=false) {
  const file=await controlla(dir,origine,recupera)
  mkdirSync(area,{recursive:true})
  const registro=join(area,'lettura.json'), fonteFile=join(area,'fonte.json')
  sigilla(fonteFile,json(origine),false)
  const conto={}
  const avanza=stato=>{
    scrivi(registro,json({month:origine.month,sha256:origine.sha256,...stato}))
    progresso(stato)
  }
  const aggregati=await esegui(pgn(file,origine,conto,fermo,avanza))
  assert.equal(aggregati.partite,conto.eventi)
  for(const [k,v] of Object.entries(conto.risultati)) assert.equal(aggregati.risultati[k],v)
  avanza({...conto,completo:true})
  return {origine,lettura:conto,aggregati}
}
