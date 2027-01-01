import assert from 'node:assert/strict'
import test from 'node:test'
import { join } from 'node:path'
import { mkdtempDisposableSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { sha } from '../pilota/archivio.mjs'
import { gruppi, fonti, programma } from './selezione.mjs'
import { calendarioBase, configurazione, confrontaCalendario } from './protocollo.mjs'
import { diversita } from './misure.mjs'
import { esporta } from './finalisti.mjs'
import { pubblica } from './ciclo.mjs'

test('configurazione riproducibile, derivazione dei semi e percorsi relativi',()=>{
  const base={iniziale:'runs/prova.txt',seme:9,semeAperture:113,versione:1}
  const p=configurazione(base)
  assert.deepEqual(p,configurazione({...base}))
  assert.notDeepEqual(p.semi,configurazione({...base,seme:0}).semi)
  for(const x of [{seme:-1},{versione:2},{iniziale:'../esterno'},{seme:1.5},{extra:1}])
    assert.throws(()=>configurazione({...base,...x}))
})

test('ordine congelato prima dei vincitori, uscenti distinti, condivisi e ulteriori identità',()=>{
  const radici=Array.from({length:16},(_,i)=>({famiglia:'fam'+i%8,mosse:['e2e4'],fen:'f'+i}))
  const base=calendarioBase({generazioni:[1,2,3].map(generazione=>({generazione,radici}))})
  for(const [g,p] of [[1,null],[2,{E:'G12',R:'G12'}],[3,{E:'G12',R:'G12'}],[3,{E:'E21',R:'R23'}]]) {
    const elenco=gruppi(g,p)
    const firme=Object.fromEntries(elenco.flatMap(r=>r.candidati).map(id=>[id,sha(id)]))
    const controlla=()=>{
      const calendario=programma(g,radici,elenco,firme)
      const verifica=()=>confrontaCalendario(base[g-1],calendario,p,fonti(elenco,firme))
      verifica()
      calendario.reverse()
      assert.throws(verifica)
    }
    controlla()
    if(g===3) {
      firme.R34=firme.E33
      controlla()
    }
  }
})

test('diversità su storie comuni prima della prima mossa diversa',()=>{
  const g=(chi,move,c)=>({chi,bianco:chi,avversario:'A',apertura:1,mosse:[],fen:'f',result:'1-0',
    replies:[{position:'inizio',engine:chi,effettiva:c,move,creditoPrima:0}]})
  const casi=[g('G11','e2e4',0),g('G12','d2d4',1),g('G13','e2e4',1)]
  const d=diversita(casi)
  assert.equal(d['G11-G12'].mosseDiverseASaldoUguale,1)
  assert.equal(d['G11-G13'].azioniDiverse,1)
  assert.equal(d['G11-G13'].sequenzeUguali,1)
  assert.throws(()=>diversita([...casi,casi[0]]))
})

test('nessun finalista a ciclo incompleto',()=>{
  assert.throws(()=>esporta({},'piano',{},[{generazione:1},{generazione:2}]))
  const tmp=mkdtempDisposableSync(join(tmpdir(),'auto11-parziale-'))
  try {
    assert.throws(()=>pubblica(tmp.path,{doc:{},esito:{completo:false}}))
    assert(!existsSync(join(tmp.path,'finalisti.json')))
  } finally {tmp.remove()}
})
