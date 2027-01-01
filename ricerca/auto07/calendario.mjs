import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { sha } from '../auto01/comune.mjs'
import { somma, rigioca } from '../auto02/aperture-storico.mjs'

const seme = 17061
const manifesti = {
  'AUTO-03': 'df25bebbbed508decb14c8cb00ed98fe68bad788bd58d6dded8b9a3e5c4d597f',
  'AUTO-04': '524d19500a66933a4e35bba3bbb80d15a02ceb15777b538937030484d583e41f',
  'AUTO-05': '6695d404756fff87afd257bc04480ea3bf1282b6aae77b4ed3d2e945edbdcda1',
  'AUTO-06': '9a1cf3639e94cef268d43adf13904f9b322d1b0e58c38cd94200944ab5276bb6'
}

// Le estensioni legali e i filtri di gruppo sono quelli di AUTO-05, con i controlli aggiuntivi sullo sviluppo.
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
    if (storico.sviluppo.has(k)) return 'sviluppo'
    if (c.cammino.some(p => storico.radici.has(p))) return 'prefisso su radice precedente'
    if (radici.has(k) || nuove.has(k)) return 'radice equivalente'
    if (prefissi.has(k) || interne.has(k) || c.cammino.includes(k)) return 'radice già attraversata'
    if (c.cammino.some(p => radici.has(p) || nuove.has(p))) return 'prefisso su radice selezionata'
    if (contesto.filtro.collisione(c.linea)) return 'figlio o risposta possibile in verifica'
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

function storico(dati) {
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
  blocchi.push({nome:'studio', storie:JSON.parse(a6('studio.json.gz'))})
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
  const {viste, famiglie} = sviluppo(dati)
  const riepilogo = {manifesti, finoAdAuto04:piano.storico.totale, auto05, auto06,
    totale:somma(tutte), radiciDalTorneo03:somma(radici), sviluppo:somma(viste),
    famiglieNote:note.size, escluseSviluppo:[...famiglie].sort()}
  return {tutte, radici, provenienza, famiglie, sviluppo:viste, riepilogo}
}

// Una radice dal catalogo ha al massimo 14 tratti, quindi conserva pedoni.
// Fra le simmetrie di replica/simmetrie restano il cambio di colori con
// inversione delle traverse e, senza arrocco, il riflesso delle colonne.
const celle = fen => fen.split(' ')[0].replaceAll('/', '').replace(/\d/g, n => '.'.repeat(+n))
function forme(fen) {
  const campi = fen.split(' '), b = celle(fen), forme = []
  assert(/[pP]/.test(b))
  for (const inverti of [false,true]) for (const specchio of campi[2]==='-' ? [false,true] : [false]) {
    const pezzi = []
    for (let i=0; i<64; i++) if (b[i]!=='.') {
      const bianco = (b[i]===b[i].toUpperCase()) !== inverti
      const p = bianco ? b[i].toUpperCase() : b[i].toLowerCase()
      pezzi.push({i:i^(inverti?56:0)^(specchio?7:0), p, lato:bianco?'w':'b'})
    }
    const turno = ((campi[1]==='w') !== inverti) ? 'w':'b'
    forme.push({pezzi, turno})
  }
  return forme
}

// In uno o due tratti ciascun lato può aggiungere al massimo un pezzo
// su una nuova casa, oppure re e torre insieme nell'arrocco. Una presa
// dell'avversario può togliere pezzi. Solo il rigioco legale può escludere
// la candidata, questo filtro necessario evita rigiocare linee impossibili.
function possibile({b, turno}, destinazione) {
  const due = turno===destinazione.turno
  let bianco='', nero=''
  for (const {i,p,lato} of destinazione.pezzi) if (b[i]!==p) {
    if (!due && lato!==turno) return false
    const nuovi = lato==='w' ? bianco+=p : nero+=p
    if (nuovi.length>1 && !['KR','RK','kr','rk'].includes(nuovi)) return false
  }
  return true
}

export function evitaVerifica(verifica) {
  const prepara = fen => ({fen, b:celle(fen), turno:fen.split(' ')[1]})
  const origini = verifica.map(r => ({...prepara(r.fen), id:r.id}))
  const controlli = {storie:origini.length, candidate:0, incroci:[]}
  const seguenti = r => r.dopo ??= new Chess(r.fen).moves({verbose:true})
    .map(m => ({...prepara(m.after), mossa:m.lan, chiave:orbita(m.after)}))
  function collisione(linea) {
    controlli.candidate++
    const mete = forme(linea.fen)
    for (const r of origini) {
      if (!mete.some(x => possibile(r,x))) continue
      for (const a of seguenti(r)) {
        const esatta = a.chiave===linea.chiave
        if (!esatta && !mete.some(x => x.turno!==a.turno && possibile(a,x))) continue
        const b = esatta ? null : seguenti(a).find(z => z.chiave===linea.chiave)
        if (!esatta && !b) continue
        controlli.incroci.push({chiave:linea.chiave, id:r.id,
          mosse:esatta ? [a.mossa] : [a.mossa,b.mossa]})
        return true
      }
    }
    return false
  }
  return {collisione, controlli}
}

export function costruisci(indice, passato, verifica) {
  const radici = new Set(), prefissi = new Set([orbita(new Chess().fen())])
  const scarti = {}, origini = [...indice.values()].filter(r => r.san.length>=1 && r.san.length<=12)
  const perNome = Map.groupBy(origini, r => r.family)
  for (const righe of perNome.values()) righe.sort((a,b) => b.san.length-a.san.length)
  const filtro = evitaVerifica(verifica)
  const contesto = {indice, ordina:frequenze(indice), storico:passato, radici, prefissi, scarti, filtro}
  const mescola = shuffler(seme)
  const scelte = new Map(), riserve = [], gruppi = {}, impossibilita = []
  for (const [fonte, elenco] of Object.entries(passato.provenienza)) {
    const candidati = [...elenco].sort(), usate = [], escluse = []
    gruppi[fonte] = {candidati, usate, escluse}
    for (const famiglia of candidati) {
      if (passato.famiglie.has(famiglia) || scelte.has(famiglia)) {
        escluse.push({famiglia, motivo:'già inclusa o in sviluppo'})
        continue
      }
      const righe = perNome.get(famiglia) ?? []
      const linee = gruppo(righe, 4, contesto)
      if (linee.length<4) {
        escluse.push({famiglia, motivo:'linee insufficienti', trovate:linee.length})
        continue
      }
      usate.push(famiglia)
      scelte.set(famiglia, mescola(linee.slice(0,2)))
      riserve.push(...linee.slice(2))
      if (usate.length===8) break
    }
    if (usate.length<8) impossibilita.push({fonte, richieste:8, ammissibili:usate.length})
  }
  const titolari = []
  for (const i of [0,1]) for (const f of mescola([...scelte.keys()].sort()))
    titolari.push(scelte.get(f)[i])
  assert.equal(radici.size, 4*scelte.size)
  const intersezioni = {storico:radici.intersection(passato.tutte).size,
    sviluppo:radici.intersection(passato.sviluppo).size,
    famiglieSviluppo:new Set(scelte.keys()).intersection(passato.famiglie).size,
    prefissi:radici.intersection(prefissi).size, precedentiSuPrefissi:passato.radici.intersection(prefissi).size}
  assert(Object.values(intersezioni).every(x => x===0))
  const controlli = {seme, catalogo:indice.size, storico:passato.riepilogo, gruppi,
    titolari:somma(new Set(titolari.map(r => r.chiave))), riserve:somma(new Set(riserve.map(r => r.chiave))),
    radici:somma(radici), prefissi:somma(prefissi), anticipazione:filtro.controlli,
    verifica:verifica.map(({id,fen}) => ({id,fen})),
    intersezioni, scarti, impossibilita}
  return {radici:titolari, riserve, controlli}
}

export function calendario(dati) {
  assert.equal(dati.verifica.length, 1760)
  return costruisci(catalog(), storico(dati), dati.verifica)
}

// Verifica effettiva per ogni seme. Nelle repliche si controllano le
// medesime radici già congelate, senza alcuna possibilità di sostituzione.
export function scegli(piano, righe, congelate) {
  const {verifica} = piano.controlli, viste = new Set()
  assert.equal(verifica.length, righe.length)
  for (const [i,r] of righe.entries()) {
    assert.equal(r.id, verifica[i].id)
    attraversa(viste, verifica[i].fen, r)
  }
  const iniziali = congelate ?? piano.radici
  assert.equal(iniziali.length, piano.radici.length)
  const usate = new Set(), sostituzioni = [], impossibilita = [...piano.controlli.impossibilita]
  const radici = []
  for (let [i,r] of iniziali.entries()) {
    const {famiglia, chiave} = r
    const base = piano.radici[i]
    assert.equal(famiglia, base.famiglia)
    assert.equal(orbita(r.fen), chiave)
    assert(chiave===base.chiave || piano.riserve.some(z => z.famiglia===famiglia && z.chiave===chiave))
    if (viste.has(chiave)) {
      const j = piano.riserve.findIndex(s => s.famiglia===famiglia && !viste.has(s.chiave) && !usate.has(s.chiave))
      if (congelate || j<0) {
        impossibilita.push({apertura:i+1, famiglia, chiave,
          motivo:congelate ? 'collisione su radice congelata' : 'riserve esaurite'})
        continue
      }
      r = piano.riserve[j]
      sostituzioni.push({apertura:i+1, famiglia, riserva:j+1, prima:chiave, dopo:r.chiave})
    }
    assert(!usate.has(r.chiave))
    usate.add(r.chiave)
    radici.push(r)
  }
  const intersezioni = usate.intersection(viste).size
  assert.equal(intersezioni, 0)
  return {radici:impossibilita.length ? [] : radici, sostituzioni, intersezioni, impossibilita,
    sviluppo:somma(viste), riserveAttraversate:piano.riserve.filter(r => viste.has(r.chiave)).length}
}
