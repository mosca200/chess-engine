import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { iniziale, proponi, sintetici } from './politiche.mjs'
import { gruppi, fonti, programma, seleziona, spareggio } from './selezione.mjs'

const seme = 21011
const hash = id => createHash('sha256').update(id).digest('hex')
const firme = elenco => Object.fromEntries(elenco.flatMap(g => g.candidati.map(k => [k,hash(k)])))
const radici = Array.from({length:16},(_,i) =>
  ({famiglia:'famiglia'+i%8,mosse:['e2e4'],fen:'fittizia'+i}))
const ridotte = radici.slice(0,1)
const iniziali = gruppi(1)
const successivi = gruppi(2,{E:'G13',R:'G13'})
const partita = (r,punti) => ({...r,result:punti === 0.5 ? '1/2-1/2' :
  (punti === 1) === (r.bianco === r.chi) ? '1-0' : '0-1'})

test('genealogia E e R, unico vincitore iniziale e quattro figli a ogni passo', () => {
  assert.deepEqual(iniziali,[{ramo:'G',genitore:'A',uscente:null,
    nuove:['G11','G12','G13','G14'],candidati:['G11','G12','G13','G14']}])
  assert.deepEqual(successivi.map(g => g.genitore),['G13','A'])
  assert.deepEqual(successivi.map(g => g.uscente),['G13','G13'])
  const [e,r] = gruppi(3,{E:'E21',R:'R24'})
  assert.equal(e.genitore,'E21')
  assert.equal(r.genitore,'A')
  assert.deepEqual(e.candidati,['E21','E31','E32','E33','E34'])
  assert.deepEqual(r.candidati,['R24','R31','R32','R33','R34'])
  assert.equal(gruppi(3,{E:'G11',R:'R23'})[0].genitore,'G11')
  assert.equal(gruppi(3,{E:'G11',R:'G11'})[1].uscente,'G11')
  assert.throws(() => gruppi(2,{E:'G11',R:'G12'}))
  assert.throws(() => gruppi(3,{E:'R22',R:'E22'}))
  assert.throws(() => gruppi(4,{E:'E31',R:'R31'}))
  const alterati = structuredClone(successivi)
  alterati[1].genitore = 'G13'
  assert.throws(() => programma(2,radici,alterati,firme(alterati)))
})

test('due avversari e due colori per radice con una sola serie fisica per modello', () => {
  const finali = gruppi(3,{E:'E24',R:'R22'})
  const fasi = [iniziali,successivi,finali].map((e,i) => programma(i+1,radici,e,firme(e)))
  assert.deepEqual(fasi.map(v => v.length),[256,576,640])
  const partite = fasi.flat()
  assert.equal(new Set(partite.map(g => [g.fase,g.id].join('/'))).size,1472)
  assert.equal(new Set(partite.map(g => [g.fase,g.apertura,g.bianco,g.nero].join('/'))).size,1472)
  for (const [k,v] of Map.groupBy(partite,g => g.fase+'/'+g.chi)) {
    assert.equal(v.length,64,k)
    for (const gruppo of Map.groupBy(v,g => g.apertura).values()) {
      assert.equal(gruppo.length,4)
      assert.deepEqual(gruppo.map(r => [r.avversario,r.bianco === r.chi]),
        [['A',true],['A',false],['C',true],['C',false]])
    }
  }
  assert.throws(() => programma(1,[...radici.slice(0,-1),radici[0]],iniziali,firme(iniziali)))
  const astratto = gruppi(2,{E:'E1',R:'R1'}), sha = {...firme(astratto),R1:hash('E1')}
  const schema = programma(2,radici,astratto,sha)
  assert.deepEqual(schema.map(r => JSON.parse(JSON.stringify(r).replaceAll('"E1"','"G13"'))),fasi[1])
  assert.throws(() => seleziona(2,radici,astratto,sha,schema.map(r => partita(r,1)),seme),/astratto/)
})

test('somma dei punti con patte e colori invertiti, spareggio già fissato senza risultati', () => {
  const e = iniziali, sha = firme(e), piano = programma(1,ridotte,e,sha)
  const punti = {G11:[1,1,0,0],G12:[0,0,1,1],G13:[1,0.5,0.5,1],G14:[0,0.5,0,0]}
  const giochi = piano.map(r => partita(r,punti[r.chi][(r.id-1)%4]))
  const v = seleziona(1,ridotte,e,sha,giochi,seme)
  assert.deepEqual(v.vincitori,{E:'G13',R:'G13'})
  assert.deepEqual(v.classifiche.G.map(r => [r.id,r.punti]),[['G13',3],['G12',2],['G11',2],['G14',0.5]])
  assert.deepEqual(v.classifiche.G[0].contro.A,{n:2,vinte:1,patte:1,perse:0,punti:1.5})
  assert.equal(v.condivise,16)
  assert.equal(spareggio(seme,1,'G11'),'6c890bfab1ba2ddfe2e520f6fbe274fafb122dfdf358f024e197114a153969fe')
  const patte = seleziona(1,ridotte,e,sha,piano.map(r => partita(r,0.5)),seme)
  assert.deepEqual(patte.classifiche.G.map(r => r.id),['G12','G11','G14','G13'])
  for (const r of v.classifiche.G)
    assert.equal(r.spareggio,patte.classifiche.G.find(p => p.id === r.id).spareggio)
})

test('uscente rivalutato senza punti ereditati, proposte identiche fra percorsi condivise per SHA', () => {
  const e = successivi, sha = firme(e)
  sha.R24 = sha.E23
  assert.equal(fonti(e,sha).R24,'E23')
  const piano = programma(2,radici,e,sha)
  assert.equal(piano.length,512)
  const giochi = piano.map(r => partita(r,r.chi === 'E23' ? 1 : r.chi === 'G13' ? 0 : 0.5))
  const v = seleziona(2,radici,e,sha,giochi,seme)
  assert.deepEqual(v.vincitori,{E:'E23',R:'R24'})
  assert.equal(v.condivise,128)
  for (const c of Object.values(v.classifiche)) {
    assert.equal(c[0].fonte,'E23')
    assert.equal(c[0].punti,64)
    assert.equal(c.at(-1).id,'G13')
    assert.equal(c.at(-1).punti,0)
    assert(c.every(r => r.n === 64))
  }
  assert.throws(() => programma(2,radici,e,{...sha,E21:sha.G13}),/duplicato/)
  assert.throws(() => programma(2,radici,e,{...sha,R21:'invalida'}))
})

test('nessuna selezione con risultati mancanti, duplicati o calendario alterato', () => {
  const e = iniziali, sha = firme(e)
  const v = programma(1,ridotte,e,sha).map(r => partita(r,0.5))
  const scegli = giochi => seleziona(1,ridotte,e,sha,giochi,seme)
  assert.throws(() => scegli(v.slice(1)),/incompleta/)
  assert.throws(() => scegli([v[1],...v.slice(1)]),/duplicata/)
  for (const dati of [{id:0},{fen:'alterata'},{result:'*'},{generazione:2},{bianco:'C'},{mosse:['a2a3']},{modello:{G11:sha.G12}}])
    assert.throws(() => scegli([{...v[0],...dati},...v.slice(1)]))
})

test('ripresa sintetica con processi invertiti, stessi modelli e classifiche e nessuna partita ripetuta', () => {
  const input = sintetici(), semeProva = 11007
  const a = iniziale(fileURLToPath(new URL('../runs/AUTO-03/modello.txt',import.meta.url)),input)
  function ciclo(registro, stop) {
    const modelli = {A:a}, classifiche = []
    let precedenti
    for (const g of [1,2,3]) {
      const elenco = gruppi(g,precedenti)
      for (const gruppo of elenco) {
        const {genitore,uscente,nuove} = gruppo
        const figli = proponi({input,genitore:modelli[genitore],seme:semeProva,ids:nuove,
          escludi:uscente ? [modelli[uscente]] : []})
        for (const p of figli.proposte) modelli[p.id] = p
      }
      const sha = Object.fromEntries(Object.values(modelli).map(p => [p.id,p.sha256]))
      const piano = programma(g,radici,elenco,sha)
      const partite = registro.filter(r => r.generazione === g)
      const fatte = new Set(partite.map(r => r.id))
      const code = Array.from({length:12},(_,i) => piano.filter(r => (r.id-1)%12 === i && !fatte.has(r.id)))
      if (stop === null) code.reverse()
      while (code.some(c => c.length)) for (const c of code) {
        if (!c.length) continue
        const r = c.shift()
        const punti = ['G13','E23','R24','E32','R31'].includes(r.chi) && r.chi[1] === String(g) ? 1 : 0.5
        const p = partita(r,punti)
        registro.push(p)
        partite.push(p)
        if (registro.length === stop) return {modelli,classifiche}
      }
      const esito = seleziona(g,radici,elenco,sha,partite,semeProva)
      classifiche.push(esito)
      precedenti = esito.vincitori
    }
    return {modelli,classifiche}
  }
  const continuo = [], interrotto = []
  const riferimento = ciclo(continuo)
  const parziale = ciclo(interrotto,373)
  assert.equal(parziale.classifiche.length,1)
  const registro = JSON.parse(JSON.stringify(interrotto))
  const ripreso = ciclo(registro,null)
  assert.deepEqual(ripreso,riferimento)
  for (const [id,p] of Object.entries(parziale.modelli)) assert.deepEqual(p,ripreso.modelli[id])
  assert.equal(ripreso.modelli.E32.genitore,'E23')
  assert.equal(ripreso.modelli.R31.genitore,'A')
  assert.deepEqual(ripreso.classifiche.at(-1).vincitori,{E:'E32',R:'R31'})
  const id = v => v.map(r => r.fase+'/'+r.id)
  assert.notDeepEqual(id(registro),id(continuo))
  assert.equal(registro.length,1472)
  assert.equal(new Set(id(registro)).size,1472)
})
