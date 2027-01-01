import assert from 'node:assert/strict'
import { join, relative, resolve, isAbsolute, sep } from 'node:path'
import { readFileSync, realpathSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { sha } from '../auto01/comune.mjs'
import { somma, rigioca } from '../auto02/aperture-storico.mjs'
import { storieStudio } from '../auto08/aperture.mjs'
import { rigiocaFase } from '../auto09/aperture.mjs'
import { costruisci as seleziona, rigiocaTorneo as rigioca09 } from '../auto10/aperture.mjs'
import { programma as programma10 } from '../auto10/calendario.mjs'
import { root } from '../pilota/archivio.mjs'

const seme = 22061
const manifesto10 = 'a38eba9f2135d154477b6a3340ed56c80c36ac47090d291223b0455a17a1f5cc'
const manifesto11 = '326007b0d75d8785f221b08200e352346717bfcabefc053ccc14460e9fad41cd'
const orbita = fen => keys(fen).orbit
const manifesto09 = 'dd2619c65d0ff0a2664d88d328a27185de9f44a36bcf43e4f9ced58c82dba7c1'
const manifesto08 = '8b5526c7d6b8f05799f4353710ba0825ac8ab3a65442835ef240698b3f5d1100'
const manifesti = {
  'AUTO-03': 'df25bebbbed508decb14c8cb00ed98fe68bad788bd58d6dded8b9a3e5c4d597f',
  'AUTO-04': '524d19500a66933a4e35bba3bbb80d15a02ceb15777b538937030484d583e41f',
  'AUTO-05': '6695d404756fff87afd257bc04480ea3bf1282b6aae77b4ed3d2e945edbdcda1',
  'AUTO-06': '9a1cf3639e94cef268d43adf13904f9b322d1b0e58c38cd94200944ab5276bb6',
  'AUTO-07': '6ca07f6cc453a7c529e7c8847f8b281d72453ee56e7f156926c6cb45c5ab696e'
}

// AUTO-10 non esporta l'indice storico. Ne riprendiamo la ricostruzione
// e confrontiamo il riepilogo integrale con i controlli congelati a ogni fase.
const attesi = {...manifesti,'AUTO-08':manifesto08,'AUTO-09':manifesto09,'AUTO-10':manifesto10,'AUTO-11':manifesto11}

function archivio(id) {
  const file = nome => readFileSync(new URL('../runs/' + id + '/' + nome, import.meta.url))
  const indice = file('SHA256SUMS')
  assert.equal(sha(indice), attesi[id])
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

function finoAdAuto07() {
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

function finoAdAuto08() {
  const passato = finoAdAuto07()
  const {tutte, radici, riepilogo, note, studio, escluseFinale} = passato
  const leggi = archivio('AUTO-08')
  const piano = JSON.parse(leggi('aperture.json.gz'))
  const {controlli} = piano
  assert.deepEqual(controlli, JSON.parse(leggi('controlli.json')))
  assert.deepEqual(controlli.storico, riepilogo)
  assert.deepEqual(controlli.impossibilita, [])
  assert.deepEqual(controlli.famiglieStudio, [...studio].sort())
  const titolari = new Set(), riserve = new Set(), prefissi = new Set([orbita(new Chess().fen())])
  const viste = new Set(), fasi = {}
  const attese = {gen1:[24,240,27219], gen2:[24,432,53525], gen3:[24,480,53640], finale:[48,384,45811]}
  assert.deepEqual(Object.keys(piano.fasi), Object.keys(attese))
  for (const [nome,[n,partite,semimosse]] of Object.entries(attese)) {
    const fase = piano.fasi[nome]
    for (const [linee,indice] of [[fase.radici,titolari],[fase.riserve,riserve]]) {
      assert.equal(linee.length, n)
      for (const r of linee) {
        assert(note.has(r.famiglia))
        assert(nome==='finale' ? !escluseFinale.has(r.famiglia) : studio.has(r.famiglia))
        const b = new Chess()
        for (const m of r.mosse.slice(0,-1)) applica(b, m, prefissi)
        applica(b, r.mosse.at(-1), indice)
        assert.equal(b.fen(), r.fen)
        assert.equal(orbita(b.fen()), r.chiave)
      }
    }
    const fase8 = rigiocaFase(piano, nome, leggi, viste)
    assert.deepEqual([fase8.partite,fase8.semimosse], [partite,semimosse])
    fasi[nome] = fase8
  }
  const unite = titolari.union(riserve)
  assert.equal(unite.size, 240)
  for (const [nome,s] of Object.entries({titolari,riserve,radici:unite,prefissi}))
    assert.deepEqual(somma(s), controlli[nome])
  assert(unite.isDisjointFrom(tutte) && unite.isDisjointFrom(prefissi))
  assert(radici.isDisjointFrom(prefissi))
  for (const k of unite) radici.add(k)
  for (const insieme of [unite,prefissi,viste]) for (const k of insieme) tutte.add(k)
  assert(radici.isSubsetOf(tutte))
  const auto08 = {fasi, titolari:somma(titolari), riserve:somma(riserve), prefissi:somma(prefissi),
    attiveEContinuazioni:somma(viste)}
  passato.riepilogo = {...riepilogo, manifesti:{...manifesti,'AUTO-08':manifesto08},
    finoAdAuto07:riepilogo.totale, auto08, totale:somma(tutte), radiciDalTorneo03:somma(radici)}
  passato.inedite = controlli.inedite
  return passato
}

function finoAdAuto09() {
  const passato = finoAdAuto08()
  const {tutte, radici, riepilogo} = passato
  const leggi = archivio('AUTO-09')
  const piano = JSON.parse(leggi('aperture.json.gz'))
  const auto09 = rigioca09(piano, leggi, passato)
  assert.deepEqual([auto09.partite, auto09.semimosse], [1728,190260])
  assert.equal(radici.size, riepilogo.radiciDalTorneo03.numero + 288)
  passato.riepilogo = {...riepilogo, manifesti:{...riepilogo.manifesti,'AUTO-09':manifesto09},
    finoAdAuto08:riepilogo.totale, auto09, totale:somma(tutte), radiciDalTorneo03:somma(radici)}
  return passato
}

// Le sole posizioni entrano nell'indice. I risultati, i costi e le
// decisioni dei giocatori non partecipano alla scelta delle aperture.
export function rigiocaTorneo(piano, leggi, passato) {
  const {tutte, radici} = passato
  const {controlli} = piano
  assert.deepEqual(controlli, JSON.parse(leggi('controlli.json')))
  assert.equal(controlli.seme, 20061)
  assert.deepEqual(controlli.storico, passato.riepilogo)
  assert.deepEqual(controlli.famiglieStudio, [...passato.studio].sort())
  assert.deepEqual(controlli.inedite, passato.inedite)
  assert.deepEqual(piano.impossibilita, [])
  assert.deepEqual(controlli.impossibilita, [])
  const titolari = new Set(), riserve = new Set(), prefissi = new Set([orbita(new Chess().fen())])
  for (const [linee, insieme] of [[piano.radici,titolari],[piano.riserve,riserve]]) {
    assert.equal(linee.length, 144)
    for (const r of linee) {
      assert(passato.note.has(r.famiglia) && !passato.escluseFinale.has(r.famiglia))
      const b = new Chess()
      for (const m of r.mosse.slice(0,-1)) applica(b, m, prefissi)
      applica(b, r.mosse.at(-1), insieme)
      assert.equal(b.fen(), r.fen)
      assert.equal(orbita(b.fen()), r.chiave)
    }
  }
  const unite = titolari.union(riserve)
  assert.equal(unite.size, 288)
  for (const [nome,s] of Object.entries({titolari,riserve,radici:unite,prefissi}))
    assert.deepEqual(somma(s), controlli[nome])
  assert(unite.isDisjointFrom(tutte) && unite.isDisjointFrom(prefissi))
  assert(radici.isDisjointFrom(prefissi))

  const calendario = JSON.parse(leggi('calendario.json'))
  assert.deepEqual(calendario, programma10(piano.radici))
  const continuazioni = new Set()
  const semimosse = rigioca(leggi, '', calendario, 32, continuazioni)
  for (const k of unite) radici.add(k)
  for (const insieme of [unite,prefissi,continuazioni]) for (const k of insieme) tutte.add(k)
  assert(radici.isSubsetOf(tutte))
  return {partite:calendario.length, semimosse, titolari:somma(titolari),
    riserve:somma(riserve), prefissi:somma(prefissi), continuazioni:somma(continuazioni)}
}

// Le generazioni di sviluppo usavano altre regole per le esclusioni.
// Si conserva l'unione con lo storico, incluse le eventuali ripetizioni.
export function rigiocaSviluppo(piano, leggi, passato) {
  const {generazioni, controlli} = piano
  assert.deepEqual(generazioni.map(g => g.generazione), [1,2,3])
  assert.deepEqual(controlli.famiglieStudio, [...passato.studio].sort())
  assert.deepEqual(controlli.inedite, passato.inedite)
  const titolari = new Set(), riserve = new Set(), prefissi = new Set()
  const continuazioni = new Set(), fasi = {}
  let partite = 0, semimosse = 0
  for (const {generazione, radici, riserve:scorte} of generazioni) {
    for (const [elenco, insieme] of [[radici,titolari],[scorte,riserve]]) {
      assert.equal(elenco.length, 16)
      for (const i of [0,8])
        assert.deepEqual(elenco.slice(i,i+8).map(r => r.famiglia).sort(), controlli.famiglieStudio)
      for (const r of elenco) {
        const b = new Chess()
        for (const m of r.mosse.slice(0,-1)) applica(b, m, prefissi)
        applica(b, r.mosse.at(-1), insieme)
        assert.equal(b.fen(), r.fen)
        assert.equal(orbita(b.fen()), r.chiave)
      }
    }
    const fase = 'G' + generazione, dir = fase + '/'
    const calendario = JSON.parse(leggi(dir + 'calendario.json'))
    const sorgenti = new Set(calendario.map(r => r.chi))
    assert(sorgenti.size > 0)
    assert.equal(calendario.length, sorgenti.size * 64)
    let id = 0
    for (const chi of sorgenti) for (const avversario of ['A','C'])
      for (const [bianco,nero] of [[chi,avversario],[avversario,chi]])
        for (const [i,{famiglia,mosse,fen}] of radici.entries()) {
          const r = calendario[id++]
          assert.deepEqual(r, {id,fase,generazione,apertura:i+1,famiglia,mosse,fen,chi,avversario,bianco,nero})
        }
    const n = rigioca(leggi, dir, calendario, 32, continuazioni)
    fasi[fase] = {partite:calendario.length, semimosse:n}
    partite += calendario.length
    semimosse += n
  }
  const unite = titolari.union(riserve)
  assert.equal(unite.size, 96)
  assert(unite.isDisjointFrom(prefissi))
  for (const [nome,s] of Object.entries({titolari,riserve,prefissi}))
    assert.deepEqual(somma(s), controlli[nome])
  for (const k of unite) passato.radici.add(k)
  for (const insieme of [unite,prefissi,continuazioni]) for (const k of insieme) passato.tutte.add(k)
  assert(passato.radici.isSubsetOf(passato.tutte))
  return {partite, semimosse, fasi, titolari:somma(titolari),
    riserve:somma(riserve), prefissi:somma(prefissi), continuazioni:somma(continuazioni)}
}

// Anche le posizioni incontrate nella selezione di un futuro manifesto
// vanno escluse. Si registrano soltanto nomi relativi e impronte.
function ulteriore(cartella, passato) {
  const impronte = {}
  function leggi(nome) {
    const file = realpathSync.native(join(cartella, nome)), rel = relative(cartella, file)
    assert(rel && !isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep))
    const b = readFileSync(file)
    impronte[nome] = sha(b)
    return nome.endsWith('.gz') ? gunzipSync(b).toString() : b.toString()
  }
  const r = rigiocaSviluppo(JSON.parse(leggi('aperture.json')), leggi, passato)
  return {...r, sha256:sha(JSON.stringify(impronte))}
}

function storico(cartella) {
  const passato = finoAdAuto09()
  const {tutte, radici, riepilogo} = passato
  const a10 = archivio('AUTO-10')
  const auto10 = rigiocaTorneo(JSON.parse(a10('aperture.json.gz')), a10, passato)
  assert.deepEqual([auto10.partite,auto10.semimosse], [1440,163714])
  assert.equal(radici.size, riepilogo.radiciDalTorneo03.numero + 288)
  const finoAdAuto10 = somma(tutte)
  const a11 = archivio('AUTO-11')
  const piano = JSON.parse(a11('aperture.json'))
  assert.equal(piano.controlli.seme, 21061)
  const auto11 = rigiocaSviluppo(piano, a11, passato)
  assert.deepEqual([auto11.partite,auto11.semimosse], [1472,159180])
  const base = {...riepilogo, manifesti:{...riepilogo.manifesti,'AUTO-10':manifesto10,'AUTO-11':manifesto11},
    finoAdAuto09:riepilogo.totale, auto10, finoAdAuto10, auto11}
  if (cartella) {
    const dir = realpathSync.native(resolve(cartella))
    if (relative(realpathSync.native(join(root, 'runs/AUTO-11')), dir)) {
      base.finoAdAuto11 = somma(tutte)
      base.ulteriore = ulteriore(dir, passato)
    }
  }
  passato.riepilogo = {...base, totale:somma(tutte), radiciDalTorneo03:somma(radici)}
  return passato
}

// La selezione di AUTO-10 dipende solo da catalogo ed esclusioni. Il seme
// interviene dopo l'accettazione. Ripristiniamo quell'ordine per applicare
// il seme di AUTO-12 alle sei titolari e ai sei giri di famiglie.
export function costruisci(indice, passato) {
  const {radici, riserve, controlli, impossibilita} = seleziona(indice, passato)
  controlli.seme = seme
  if (impossibilita.length) return {radici, riserve, controlli, impossibilita}
  const ordine = new Map([...indice.values()].sort((a,b) => b.san.length-a.san.length)
    .map((r,i) => [r.file + ':' + r.line, i]))
  assert.equal(ordine.size, indice.size)
  const sommaIndici = r => r.indici[0] + r.indici[1]
  function accettazione(a,b) {
    return sommaIndici(a)-sommaIndici(b) || a.indici[0]-b.indici[0] || ordine.get(a.fonte)-ordine.get(b.fonte)
  }
  const gruppi = Map.groupBy(radici, r => r.famiglia)
  const famiglie = Object.values(controlli.gruppi).flatMap(g => g.usate)
  const mescola = shuffler(seme)
  for (const f of famiglie) {
    const linee = gruppi.get(f)
    assert.equal(linee.length, 6)
    assert(linee.every(r => ordine.has(r.fonte)))
    gruppi.set(f, mescola(linee.sort(accettazione)))
  }
  const nuove = []
  famiglie.sort()
  for (let giro=0; giro<6; giro++)
    for (const f of mescola(famiglie)) nuove.push(gruppi.get(f)[giro])
  assert.deepEqual(somma(new Set(nuove.map(r => r.chiave))), controlli.titolari)
  for (let i=0; i<6; i++)
    assert.deepEqual(nuove.slice(24*i,24*i+24).map(r => r.famiglia).sort(), famiglie)
  controlli.comuni = somma(new Set(nuove.slice(0,96).map(r => r.chiave)))
  controlli.extra = somma(new Set(nuove.slice(96).map(r => r.chiave)))
  assert.deepEqual([controlli.comuni.numero,controlli.extra.numero], [96,48])
  return {radici:nuove, riserve, controlli, impossibilita}
}

export function genera(cartella) {
  return costruisci(catalog(), storico(cartella))
}
