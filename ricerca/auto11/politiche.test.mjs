import assert from 'node:assert/strict'
import { join } from 'node:path'
import { mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import test from 'node:test'
import { root, sha } from '../pilota/archivio.mjs'
import { scegli } from '../auto03/modello.mjs'
import { distanza, firma, iniziale, leggiModello, limiti, parita, proietta,
  proponi, sintetici, testo } from './politiche.mjs'

// Il solo modello di partenza è reale. Tutti gli ingressi sono artificiali.
const file = join(root,'runs/AUTO-03/modello.txt'), input = sintetici()
const ids = ['U11','U12','U13','U14'], A = iniziale(file,input)
const gruppo = {genitore:A,input,seme:0,ids}

test('ANDREA03 riscritto byte per byte, architettura, prezzo e valori limitati',()=>{
  const m = leggiModello(file)
  assert.equal(testo(m),readFileSync(file,'utf8'))
  assert.equal(A.sha256,'b3f04e07fe640d99a64f184201aca3895a2c12b2bfd633e411b7f23ee2e7df6b')
  assert.throws(()=>testo({...m,prezzo:16}))
  assert.throws(()=>testo({...m,righe:m.righe.slice(1)}))
  assert.throws(()=>testo({...m,finale:m.finale.with(0,2**26+1)}))
  for (const [k,v] of [[0,8192*2561+1],[1,-8193],[20,1.5],[26,NaN]]) {
    const n = structuredClone(m)
    n.righe[1][k] = v
    assert.throws(()=>testo(n))
  }
})

test('solo ingressi x di studio utili, ordine conservato anche per duplicati',()=>{
  const riga = (validazione,x) => new Proxy({validazione,x},{
    get(r,k) {
      assert(k==='validazione' || (r.validazione===false && k==='x'))
      return r[k]
    }
  })
  const righe = [riga(false,input[1]),riga(true,input[0]),riga(false,null),riga(0,input[2]),
    riga(false,input[2]),riga(undefined,input[0]),riga(false,input[1])]
  const dati = proietta(righe)
  assert.deepEqual(dati,{storie:4,input:[input[1],input[2],input[1]]})
  assert.throws(()=>dati.input[0][0]++)
})

test('firma ordinata per punto poi fascia, un byte per azione',()=>{
  const modello = leggiModello(file)
  const v = firma(modello,input)
  assert.equal(v.firma,'ec49e9d91ce4642c4d0cf6dee8439a36668b3ee9b941656258e07cac738f20a8')
  assert.deepEqual(v.conteggi,[[226,30,0],[156,71,29],[119,82,55],[109,88,59]])
  assert.equal(v.azioni.length,4*input.length)
  for (const [i,x] of input.entries()) for (let j=0;j<4;j++)
    assert.equal(v.azioni[4*i+j],scegli(modello,x,(j+1)*262144-1))
  assert.equal(distanza(v.azioni,v.azioni),0)
  assert.throws(()=>firma(modello,[]))
  assert.throws(()=>firma(modello,[null]))
  assert.throws(()=>distanza(v.azioni,v.azioni.slice(1)))
})

test('riproduzione dalle sole modifiche e ripresa con i genitori riletti dal registro',()=>{
  const a = proponi(gruppo)
  assert.deepEqual(a,proponi(JSON.parse(JSON.stringify(gruppo))))
  assert.equal(a.proposte[0].sha256,'26e1c1944b37ebb30fd2ab1da495c8f35d59fbe670bd69e93a7324361483acd8')
  assert.equal(a.proposte[0].firma,'5bcc9093cb91a15fdb90821a5c46eb2cdee8fcff044daec8842692085499f86c')
  assert.deepEqual(a.proposte.map(p=>p.id),ids)
  const diverse = [A]
  for (const p of a.proposte) {
    const m = leggiModello(file)
    assert.equal(p.modifiche.length,10)
    assert.equal(new Set(p.modifiche.map(v=>v.riga+'/'+v.colonna)).size,10)
    for (const {riga,colonna,prima,dopo} of p.modifiche) {
      const v = riga===16 ? m.finale : m.righe[riga]
      assert.equal(v[colonna],prima)
      assert.notEqual(prima,dopo)
      v[colonna] = dopo
    }
    assert.equal(testo(m),p.testo)
    assert.equal(sha(p.testo),p.sha256)
    assert.equal(firma(m,input).firma,p.firma)
    assert.deepEqual(Object.keys(p.distanze),diverse.map(v=>v.id))
    assert(Object.values(p.distanze).every(d=>d>=11))
    diverse.push(p)
  }
  assert.notDeepEqual(a.proposte.map(p=>p.sha256),proponi({...gruppo,seme:1}).proposte.map(p=>p.sha256))
  const nuova = {genitore:a.proposte[1],input,seme:2**32-1,ids:['E21','E22'],escludi:[A]}
  const b = proponi(nuova)
  assert.deepEqual(b,proponi(JSON.parse(JSON.stringify(nuova))))
  assert(b.proposte.every(p=>p.genitore==='U12' && p.distanze.A>=11 && p.distanze.U12>=11))
  assert.throws(()=>proponi({...gruppo,seme:-1}))
  assert.throws(()=>proponi({...gruppo,seme:2**32}))
  assert.throws(()=>proponi({...gruppo,ids:['X','X']}))
  assert.throws(()=>proponi({...gruppo,genitore:{...A,testo:A.testo+' '}}))
  assert.throws(()=>proponi({...gruppo,genitore:{...A,firma:'errata'}}))
})

test('rifiuto di un clone del campione e di un vicino di una proposta già accettata',()=>{
  const primo = proponi(gruppo).proposte[0]
  const {proposte,scarti} = proponi({...gruppo,escludi:[A,{...primo,id:'campione'}]})
  assert.equal(scarti[0].distanze.campione,0)
  assert.equal(scarti[0].sha256,primo.sha256)
  assert(proposte[0].tentativo>1)
  assert(proposte.every(p=>p.distanze.campione>=11))
  const altri = proponi({...gruppo,seme:53})
  assert(altri.scarti.some(p=>p.id==='U14' && p.distanze.A===53 && p.distanze.U11===10))
  assert(altri.proposte[3].distanze.U11>=11)
})

test('tentativi finiti, diagnosi serializzabile se i parametri cambiano ma le azioni restano uguali',()=>{
  const m = {prezzo:32,righe:Array.from({length:16},()=>Array(27).fill(0)),finale:[2**26,-(2**26),0,0,0,0]}
  const x = [Array(20).fill(0)], s = testo(m)
  const genitore = {...A,testo:s,sha256:sha(s),firma:firma(m,x).firma}
  assert.throws(()=>proponi({genitore,input:x,seme:19,ids:['X']}),e=>{
    assert.equal(e.code,'ESAURITO')
    const d = JSON.parse(JSON.stringify(e.diagnosi))
    assert.equal(d.id,'X')
    assert.equal(d.scarti.length,limiti.tentativi)
    assert(d.scarti.every(p=>p.sha256!==genitore.sha256 && p.distanze.A===0))
    return true
  })
})

test('le sei uscite e le scelte del figlio caricato dal C++20 coincidono ai confini del credito',{
  skip:process.env.ANDREA_AUTO11_UCI!=='1'
},()=>{
  const tmp = mkdtempDisposableSync(join(tmpdir(),'auto11-politiche-'))
  try {
    const b = proponi(gruppo).proposte[0]
    const path = join(tmp.path,b.id+'.txt')
    writeFileSync(path,b.testo)
    const confronto = parita(path,b,input)
    assert.equal(confronto.righe,12*input.length)
    assert.deepEqual(confronto,parita(path,b,input,true))
    const iniz = parita(file,A,input)
    assert.equal(confronto.richieste,iniz.richieste)
    assert.notEqual(confronto.risposte,iniz.risposte)
    assert.throws(()=>parita(file,b,input))
  } finally { tmp.remove() }
})
