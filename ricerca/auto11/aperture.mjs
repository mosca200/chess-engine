import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { catalog } from '../conferma/aperture.mjs'
import { plan } from '../selezione/base.mjs'
import { Chess, shuffler } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'

const impronte = {
  'AUTO-03/sviluppo/campione.json.gz': '0112c0ead6a6034c2e94263ac8d731abc79e2780ac6237bc274138b61ca45006',
  'AUTO-10/controlli.json': 'c17308318031920fe7ddf39ce1bc4a318fbeeaea403212098fbf4e087c06d7ef'
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const somma = s => ({numero:s.size, sha256:sha(JSON.stringify([...s].sort()))})
const orbita = fen => keys(fen).orbit
const fonte = r => r.file + ':' + r.line

function leggi(nome) {
  const b = readFileSync(new URL('../runs/' + nome, import.meta.url))
  assert.equal(sha(b), impronte[nome], nome)
  return JSON.parse(nome.endsWith('.gz') ? gunzipSync(b) : b)
}

// Dalle storie prendiamo soltanto la partizione e le orbite da evitare.
// Il catalogo esterno è l'unica fonte delle linee da giocare.
function partizione() {
  const {righe, validazione, famiglie} = leggi('AUTO-03/sviluppo/campione.json.gz')
  const {famiglieStudio, gruppi, inedite} = leggi('AUTO-10/controlli.json')
  const studio = famiglie.filter(f => !validazione.includes(f)).sort()
  assert.deepEqual(studio, famiglieStudio)
  assert.deepEqual(validazione.toSorted(), ['englishopening','frenchdefense'])
  assert.deepEqual([studio.length, inedite.length], [8,9])
  const campione = new Set()
  let storie = 0
  for (const r of righe) {
    assert(famiglie.includes(r.famiglia))
    assert.equal(r.validazione, validazione.includes(r.famiglia))
    if (r.validazione === false) storie++
    campione.add(r.orbita)
  }
  assert.deepEqual([storie, righe.length, campione.size], [5920,7680,7680])
  const verifica = Object.values(gruppi).flatMap(g => g.candidati).sort()
  assert.equal(verifica.length,34)
  const escluse = new Set([...validazione,...verifica,...inedite])
  assert.equal(escluse.size,45)
  assert(studio.every(f => !escluse.has(f)))
  return {studio, validazione, verifica, inedite, escluse, campione}
}

function percorso(r) {
  const b = new Chess(), mosse = [], cammino = []
  for (const san of r.san) {
    const m = b.move(san, {strict:true})
    assert.equal(m.san,san)
    mosse.push(m.lan)
    cammino.push(orbita(b.fen()))
  }
  return {b, mosse, cammino}
}

function orbiteProtette(indice,escluse) {
  const protette = new Set()
  for (const r of indice.values()) if (escluse.has(r.family)) {
    for (const k of percorso(r).cammino) protette.add(k)
  }
  return protette
}

function candidati(indice, {studio,escluse,campione}) {
  const protette = orbiteProtette(indice,escluse)
  const prefissi = new Set(), alternative = new Map(), ambigue = new Set()
  const scarti = {famigliaEsclusa:0, terminaleOMossaUnica:0, campione:0, protetta:0,
    duplicata:0, ambigua:0, prefisso:0}
  // Nessuna priorità alla linea estratta per prima. Si costruisce l'intero
  // insieme prima di scartare qualsiasi radice attraversata come prefisso.
  for (const r of indice.values()) {
    if (!studio.includes(r.family) || r.san.length < 8 || r.san.length > 14) continue
    if (r.san.some((_,i) => escluse.has(indice.get(r.san.slice(0,i+1).join(' '))?.family))) {
      scarti.famigliaEsclusa++
      continue
    }
    const {b,mosse,cammino} = percorso(r)
    if (b.isGameOver() || b.moves().length < 2) { scarti.terminaleOMossaUnica++; continue }
    const chiave = cammino.pop()
    if (campione.has(chiave)) { scarti.campione++; continue }
    if (protette.has(chiave)) { scarti.protetta++; continue }
    for (const k of cammino) prefissi.add(k)
    const precedente = alternative.get(chiave)
    if (precedente) {
      scarti.duplicata++
      if (precedente.famiglia !== r.family) ambigue.add(chiave)
      continue
    }
    alternative.set(chiave, {famiglia:r.family, fonte:fonte(r), eco:r.eco, nome:r.name,
      mosse, fen:b.fen(), chiave})
  }
  const disponibili = Object.fromEntries(studio.map(f => [f,[]]))
  for (const [k,r] of alternative) {
    if (ambigue.has(k)) { scarti.ambigua++; continue }
    if (prefissi.has(k)) { scarti.prefisso++; continue }
    disponibili[r.famiglia].push(r)
  }
  return {disponibili, scarti, protette}
}

// Rigioco in UCI, separato dalla costruzione in SAN. Le riserve hanno
// esattamente gli stessi controlli delle radici assegnate al torneo.
export function verifica(generazioni, indice=catalog(), dati=partizione(),
  protette=orbiteProtette(indice,dati.escluse)) {
  const {studio,escluse,campione} = dati
  const radici = new Set(), riserve = new Set(), prefissi = new Set()
  assert.equal(generazioni.length,3)
  for (const [i,g] of generazioni.entries()) {
    assert.equal(g.generazione,i+1)
    for (const [nome,insieme] of [['radici',radici],['riserve',riserve]]) {
      const elenco = g[nome]
      assert.equal(elenco.length,16)
      for (const j of [0,8]) assert.deepEqual(elenco.slice(j,j+8).map(r=>r.famiglia).sort(),studio)
      for (const r of elenco) {
        assert(!escluse.has(r.famiglia))
        assert(r.mosse.length >= 8 && r.mosse.length <= 14)
        const b = new Chess(), san = []
        for (const [j,m] of r.mosse.entries()) {
          assert(!b.isGameOver())
          const eseguita = b.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]})
          assert.equal(eseguita.lan,m)
          san.push(eseguita.san)
          if (j+1 < r.mosse.length) prefissi.add(orbita(b.fen()))
          assert(!escluse.has(indice.get(san.join(' '))?.family))
        }
        const s = indice.get(san.join(' '))
        assert(s && s.family === r.famiglia && fonte(s) === r.fonte && s.name === r.nome && s.eco === r.eco)
        assert(!b.isGameOver() && b.moves().length >= 2)
        assert.equal(b.fen(),r.fen)
        assert.equal(orbita(r.fen),r.chiave)
        assert(!insieme.has(r.chiave),'Radice ripetuta o equivalente')
        insieme.add(r.chiave)
      }
    }
  }
  const tutte = radici.union(riserve)
  const intersezioni = {titolariRiserve:radici.intersection(riserve).size,
    prefissi:tutte.intersection(prefissi).size, campione:tutte.intersection(campione).size,
    protette:tutte.intersection(protette).size}
  assert(Object.values(intersezioni).every(n => n===0))
  return {titolari:somma(radici), riserve:somma(riserve), prefissi:somma(prefissi),
    campione:somma(campione), protette:somma(protette), intersezioni}
}

export function genera(seme=21061) {
  assert(Number.isInteger(seme) && seme>=0 && seme<=0xffffffff)
  const indice = catalog(), dati = partizione(), mescola = shuffler(seme)
  const {studio,validazione,verifica:finali,inedite} = dati
  const {disponibili,scarti,protette} = candidati(indice,dati)
  const quantita = {}, scelte = {}
  for (const f of studio) {
    quantita[f] = disponibili[f].length
    assert(quantita[f]>=12, 'Linee insufficienti per ' + f)
    scelte[f] = mescola(disponibili[f]).slice(0,12)
  }
  const giro = n => mescola(studio).map(f => scelte[f][n])
  const coppia = n => [...giro(n),...giro(n+1)]
  const generazioni = [0,1,2].map(i => ({
    generazione:i+1, radici:coppia(2*i), riserve:coppia(6+2*i)
  }))
  const controlli = {seme, impronte, catalogo:plan.source.commit, famiglieStudio:studio, validazione,
    finali, inedite, disponibili:quantita, scarti, ...verifica(generazioni,indice,dati,protette)}
  return {generazioni, controlli}
}
