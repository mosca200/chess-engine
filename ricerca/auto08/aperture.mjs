import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { sha } from '../auto01/comune.mjs'
import { somma, rigioca } from '../auto02/aperture-storico.mjs'

const seme = 18061
const manifesti = {
  'AUTO-03': 'df25bebbbed508decb14c8cb00ed98fe68bad788bd58d6dded8b9a3e5c4d597f',
  'AUTO-04': '524d19500a66933a4e35bba3bbb80d15a02ceb15777b538937030484d583e41f',
  'AUTO-05': '6695d404756fff87afd257bc04480ea3bf1282b6aae77b4ed3d2e945edbdcda1',
  'AUTO-06': '9a1cf3639e94cef268d43adf13904f9b322d1b0e58c38cd94200944ab5276bb6',
  'AUTO-07': '6ca07f6cc453a7c529e7c8847f8b281d72453ee56e7f156926c6cb45c5ab696e'
}

// Le estensioni legali e i filtri di gruppo sono quelli di AUTO-07.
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
    if (c.cammino.some(p => storico.radici.has(p))) return 'prefisso su radice precedente'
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

function applica(b, m, viste) {
  assert.equal(b.move({from:m.slice(0,2), to:m.slice(2,4), promotion:m[4]}).lan, m)
  viste.add(orbita(b.fen()))
}

function figlio(viste, fen, mossa, f) {
  const b = new Chess(fen)
  applica(b, mossa, viste)
  if (!f) return
  assert.equal(b.fen(), f.fen)
  if (f.seguito) {
    applica(b, f.risposta, viste)
    assert.equal(b.fen(), f.seguito)
  }
}

// Si includono tutte le proposte, anche quando i metodi concordano.
function attraversa(viste, fen, r) {
  const mosse = new Set(Object.values(r.mosse))
  assert(mosse.size)
  assert.deepEqual(new Set(Object.keys(r.figli)), mosse.size > 1 ? mosse : new Set())
  viste.add(orbita(fen))
  for (const m of mosse) figlio(viste, fen, m, r.figli[m])
}

function sviluppo(dati) {
  const viste = new Set(), famiglie = new Set(), linee = new Map()
  for (const nome of ['studio', 'diagnosi', 'verifica']) for (const r of dati[nome]) {
    famiglie.add(r.famiglia)
    const chiave = r.storia.join(' ')
    if (linee.has(chiave)) assert.equal(linee.get(chiave).fen, r.fen)
    linee.set(chiave, r)
    viste.add(orbita(r.fen))
    for (const f of r.figli ?? []) figlio(viste, r.fen, f.mossa, f)
  }
  // Basta la storia più lunga per includere i suoi prefissi.
  let ultima = ''
  for (const k of [...linee.keys()].sort().reverse()) {
    if (ultima.startsWith(k + ' ')) continue
    const r = linee.get(k), b = new Chess()
    for (const m of r.storia) applica(b, m, viste)
    assert.equal(b.fen(), r.fen)
    ultima = k
  }
  return {viste, famiglie}
}

// Stesso ordine di AUTO-06 e stesso campione di apprendimento di AUTO-03.
export function storieStudio() {
  const {righe, validazione} = JSON.parse(archivio('AUTO-03')('sviluppo/campione.json.gz'))
  const storie = JSON.parse(archivio('AUTO-06')('studio.json.gz'))
  assert.deepEqual([righe.length, storie.length], [7680,5920])
  for (const r of righe) assert.equal(r.validazione, validazione.includes(r.famiglia))
  assert.deepEqual(storie, righe.filter(r => !r.validazione).map(({id,partita,ply,famiglia,storia,fen}) =>
    ({id:'S/'+id,partita,ply,famiglia,storia,fen})))
  return storie
}

function storico() {
  const a3 = archivio('AUTO-03'), a4 = archivio('AUTO-04')
  const a5 = archivio('AUTO-05'), a6 = archivio('AUTO-06')
  const piano = JSON.parse(a5('aperture.json'))
  const tutte = new Set(JSON.parse(a5('storico.json.gz')))
  assert.deepEqual(somma(tutte), piano.storico.totale)
  const radici = new Set(), provenienza = {}
  function nomi(id, calendario) {
    provenienza[id] = [...new Set(calendario.map(r => r.famiglia))].sort()
    for (const r of calendario) radici.add(orbita(r.fen))
  }
  nomi('AUTO-03', JSON.parse(a3('calendario.json')))
  nomi('AUTO-04', JSON.parse(a4('finale/calendario.json')).calendario)
  nomi('AUTO-05', JSON.parse(a5('finale/calendario.json')).partite)
  const origini = Object.values(provenienza)
  assert.deepEqual(origini.map(a => a.length), [12,12,10])
  assert.equal(new Set(origini.flat()).size, 34)
  const note = new Set([...piano.storico.famiglie, ...provenienza['AUTO-05']])
  assert.equal(note.size, 105)
  assert(origini.flat().every(f => note.has(f)))
  for (const fase of Object.values(JSON.parse(a4('aperture.json')).fasi))
    for (const r of [...fase.righe, ...fase.riserve]) radici.add(r.chiave)

  const libro = new Set(), giocate = new Set(), rianalisi = new Set(), fasi = {}
  let partite = 0, semimosse = 0, confronti = 0
  for (const [fase, {righe, riserve}] of Object.entries(piano.fasi)) {
    const chiavi = new Set()
    for (const r of [...righe, ...riserve]) {
      const b = new Chess()
      for (const m of r.mosse) applica(b, m, libro)
      assert.equal(b.fen(), r.fen)
      assert.equal(orbita(r.fen), r.chiave)
      chiavi.add(r.chiave)
      radici.add(r.chiave)
    }
    const giochi = JSON.parse(a5(fase + '/calendario.json')).partite
    assert(giochi.every(r => chiavi.has(orbita(r.fen))))
    const n = rigioca(a5, fase + '/', giochi, 32, giocate)
    fasi[fase] = {titolari:righe.length, riserve:riserve.length, partite:giochi.length, semimosse:n}
    partite += giochi.length
    semimosse += n
  }
  assert.equal(partite, 1204)
  for (let i=1; i<=6; i++) for (const k of i<=2 ? ['DR'] : ['D','R']) {
    const confronto = JSON.parse(a5('ciclo'+i+'/'+k+'/confronti.json.gz'))
    for (const r of confronto) {
      const chiave = orbita(r.fen)
      assert(libro.has(chiave) || giocate.has(chiave))
      rianalisi.add(chiave)
      assert.equal(r.figli.length, 2)
      for (const [j,f] of r.figli.entries()) figlio(rianalisi, r.fen, r.mosse[j], f)
      confronti++
    }
  }
  const auto05 = {fasi, partite, semimosse, confronti, libro:somma(libro),
    giocate:somma(giocate), rianalisi:somma(rianalisi)}
  for (const viste of [libro, giocate, rianalisi]) for (const k of viste) tutte.add(k)
  assert(radici.isSubsetOf(tutte))

  const blocchi = JSON.parse(a6('controlli.json.gz'))
  const studio = storieStudio()
  blocchi.push({nome:'studio', storie:studio})
  const analisi = new Set(), auto06 = {}
  for (const {nome, storie} of blocchi) {
    const righe = JSON.parse(a6(nome + '/giudizi.json.gz'))
    assert.equal(storie.length, righe.length)
    for (const [i,r] of righe.entries()) {
      assert.equal(r.id, storie[i].id)
      attraversa(analisi, storie[i].fen, r)
    }
    auto06[nome] = storie.length
  }
  assert.equal(Object.values(auto06).reduce((a,b) => a+b, 0), 8577)
  auto06.posizioni = somma(analisi)
  for (const k of analisi) tutte.add(k)

  const a7 = archivio('AUTO-07'), piano7 = JSON.parse(a7('aperture.json.gz'))
  const finoAdAuto06 = somma(tutte)
  assert.deepEqual(finoAdAuto06, piano7.controlli.storico.totale)
  const dati7 = Object.fromEntries(['studio','diagnosi','verifica'].map(k => [k, JSON.parse(a7(k+'.json.gz'))]))
  const sviluppo7 = sviluppo(dati7)
  assert.deepEqual(somma(sviluppo7.viste), piano7.controlli.storico.sviluppo)
  const libro7 = new Set(), giocate7 = new Set(), chiavi7 = new Set(), semi = {}
  assert.deepEqual([piano7.radici.length, piano7.riserve.length], [48,48])
  for (const r of [...piano7.radici, ...piano7.riserve]) {
    const b = new Chess()
    for (const m of r.mosse) applica(b, m, libro7)
    assert.equal(b.fen(), r.fen)
    assert.equal(r.chiave, orbita(b.fen()))
    assert(note.has(r.famiglia))
    chiavi7.add(r.chiave)
    radici.add(r.chiave)
  }
  assert.deepEqual(somma(chiavi7), piano7.controlli.radici)
  assert.equal(dati7.verifica.length, 1760)
  for (const seme of ['seme1','seme2','seme3']) {
    const attivo = JSON.parse(a7(seme + '/calendario-attivo.json'))
    const mosse = JSON.parse(a7(seme + '/mosse/giudizi.json.gz'))
    const osservate = new Set()
    assert.equal(mosse.length, dati7.verifica.length)
    for (const [i,r] of mosse.entries()) {
      const origine = dati7.verifica[i]
      assert.equal(r.id, origine.id)
      attraversa(osservate, origine.fen, r)
    }
    assert.deepEqual(somma(osservate), attivo.sviluppo)
    for (const k of osservate) tutte.add(k)
    const dir = seme + '/partite/'
    const giochi = JSON.parse(a7(dir + 'calendario.json'))
    assert.deepEqual([attivo.radici.length, giochi.length], [48,192])
    for (const r of giochi) {
      const linea = attivo.radici[r.apertura-1]
      assert(chiavi7.has(linea.chiave))
      assert.deepEqual([r.fen,r.mosse,r.famiglia], [linea.fen,linea.mosse,linea.famiglia])
    }
    const n = rigioca(a7, dir, giochi, 32, giocate7)
    semi[seme] = {partite:giochi.length, semimosse:n, verifica:attivo.sviluppo}
  }
  const auto07 = {semi, libro:somma(libro7), giocate:somma(giocate7), sviluppo:somma(sviluppo7.viste)}
  const comportamento = sviluppo({studio, diagnosi:[], verifica:[]})
  assert.equal(comportamento.famiglie.size, 8)
  assert(comportamento.famiglie.isSubsetOf(note))
  for (const gruppo of [libro7,giocate7,sviluppo7.viste,comportamento.viste])
    for (const k of gruppo) tutte.add(k)
  assert(radici.isSubsetOf(tutte))
  const escluseFinale = sviluppo7.famiglie.union(comportamento.famiglie)
  const riepilogo = {manifesti, finoAdAuto04:piano.storico.totale, auto05, auto06, finoAdAuto06, auto07,
    studio03:{storie:studio.length, posizioni:somma(comportamento.viste)}, totale:somma(tutte),
    radiciDalTorneo03:somma(radici), famiglieNote:note.size, escluseFinale:[...escluseFinale].sort()}
  return {tutte, radici, provenienza, note, studio:comportamento.famiglie, escluseFinale, riepilogo}
}

export function costruisci(indice, passato) {
  const radici = new Set(), prefissi = new Set([orbita(new Chess().fen())])
  const scarti = {}, origini = [...indice.values()].filter(r => r.san.length>=1 && r.san.length<=12)
  const perNome = Map.groupBy(origini, r => r.family)
  for (const righe of perNome.values()) righe.sort((a,b) => b.san.length-a.san.length)
  const contesto = {indice, ordina:frequenze(indice), storico:passato, radici, prefissi, scarti}
  const mescola = shuffler(seme)
  const fasi = {}, gruppi = {}, impossibilita = []
  const famiglieStudio = [...passato.studio].sort()
  const inedite = [...perNome.keys()].filter(f => !passato.note.has(f)).sort()
  assert.equal(famiglieStudio.length, 8)
  assert(passato.studio.isSubsetOf(passato.note))
  assert(passato.studio.isSubsetOf(passato.escluseFinale))

  function disponi(nome, scelte, inizio, giri) {
    const radici = [], riserve = []
    for (const {scorte} of scelte.values()) riserve.push(...scorte.slice(inizio,inizio+giri))
    const famiglie = [...scelte.keys()].sort()
    for (let i=inizio; i<inizio+giri; i++)
      for (const f of mescola(famiglie)) radici.push(scelte.get(f).attive[i])
    fasi[nome] = {radici, riserve}
  }

  const studio = new Map()
  for (const famiglia of famiglieStudio) {
    const linee = gruppo(perNome.get(famiglia) ?? [], 18, contesto)
    if (linee.length<18) {
      impossibilita.push({fase:'studio', famiglia, richieste:18, trovate:linee.length})
      continue
    }
    studio.set(famiglia, {attive:mescola(linee.slice(0,9)), scorte:linee.slice(9)})
  }
  for (let i=0; i<3; i++) disponi('gen'+(i+1), studio, 3*i, 3)

  const finale = new Map()
  for (const [fonte, elenco] of Object.entries(passato.provenienza)) {
    const candidati = [...elenco].sort(), usate = [], escluse = []
    gruppi[fonte] = {candidati, usate, escluse}
    for (const famiglia of candidati) {
      if (!passato.note.has(famiglia) || passato.escluseFinale.has(famiglia) || finale.has(famiglia)) {
        escluse.push({famiglia, motivo:'inedita, già inclusa o in sviluppo'})
        continue
      }
      const linee = gruppo(perNome.get(famiglia) ?? [], 4, contesto)
      if (linee.length<4) {
        escluse.push({famiglia, motivo:'linee insufficienti', trovate:linee.length})
        continue
      }
      usate.push(famiglia)
      finale.set(famiglia, {attive:mescola(linee.slice(0,2)), scorte:linee.slice(2)})
      if (usate.length===8) break
    }
    if (usate.length<8) impossibilita.push({fase:'finale', fonte, richieste:8, ammissibili:usate.length})
  }
  disponi('finale', finale, 0, 2)
  const titolari = new Set(), riserve = new Set()
  for (const fase of Object.values(fasi)) {
    for (const r of fase.radici) titolari.add(r.chiave)
    for (const r of fase.riserve) riserve.add(r.chiave)
  }
  assert.equal(radici.size, 18*studio.size + 4*finale.size)
  assert.deepEqual(titolari.union(riserve), radici)
  assert.equal(titolari.size, riserve.size)
  const intersezioni = {storico:radici.intersection(passato.tutte).size,
    famiglieSviluppo:new Set(finale.keys()).intersection(passato.escluseFinale).size,
    inedite:new Set(inedite).intersection(new Set([...studio.keys(), ...finale.keys()])).size,
    prefissi:radici.intersection(prefissi).size, precedentiSuPrefissi:passato.radici.intersection(prefissi).size,
    titolariRiserve:titolari.intersection(riserve).size}
  assert(Object.values(intersezioni).every(x => x===0))
  const controlli = {seme, catalogo:indice.size, storico:passato.riepilogo, famiglieStudio, gruppi,
    inedite, titolari:somma(titolari), riserve:somma(riserve), radici:somma(radici),
    prefissi:somma(prefissi), intersezioni, scarti, impossibilita}
  return {fasi, controlli}
}

export function genera() {
  const piano = costruisci(catalog(), storico())
  assert.equal(piano.controlli.inedite.length, 9)
  if (!piano.controlli.impossibilita.length) assert.equal(piano.controlli.radici.numero, 240)
  return piano
}

// Solo le continuazioni delle partite già giocate sono ignote al congelamento.
// Le radici e i prefissi di tutte le fasi, incluse le riserve, sono già separati.
export function scegli(piano, nomeFase, viste) {
  assert(viste instanceof Set)
  const {radici:iniziali, riserve} = piano.fasi[nomeFase]
  const usate = new Set(), sostituzioni = [], radici = []
  const impossibilita = piano.controlli.impossibilita.filter(r => r.fase==='studio' || nomeFase==='finale')
  for (let [i,r] of iniziali.entries()) {
    const {famiglia, chiave} = r
    if (viste.has(chiave)) {
      const j = riserve.findIndex(s => s.famiglia===famiglia && !viste.has(s.chiave) && !usate.has(s.chiave))
      if (j<0) {
        impossibilita.push({fase:nomeFase, apertura:i+1, famiglia, chiave, motivo:'riserve esaurite'})
        continue
      }
      r = riserve[j]
      sostituzioni.push({apertura:i+1, famiglia, riserva:j+1, prima:chiave, dopo:r.chiave})
    }
    assert.equal(orbita(r.fen), r.chiave)
    assert(!usate.has(r.chiave))
    usate.add(r.chiave)
    radici.push(r)
  }
  const intersezioni = usate.intersection(viste).size
  assert.equal(intersezioni, 0)
  return {radici:impossibilita.length ? [] : radici, sostituzioni, intersezioni, impossibilita,
    precedenti:somma(viste), riserveAttraversate:riserve.filter(r => viste.has(r.chiave)).length}
}
