// Calendari di AUTO-01. Solo le traiettorie contribuiscono alle esclusioni.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { historical } from '../esterno/storico.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { esclusioni } from '../sel/aperture.mjs'

const seme = 53103
const orbita = fen => keys(fen).orbit
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const somma = s => ({ numero: s.size, sha256: sha(JSON.stringify([...s].sort())) })
const percorso = nome => new URL('../runs/AUTO-01/' + nome + '.json', import.meta.url)
const leggi = nome => JSON.parse(readFileSync(percorso(nome)))
const fonti = righe => new Set(righe.map(r => r.fonte)).size
const righe = bytes => gunzipSync(bytes).toString().trimEnd().split('\n')
const manifesti = {
  'P04-05': '608bffd69f98a104cd8341e87096a86c4a01a5a4daa044c6e479a0b9ccc90ff1',
  'P03-01': '626185cfa5699e14b9f9bc0d1976c9cbda871a45e0351e99cc595c7d6f9239b1',
  'P03-01-SEL': '6275f10e32a0240f0326f924093a52ed56f668fe6b55e4f2cf5f5b5c00c820d8'
}

function archivio(id) {
  const file = nome => readFileSync(new URL('../runs/' + id + '/' + nome, import.meta.url))
  const indice = file('SHA256SUMS')
  assert.equal(sha(indice), manifesti[id])
  const impronte = new Map(indice.toString().trimEnd().split('\n').map(s => s.split('  ').reverse()))
  return nome => {
    const bytes = file(nome)
    assert.equal(sha(bytes), impronte.get(nome), nome)
    return bytes
  }
}

function gioca(b, uci) {
  const m = b.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  assert.equal(m.lan, uci)
}

function attraversa(libro, mosse, fen) {
  const b = new Chess()
  for (const m of mosse) {
    gioca(b, m)
    libro.add(orbita(b.fen()))
  }
  assert.equal(fen, b.fen())
}

// Non si leggono le valutazioni, le etichette o il risultato per decidere
// quali posizioni escludere. Sono comprese le posizioni terminali.
function prosegui(g, r, posizioni) {
  assert.equal(g.id, r.id)
  assert.deepEqual(g.mosse, r.mosse)
  assert.equal(g.fen, r.fen)
  const b = new Chess(g.fen)
  let ply = g.mosse.length
  assert(g.replies.length)
  for (const risposta of g.replies) {
    assert.equal(risposta.ply, ++ply)
    gioca(b, risposta.move)
    posizioni.add(orbita(b.fen()))
  }
  assert.equal(g.final, b.fen())
  return g.replies.length
}

function storia() {
  const { orbits: precedenti } = historical()
  const antecedenti = somma(precedenti)
  const esterno = archivio('P04-05')
  const aperture = JSON.parse(esterno('aperture.json'))
  assert.equal(aperture.length, 96)
  for (const r of aperture) attraversa(precedenti, r.moves, r.fen)
  const partite = new Set()
  let tratti = 0
  for (const s of righe(esterno('eventi.jsonl.gz'))) {
    const e = JSON.parse(s)
    if (e.event !== 'move') continue
    partite.add(e.game)
    tratti++
    assert(e.legal)
    precedenti.add(orbita(e.fen.split(' ')[3] === '-' ? e.fen : new Chess(e.fen).fen()))
  }
  assert.equal(partite.size, 192)
  const pilota = esclusioni()
  const formazione = new Set(JSON.parse(archivio('P03-01')('calendario.json'))
    .filter(r => r.fase === 1).map(r => r.famiglia))
  assert.equal(formazione.size, 10)
  const sel = archivio('P03-01-SEL')
  const calendario = JSON.parse(sel('calendario.json'))
  const libro = new Set(), giocate = new Set(), famiglie = new Set(pilota.famiglie)
  assert.equal(calendario.length, 640)
  for (const r of calendario) {
    famiglie.add(r.famiglia)
    attraversa(libro, r.mosse, r.fen)
  }
  assert.equal(famiglie.size, 55)
  let n = 0, mosse = 0
  for (let i = 1; i <= 250; i += 40) {
    const lotto = righe(sel('uci/' + String(i).padStart(4, '0') + '.jsonl.gz'))
    assert.equal(lotto.length, i === 241 ? 10 : 40)
    for (const s of lotto) mosse += prosegui(JSON.parse(s), calendario[n++], giocate)
  }
  assert.equal(n, 250)
  const tutte = precedenti.union(pilota.libro).union(pilota.giocate).union(libro).union(giocate)
  const riepilogo = {
    manifesti, antecedenti, finoAP0405: { trattiAggiunti: tratti, ...somma(precedenti) },
    pilota: { partite: pilota.id, semimosse: pilota.mosse, libro: somma(pilota.libro), giocate: somma(pilota.giocate) },
    selezione: { partite: n, semimosse: mosse, libro: somma(libro), giocate: somma(giocate) },
    totale: somma(tutte), famiglie: [...famiglie].sort(), formazione: [...formazione].sort()
  }
  return { tutte, famiglie, formazione, riepilogo }
}

// Stessa regola del generatore in sel/aperture.mjs per le estensioni.
// L'indice conta per colore al tratto, mai per esito o nome del motore.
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

function candidata(r, giro, frequenti) {
  const b = new Chess(), san = [], mosse = [], cammino = []
  function applica(s) {
    const m = b.move(s, { strict: true })
    assert.equal(m.san, s)
    mosse.push(m.lan)
    san.push(s)
    cammino.push(orbita(b.fen()))
  }
  for (const s of r.san) applica(s)
  while (san.length < 8 && !b.isGameOver()) {
    const m = frequenti(b, san.at(-1))[san.length === r.san.length ? giro : 0]
    if (!m) return null
    applica(m)
  }
  const chiave = cammino.pop()
  const linea = { famiglia: r.family, eco: r.eco, fonte: r.file + ':' + r.line, nome: r.name,
    aggiunte: mosse.slice(r.san.length), mosse, fen: b.fen(), chiave, riserva: null }
  return { linea, san, cammino, terminale: b.isGameOver(), legali: b.moves().length }
}

function calendario(linee, fase) {
  const risultato = [], candidato = fase === 1 ? 'G1' : 'G2'
  assert.equal(linee.length, 64)
  for (const [i, r] of linee.entries()) {
    for (const avversario of fase === 1 ? ['C'] : ['G1', 'C', 'R']) {
      for (const [bianco, nero] of [[candidato, avversario], [avversario, candidato]]) {
        const id = (fase === 1 ? 1 : 129) + risultato.length
        risultato.push({ id, fase, coppia: i + 1, bianco, nero, avversario, ...r })
      }
    }
  }
  return risultato
}

function genera() {
  const storico = storia(), indice = catalog(), frequenti = frequenze(indice)
  const origini = [...indice.values()].filter(r => r.san.length >= 4 && r.san.length <= 14)
  const perNome = Map.groupBy(origini, r => r.family)
  const ordine = [...perNome.keys()].sort().sort((x, y) => perNome.get(y).length - perNome.get(x).length)
  const radici = new Set(), prefissi = new Set([orbita(new Chess().fen())])
  const mescola = shuffler(seme)
  const scarti = {}, escluse = [], usate = [], riserve = []

  function prova(famiglia, n) {
    const scelte = [], interne = new Set(), nuove = new Set()
    const righe = perNome.get(famiglia).toSorted((x, y) => y.san.length - x.san.length)
    function scarto(c, r) {
      const k = c.linea.chiave
      if (c.terminale || c.legali < 2) return 'terminale o mossa unica'
      if (longest(indice, c.san) !== r) return 'prefisso di catalogo più lungo'
      if (storico.tutte.has(k)) return 'storica'
      if (radici.has(k) || nuove.has(k)) return 'radice equivalente'
      if (prefissi.has(k) || interne.has(k) || c.cammino.includes(k)) return 'radice già attraversata'
      if (c.cammino.some(p => radici.has(p) || nuove.has(p))) return 'prefisso su radice selezionata'
    }
    for (let giro = 0; giro < 16 && scelte.length < n; giro++) {
      for (const r of righe) {
        if (giro && r.san.length >= 8) continue
        const c = candidata(r, giro, frequenti)
        if (!c) continue
        const motivo = scarto(c, r)
        if (motivo) {
          scarti[motivo] = (scarti[motivo] ?? 0) + 1
          continue
        }
        scelte.push(c.linea)
        nuove.add(c.linea.chiave)
        for (const p of c.cammino) interne.add(p)
        if (scelte.length === n) break
      }
    }
    if (scelte.length < n || fonti(scelte) < 2) {
      escluse.push({ famiglia, linee: scelte.length, fonti: fonti(scelte) })
      return
    }
    for (const p of nuove) radici.add(p)
    for (const p of interne) prefissi.add(p)
    return scelte
  }

  function estrai(fase) {
    const sviluppo = fase === 1, giri = sviluppo ? 8 : 4
    const scelte = new Map()
    for (const famiglia of ordine) {
      if (sviluppo ? !storico.formazione.has(famiglia) : storico.famiglie.has(famiglia)) continue
      const pool = prova(famiglia, 8)
      if (!pool) continue
      // Prima una linea per fonte, poi una seconda e così via.
      // L'ordine di ammissione rompe le parità e fissa anche le riserve.
      const occorrenze = new Map(), turno = new Map()
      for (const r of pool) {
        const n = occorrenze.get(r.fonte) ?? 0
        turno.set(r, n)
        occorrenze.set(r.fonte, n + 1)
      }
      pool.sort((a, b) => turno.get(a) - turno.get(b))
      const prime = pool.slice(0, giri)
      assert(fonti(prime) >= 2)
      scelte.set(famiglia, mescola(prime))
      usate.push({ fase, famiglia, disponibili: perNome.get(famiglia).length, linee: giri, fonti: fonti(prime),
        estese: prime.filter(r => r.aggiunte.length).length, eco: [...new Set(prime.map(r => r.eco))].sort() })
      for (const r of pool.slice(giri)) riserve.push({ ...r, riserva: riserve.length + 1 })
      if (scelte.size * giri === 64) break
    }
    assert.equal(scelte.size * giri, 64, JSON.stringify(escluse))
    const famiglie = [...scelte.keys()].sort(), linee = []
    for (let i = 0; i < giri; i++) {
      for (const f of mescola(famiglie)) linee.push(scelte.get(f)[i])
    }
    return calendario(linee, fase)
  }
  const sviluppo = estrai(1), finali = estrai(2)
  assert.equal(radici.size, 192)
  const intersezioni = { storico: radici.intersection(storico.tutte).size,
    prefissi: radici.intersection(prefissi).size,
    famiglie: new Set(finali.map(r => r.famiglia)).intersection(storico.famiglie).size }
  assert(Object.values(intersezioni).every(n => !n))
  const separazione = { seme, storico: storico.riepilogo, catalogo: indice.size, usate,
    escluse, scarti, radici: somma(radici), prefissi: somma(prefissi), intersezioni }
  return { sviluppo, finali, riserve, separazione }
}

export const sviluppo = () => leggi('sviluppo')

// Sostituzione simultanea per i tre confronti, mai in base a risultati.
export function sostituisci(piano, riserve, incontrate) {
  const partite = [], sostituzioni = [], usate = new Set()
  assert.equal(piano.length, 384)
  assert.equal(riserve.length, 64)
  for (let i = 0; i < piano.length; i += 6) {
    const sei = piano.slice(i, i + 6), { chiave, famiglia } = sei[0]
    for (const [j, r] of sei.entries()) {
      const altro = ['G1', 'C', 'R'][Math.floor(j / 2)]
      assert.deepEqual(r, { ...sei[0], id: 129 + i + j, fase: 2, coppia: i / 6 + 1,
        avversario: altro, bianco: j % 2 ? altro : 'G2', nero: j % 2 ? 'G2' : altro, riserva: null })
    }
    let scelta = sei[0]
    if (incontrate.has(chiave)) {
      scelta = riserve.find(r => r.famiglia === famiglia && !incontrate.has(r.chiave) && !usate.has(r.chiave))
      assert(scelta, 'Riserve esaurite per ' + famiglia + ' alla coppia ' + sei[0].coppia)
      sostituzioni.push({ famiglia, coppia: sei[0].coppia, id: sei.map(r => r.id),
        originale: chiave, riserva: scelta.riserva, chiave: scelta.chiave })
      for (const r of sei) partite.push({ ...r, ...scelta })
    } else partite.push(...sei)
    assert(!usate.has(scelta.chiave))
    usate.add(scelta.chiave)
  }
  assert.equal(usate.size, 64)
  assert.equal(usate.intersection(incontrate).size, 0)
  return { calendario: partite, sostituzioni, usate }
}

export function finali(partiteSviluppo, fenRianalisi) {
  const avvio = sviluppo(), piano = leggi('finali'), riserve = leggi('riserve')
  assert.equal(partiteSviluppo.length, 128)
  const libro = new Set([orbita(new Chess().fen())]), giocate = new Set(), analisi = new Set()
  let mosse = 0
  for (const [i, g] of partiteSviluppo.entries()) {
    attraversa(libro, avvio[i].mosse, avvio[i].fen)
    mosse += prosegui(g, avvio[i], giocate)
  }
  for (const fen of fenRianalisi) analisi.add(orbita(new Chess(fen).fen()))
  assert(analisi.size >= 256, 'Rianalisi mancante o incompleta')
  const incontrate = libro.union(giocate).union(analisi)
  const { calendario, sostituzioni, usate } = sostituisci(piano, riserve, incontrate)
  const famiglie = new Set(calendario.map(r => r.famiglia))
  const escluse = new Set([...leggi('separazione').storico.famiglie, ...avvio.map(r => r.famiglia)])
  const intersezioni = { libro: usate.intersection(libro).size, giocate: usate.intersection(giocate).size,
    rianalisi: usate.intersection(analisi).size, famiglie: famiglie.intersection(escluse).size }
  assert.equal(famiglie.size, 16)
  assert(Object.values(intersezioni).every(n => !n))
  const separazione = { sviluppo: { partite: avvio.length, semimosse: mosse,
    libro: somma(libro), giocate: somma(giocate) }, rianalisi: somma(analisi),
    incontrate: somma(incontrate), sostituzioni, radici: somma(usate), intersezioni }
  return { calendario, separazione }
}

function documenti(crea) {
  const dati = genera()
  for (const [nome, v] of Object.entries(dati)) {
    const testo = Array.isArray(v)
      ? '[\n' + v.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n]\n'
      : JSON.stringify(v, null, 2) + '\n'
    if (crea) writeFileSync(percorso(nome), testo, { flag: 'wx' })
    assert.equal(readFileSync(percorso(nome), 'utf8'), testo, nome)
  }
  return dati
}

export const verificaCalendario = () => documenti(false)

if (import.meta.main) {
  const modo = process.argv[2]
  assert(process.argv.length === 3 && ['genera', 'verifica'].includes(modo))
  const dati = documenti(modo === 'genera')
  console.log('AUTO-01', dati.sviluppo.length, 'sviluppo,', dati.finali.length,
    'finali,', dati.riserve.length, 'riserve, separazione verificata')
}
