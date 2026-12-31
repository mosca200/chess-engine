import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { bytes, json, sha } from '../auto01/comune.mjs'
import { somma, storia, rigioca } from '../auto02/aperture-storico.mjs'
import { precedenti } from '../auto03/aperture.mjs'

const seme = 53106
const manifesti = {
  'AUTO-02': '22458fc463f933a93f0500e91af570b8436568f192c27738030d62e37b05a6a8',
  'AUTO-03': 'df25bebbbed508decb14c8cb00ed98fe68bad788bd58d6dded8b9a3e5c4d597f'
}

// Le funzioni per le estensioni sono le stesse di AUTO-03. Si aggiunge
// una quota di riserve per famiglia, con i medesimi filtri delle titolari.

const orbita = fen => keys(fen).orbit
const fonte = r => r.file + ':' + r.line

// Stesso ordine di AUTO-01 per ogni aggiunta. Le due prime aggiunte
// variano insieme, con precedenza alle coppie di indici di somma minore.
function frequenze(indice) {
  const conti = new Map()
  for (const { san } of indice.values()) {
    for (const [i, m] of san.entries()) {
      for (const k of [i % 2 + ' ' + m, i % 2 + ' ' + san[i - 1] + ' ' + m])
        conti.set(k, (conti.get(k) ?? 0) + 1)
    }
  }
  return (b, ultima) => {
    const lato = b.turn() === 'w' ? 0 : 1
    const semplice = m => conti.get(lato + ' ' + m) ?? 0
    const risposta = m => conti.get(lato + ' ' + ultima + ' ' + m) ?? 0
    return b.moves().sort().sort((x, y) => risposta(y) - risposta(x) || semplice(y) - semplice(x))
  }
}

function* coppie() {
  for (let s = 0; s <= 30; s++)
    for (let i = Math.max(0, s - 15); i <= Math.min(15, s); i++) yield [i, s - i]
}

function candidata(r, indici, ordina) {
  const b = new Chess(), san = [], mosse = [], cammino = []
  function applica(s) {
    const m = b.move(s, { strict: true })
    assert.equal(m.san, s)
    mosse.push(m.lan)
    san.push(s)
    cammino.push(orbita(b.fen()))
  }
  for (const s of r.san) applica(s)
  while (san.length < Math.max(8, r.san.length + 2)) {
    if (b.isGameOver()) return null
    const m = ordina(b, san.at(-1))[indici[san.length - r.san.length] ?? 0]
    if (!m) return null
    applica(m)
  }
  if (b.isGameOver() || b.moves().length < 2) return null
  const chiave = cammino.pop()
  const linea = { famiglia: r.family, eco: r.eco, fonte: fonte(r), nome: r.name,
    indici, aggiunte: mosse.slice(r.san.length), mosse, fen: b.fen(), chiave }
  return { linea, san, cammino }
}

// Ogni famiglia ha un insieme provvisorio. Se non raggiunge la quota,
// le sue linee non limitano la scelta di alcuna famiglia successiva.
function gruppo(righe, quota, contesto) {
  const { indice, ordina, storico, radici, prefissi, scarti } = contesto
  const scelte = [], nuove = new Set(), interne = new Set()
  function scarto(c, r) {
    if (!c) return 'estensione impossibile, terminale o mossa unica'
    if (longest(indice, c.san) !== r) return 'prefisso di catalogo più lungo'
    const k = c.linea.chiave
    if (storico.tutte.has(k)) return 'storica'
    if (radici.has(k) || nuove.has(k)) return 'radice equivalente'
    if (prefissi.has(k) || interne.has(k) || c.cammino.includes(k)) return 'radice già attraversata'
    if (c.cammino.some(p => radici.has(p) || nuove.has(p))) return 'prefisso su radice selezionata'
  }
  for (const indici of coppie()) {
    for (const r of righe) {
      const c = candidata(r, indici, ordina)
      const motivo = scarto(c, r)
      if (motivo) {
        scarti[motivo] = (scarti[motivo] ?? 0) + 1
        continue
      }
      scelte.push(c.linea)
      nuove.add(c.linea.chiave)
      for (const p of c.cammino) interne.add(p)
      if (scelte.length === quota) {
        for (const p of nuove) radici.add(p)
        for (const p of interne) prefissi.add(p)
        return scelte
      }
    }
  }
  return scelte
}

function archivio(id) {
  const file = nome => readFileSync(new URL('../runs/' + id + '/' + nome, import.meta.url))
  const indice = file('SHA256SUMS')
  assert.equal(sha(indice), manifesti[id])
  const impronte = new Map(indice.toString().trimEnd().split('\n').map(s => s.split('  ').reverse()))
  return nome => {
    const bytes = file(nome)
    assert.equal(sha(bytes), impronte.get(nome), nome)
    return nome.endsWith('.gz') ? gunzipSync(bytes).toString() : bytes.toString()
  }
}

// Ricostruzione delle sole posizioni. Le famiglie si ricavano dai vecchi
// campioni di sviluppo, escludendo le prove finali anche dalla validazione.
function storico() {
  const a2 = archivio('AUTO-02'), a3 = archivio('AUTO-03')
  const s = JSON.parse(a3('separazione.json')).storico
  const radici2 = JSON.parse(a2('sviluppo/campione.json.gz')).righe
  const vecchie = precedenti(radici2, JSON.parse(a2('sviluppo/confronti.json.gz')))
  const radici3 = JSON.parse(a3('sviluppo/campione.json.gz')).righe
  const confronti = JSON.parse(a3('sviluppo/confronti.json.gz'))
  assert.deepEqual([radici2.length, radici3.length, confronti.length], [3840, 7680, 7680])
  assert.deepEqual(radici3.slice(0, 3840), radici2)
  const nuove = new Set(), studio = new Set(), verifica = new Set()
  for (const [i, r] of radici3.entries()) {
    const c = confronti[i]
    assert.equal(c.id, r.id)
    assert.equal(c.famiglia, r.famiglia)
    if (r.validazione) verifica.add(r.famiglia)
    else studio.add(r.famiglia)
    for (const fen of c.dopo) nuove.add(fen)
    for (const f of Object.values(c.figli)) if (f.seguito) nuove.add(f.seguito)
  }
  assert.deepEqual([studio.size, verifica.size, studio.intersection(verifica).size], [8, 2, 0])
  const { tutte, famiglie } = storia(vecchie.union(nuove))
  assert.deepEqual(somma(tutte), s.totale)
  assert.deepEqual([...famiglie].sort(), s.famiglie)
  assert.equal(famiglie.size, 71)
  assert(studio.union(verifica).isSubsetOf(famiglie))
  assert(radici3.every(r => tutte.has(orbita(r.fen))))
  const libro = new Set(), giocate = new Set(), torneo = new Set()
  const calendario = JSON.parse(a3('calendario.json'))
  for (const r of JSON.parse(a3('aperture.json'))) {
    torneo.add(r.famiglia)
    const b = new Chess()
    for (const uci of r.mosse) {
      assert.equal(b.move(uci).lan, uci)
      libro.add(orbita(b.fen()))
    }
    assert.equal(b.fen(), r.fen)
  }
  assert.equal(torneo.intersection(famiglie).size, 0)
  assert.deepEqual([calendario.length, torneo.size], [192, 12])
  const semimosse = rigioca(a3, 'partite/', calendario, 32, giocate)
  assert.equal(semimosse, 21677)
  for (const insieme of [libro, giocate]) for (const k of insieme) tutte.add(k)
  const escluse = famiglie.union(torneo)
  const riepilogo = { manifesti, primaDelTorneo: s.totale, torneo: { partite: calendario.length,
    semimosse, famiglie: [...torneo].sort(), libro: somma(libro), giocate: somma(giocate) },
    famiglie: [...escluse].sort(), totale: somma(tutte) }
  return { tutte, famiglie: escluse, riepilogo, studio, verifica }
}

const indiceStorico = new URL('../runs/AUTO-04/storico.json.gz', import.meta.url)
const piano = new URL('../runs/AUTO-04/aperture.json', import.meta.url)

export function storicoOrbite() {
  const chiavi = JSON.parse(gunzipSync(readFileSync(indiceStorico)))
  const insieme = new Set(chiavi)
  assert.deepEqual(somma(insieme), JSON.parse(readFileSync(piano)).storico.totale)
  return insieme
}

function verificaStorico(passato) {
  const formato = bytes([...passato.tutte].sort())
  assert.equal(sha(readFileSync(indiceStorico)), sha(formato))
}

const confronti = {
  studio1: ['C-C'],
  verifica1: ['A11-C', 'A12-C', 'R11-C', 'R12-C'],
  studio2: ['G1-G1'],
  verifica2: ['A21-G1', 'A22-G1', 'R21-G1', 'R22-G1'],
  finale: ['G2-C', 'G1-C', 'G2-G1', 'G1-R1', 'G2-R2']
}

function programma(fase, aperture) {
  const partite = []
  for (const [i, r] of aperture.entries()) {
    for (const confronto of confronti[fase]) {
      const [a, b] = confronto.split('-')
      const coppia = a === b ? null : partite.length / 2 + 1
      const colori = a === b ? [[a,b]] : [[a,b],[b,a]]
      for (const [bianco,nero] of colori) partite.push({
        id: partite.length + 1, fase, apertura: i + 1, coppia, confronto, bianco, nero, ...r })
    }
  }
  return partite
}

export function costruisci(indice, passato) {
  const { studio, verifica, famiglie } = passato
  assert.deepEqual([studio.size, verifica.size, studio.intersection(verifica).size], [8,2,0])
  assert(studio.union(verifica).isSubsetOf(famiglie))
  const radici = new Set(), prefissi = new Set([orbita(new Chess().fen())])
  const scarti = {}, origini = [...indice.values()].filter(r => r.san.length >= 1 && r.san.length <= 12)
  const perNome = Map.groupBy(origini, r => r.family)
  for (const righe of perNome.values()) righe.sort((a, b) => b.san.length - a.san.length)
  const inedite = [...perNome.keys()].filter(f => !famiglie.has(f)).sort()
    .sort((a, b) => perNome.get(b).length - perNome.get(a).length)
  const contesto = { indice, ordina: frequenze(indice), storico: passato, radici, prefissi, scarti }
  const mescola = shuffler(seme)
  const fasi = {}, escluse = []
  for (const fase of Object.keys(confronti)) {
    const finale = fase === 'finale'
    const ordine = finale ? inedite : [...(fase.startsWith('studio') ? studio : verifica)].sort()
    const n = finale ? 12 : ordine.length
    const titolari = finale ? 4 : 6
    const scelte = new Map(), riserve = [], usate = []
    for (const famiglia of ordine) {
      const righe = perNome.get(famiglia)
      const linee = gruppo(righe, 8, contesto)
      if (linee.length !== 8) {
        escluse.push({ fase, famiglia, trovate: linee.length })
        continue
      }
      const attive = linee.slice(0, titolari)
      scelte.set(famiglia, mescola(attive))
      riserve.push(...linee.slice(titolari))
      usate.push({ famiglia, disponibili: righe.length, titolari, riserve: linee.length - titolari,
        fontiTitolari: [...new Set(attive.map(r => r.fonte))].sort() })
      if (scelte.size === n) break
    }
    assert.equal(scelte.size, n, 'Famiglie insufficienti in ' + fase + ' ' + JSON.stringify(escluse))
    const nomi = [...scelte.keys()].sort(), righe = []
    for (let i = 0; i < titolari; i++) {
      for (const f of mescola(nomi)) righe.push(scelte.get(f)[i])
    }
    fasi[fase] = { usate, righe, riserve, calendario: programma(fase, righe) }
  }
  const finale = new Set(fasi.finale.usate.map(r => r.famiglia))
  const intersezioni = { storico: radici.intersection(passato.tutte).size,
    prefissi: radici.intersection(prefissi).size, famiglieFinali: finale.intersection(famiglie).size,
    studioVerifica: studio.intersection(verifica).size }
  assert(Object.values(intersezioni).every(x => x === 0))
  assert.equal(radici.size, 256)
  assert.deepEqual(Object.values(fasi).map(s => s.calendario.length), [48,96,48,96,480])
  return { seme, catalogo: indice.size, storico: passato.riepilogo, inedite: inedite.length,
    radici: somma(radici), prefissi: somma(prefissi), intersezioni, scarti, escluse, fasi }
}

// Prima di aprire la fase si possono cambiare solo le radici entrate
// nelle continuazioni o nelle rianalisi delle fasi precedenti.
export function scegli(piano, fase, extra = []) {
  const { righe, riserve, calendario } = piano.fasi[fase]
  assert.deepEqual(programma(fase, righe), calendario)
  const note = new Set()
  for (const fen of extra) {
    // chess.js elimina un bersaglio en passant non catturabile legalmente.
    note.add(orbita(fen.split(' ')[3] === '-' ? fen : new Chess(fen).fen()))
  }
  const usate = new Set(), sostituzioni = []
  const attive = righe.map((r, i) => {
    const famiglia = r.famiglia
    if (note.has(r.chiave)) {
      const j = riserve.findIndex(s => s.famiglia === famiglia && !note.has(s.chiave) && !usate.has(s.chiave))
      assert(j >= 0, 'Riserve esaurite in ' + fase + ' per ' + famiglia)
      const s = riserve[j]
      sostituzioni.push({ apertura: i + 1, famiglia, riserva: j + 1, prima: r.chiave, dopo: s.chiave })
      r = s
    }
    assert.equal(orbita(r.fen), r.chiave)
    assert(!usate.has(r.chiave))
    usate.add(r.chiave)
    return r
  })
  const intersezioni = usate.intersection(note).size
  assert.equal(intersezioni, 0)
  return { calendario: programma(fase, attive), sostituzioni, intersezioni,
    precedenti: somma(note), radici: somma(usate) }
}

export function genera() {
  const passato = storico()
  verificaStorico(passato)
  return costruisci(catalog(), passato)
}

if (import.meta.main) {
  const modo = process.argv[2]
  assert(['prepara','verifica'].includes(modo))
  const passato = storico()
  const risultato = costruisci(catalog(), passato)
  if (modo === 'prepara') {
    writeFileSync(indiceStorico, bytes([...passato.tutte].sort()), { flag: 'wx' })
    writeFileSync(piano, json(risultato), { flag: 'wx' })
  }
  verificaStorico(passato)
  assert.equal(sha(readFileSync(piano)), sha(json(risultato)))
  console.log('Orbite storiche', storicoOrbite().size, 'radici', risultato.radici.numero)
  console.log('Intersezioni', risultato.intersezioni)
  for (const [fase, v] of Object.entries(risultato.fasi))
    console.log(fase, v.calendario.length, 'partite', v.riserve.length, 'riserve', v.usate.map(x => x.famiglia))
}
