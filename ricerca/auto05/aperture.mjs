import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { bytes, json, sha } from '../auto01/comune.mjs'
import { somma, rigioca } from '../auto02/aperture-storico.mjs'

const seme = 54106
const manifesti = {
  'AUTO-04': '524d19500a66933a4e35bba3bbb80d15a02ceb15777b538937030484d583e41f'
}

// Le estensioni legali e i filtri di gruppo sono quelli di AUTO-04.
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

// Usare solo le posizioni, le famiglie e le mosse degli archivi precedenti.
// Il manifesto del ramo incorporato fissa anche l'indice ereditato da AUTO-04.
function storico() {
  const archivio4 = archivio('AUTO-04')
  const piano4 = JSON.parse(archivio4('aperture.json'))
  const tutte = new Set(JSON.parse(archivio4('storico.json.gz')))
  assert.deepEqual(somma(tutte), piano4.storico.totale)
  const nomi = fase => new Set(piano4.fasi[fase].usate.map(r => r.famiglia))
  const studio = nomi('studio1'), finale = nomi('finale')
  assert.deepEqual(studio, nomi('studio2'))
  const famiglie = new Set(piano4.storico.famiglie).union(finale)
  assert.deepEqual([tutte.size, studio.size, finale.size, famiglie.size], [413707, 8, 12, 95])
  const libro = new Set(), giocate = new Set(), rianalisi = new Set(), fasi = {}
  let partite = 0, semimosse = 0, radici = 0, confronti = 0
  for (const [fase, { righe, riserve }] of Object.entries(piano4.fasi)) {
    const chiavi = new Set()
    for (const r of [...righe, ...riserve]) {
      const b = new Chess()
      for (const uci of r.mosse) {
        assert.equal(b.move(uci).lan, uci)
        libro.add(orbita(b.fen()))
      }
      assert.equal(b.fen(), r.fen)
      assert.equal(orbita(r.fen), r.chiave)
      chiavi.add(r.chiave)
    }
    radici += chiavi.size
    const { calendario } = JSON.parse(archivio4(fase + '/calendario.json'))
    assert(calendario.every(r => chiavi.has(orbita(r.fen))))
    const n = rigioca(archivio4, fase + '/', calendario, 32, giocate)
    fasi[fase] = { titolari: righe.length, riserve: riserve.length, partite: calendario.length, semimosse: n }
    partite += calendario.length
    semimosse += n
  }
  for (const gen of ['gen1', 'gen2']) {
    for (const r of JSON.parse(archivio4(gen + '/confronti.json.gz'))) {
      const k = orbita(r.fen)
      assert(libro.has(k) || giocate.has(k))
      rianalisi.add(k)
      assert.equal(r.figli.length, 2)
      for (const [i, f] of r.figli.entries()) {
        const b = new Chess(r.fen)
        assert.equal(b.move(r.mosse[i]).lan, r.mosse[i])
        assert.equal(b.fen(), f.fen)
        rianalisi.add(orbita(b.fen()))
        if (f.seguito) {
          assert.equal(b.move(f.risposta).lan, f.risposta)
          assert.equal(b.fen(), f.seguito)
          rianalisi.add(orbita(b.fen()))
        }
      }
      confronti++
    }
  }
  assert.deepEqual([radici, partite, semimosse, confronti], [256, 768, 91845, 710])
  for (const insieme of [libro, giocate, rianalisi]) for (const k of insieme) tutte.add(k)
  const riepilogo = { manifesti, primaDiAuto04: piano4.storico.totale,
    auto04: { fasi, radici, partite, semimosse, confronti, libro: somma(libro),
      giocate: somma(giocate), rianalisi: somma(rianalisi) },
    famiglie: [...famiglie].sort(), totale: somma(tutte) }
  return { tutte, famiglie, studio, riepilogo }
}

const indiceStorico = new URL('../runs/AUTO-05/storico.json.gz', import.meta.url)
const piano = new URL('../runs/AUTO-05/aperture.json', import.meta.url)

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

// Congeliamo una sola riga per radice comune. L'assegnazione dei nomi
// dei motori e dei colori segue le decisioni già registrate dal ciclo.
const programma = (fase, righe) => righe.map((r, i) => ({ fase, apertura: i + 1, ...r }))

export function costruisci(indice, passato) {
  const { studio, famiglie } = passato
  const radici = new Set(), prefissi = new Set([orbita(new Chess().fen())])
  const scarti = {}, origini = [...indice.values()].filter(r => r.san.length >= 1 && r.san.length <= 12)
  const perNome = Map.groupBy(origini, r => r.family)
  for (const righe of perNome.values()) righe.sort((a, b) => b.san.length - a.san.length)
  const ordine = [...perNome.keys()].sort().sort((a, b) => perNome.get(b).length - perNome.get(a).length)
  const note = ordine.filter(f => famiglie.has(f) && !studio.has(f))
  const inedite = ordine.filter(f => !famiglie.has(f))
  const controllo = new Set(note.slice(0, 4)), sfida = new Set(note.slice(4, 8))
  assert.deepEqual([studio.size, controllo.size, sfida.size], [8,4,4])
  assert(studio.union(controllo).union(sfida).isSubsetOf(famiglie))
  const contesto = { indice, ordina: frequenze(indice), storico: passato, radici, prefissi, scarti }
  const mescola = shuffler(seme)
  const fasi = {}, escluse = []
  function prepara(tipo, candidati, n, titolari, riserve, cicli) {
    const scelte = new Map(), quota = (titolari + riserve) * cicli
    for (const famiglia of candidati) {
      const linee = gruppo(perNome.get(famiglia), quota, contesto)
      if (linee.length !== quota) {
        escluse.push({ tipo, famiglia, quota, trovate: linee.length })
        continue
      }
      scelte.set(famiglia, {
        attive: mescola(linee.slice(0, titolari * cicli)), scorte: linee.slice(titolari * cicli)
      })
      if (scelte.size === n) break
    }
    assert.equal(scelte.size, n, 'Famiglie insufficienti in ' + tipo + ' ' + JSON.stringify(escluse))
    return ciclo => {
      const usate = [], scorte = [], righe = [], nomi = [...scelte.keys()].sort()
      const inizio = (ciclo - 1) * titolari
      for (const [famiglia, s] of scelte) {
        const linee = s.attive.slice(inizio, inizio + titolari)
        scorte.push(...s.scorte.slice((ciclo - 1) * riserve, ciclo * riserve))
        usate.push({ famiglia, disponibili: perNome.get(famiglia).length, titolari, riserve,
          fontiTitolari: [...new Set(linee.map(r => r.fonte))].sort() })
      }
      for (let i = 0; i < titolari; i++) {
        for (const f of mescola(nomi)) righe.push(scelte.get(f).attive[inizio + i])
      }
      const fase = cicli === 1 ? tipo : tipo + ciclo
      fasi[fase] = { usate, righe, riserve: scorte, calendario: programma(fase, righe) }
    }
  }
  const sviluppo = [
    prepara('studio', [...studio].sort(), 8, 5, 2, 6),
    prepara('controllo', [...controllo].sort(), 4, 3, 2, 6),
    prepara('sfida', [...sfida].sort(), 4, 4, 2, 6)
  ]
  for (let i = 1; i <= 6; i++) for (const disponi of sviluppo) disponi(i)
  prepara('finale', inedite, 10, 5, 5, 1)(1)
  const finale = new Set(fasi.finale.usate.map(r => r.famiglia))
  const intersezioni = { storico: radici.intersection(passato.tutte).size,
    prefissi: radici.intersection(prefissi).size, famiglieFinali: finale.intersection(famiglie).size,
    studioControllo: studio.intersection(controllo).size, studioSfida: studio.intersection(sfida).size,
    controlloSfida: controllo.intersection(sfida).size }
  assert(Object.values(intersezioni).every(x => x === 0))
  assert.equal(radici.size, 700)
  assert.deepEqual(Object.values(fasi).map(s => s.calendario.length), [...Array(6).fill([40,12,16]).flat(),50])
  return { seme, catalogo: indice.size, storico: passato.riepilogo, inedite: inedite.length,
    radici: somma(radici), prefissi: somma(prefissi), intersezioni, scarti, escluse, fasi }
}

// Prima di aprire la fase si possono cambiare solo le radici entrate
// nelle continuazioni o nelle rianalisi delle fasi precedenti.
export function scegli(piano, fase, extra = []) {
  assert(extra instanceof Set || Array.isArray(extra))
  const { righe, riserve, calendario } = piano.fasi[fase]
  assert.deepEqual(programma(fase, righe), calendario)
  // Il ciclo mantiene un Set di chiavi canoniche. Per i controlli si accettano anche FEN.
  const note = extra instanceof Set ? extra : new Set()
  if (Array.isArray(extra)) for (const fen of extra) {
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
  const avvio = performance.now()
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
    console.log(fase, v.calendario.length, 'radici', v.riserve.length, 'riserve', v.usate.map(x => x.famiglia))
  console.log('Secondi', (performance.now() - avvio) / 1000)
}
