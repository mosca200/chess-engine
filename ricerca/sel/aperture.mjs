import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { family } from '../selezione/famiglie.mjs'
import { keys } from '../replica/simmetrie.mjs'

const seme = 53102
const percorso = nome => new URL('../runs/P03-01-SEL/' + nome, import.meta.url)
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const orbita = fen => keys(fen).orbit
const fonte = r => r.file + ':' + r.line
const somma = insieme => ({ numero: insieme.size, sha256: sha(JSON.stringify([...insieme].sort())) })

function esegui(b, uci) {
  const m = b.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  assert.equal(m.lan, uci)
  return m.san
}

// Per separare i dati servono solo storie e radici del pilota, mai esiti,
// tempi o punteggi. Non si carica il vecchio piano contro il nuovo mandato.
export function esclusioni() {
  const file = nome => readFileSync(new URL('../runs/P03-01/' + nome, import.meta.url))
  const manifesto = file('SHA256SUMS')
  assert.equal(sha(manifesto), '626185cfa5699e14b9f9bc0d1976c9cbda871a45e0351e99cc595c7d6f9239b1')
  const impronte = new Map(manifesto.toString().trimEnd().split('\n').map(s => s.split('  ').reverse()))
  function storico(nome) {
    const bytes = file(nome)
    assert.equal(sha(bytes), impronte.get(nome), nome)
    return bytes
  }
  const calendario = JSON.parse(storico('calendario.json'))
  const riserve = JSON.parse(storico('riserve.json'))
  assert.equal(calendario.length, 1000)
  assert.equal(riserve.length, 307)
  const famiglie = new Set(), libro = new Set([orbita(new Chess().fen())]), giocate = new Set()
  for (const r of [...calendario, ...riserve]) {
    famiglie.add(r.famiglia)
    const b = new Chess()
    for (const uci of r.mosse) {
      esegui(b, uci)
      libro.add(orbita(b.fen()))
    }
    assert.equal(b.fen(), r.fen)
  }
  assert.equal(famiglie.size, 35)
  let id = 0, mosse = 0
  for (let i = 1; i <= 1000; i += 40) {
    const bytes = storico('uci/' + String(i).padStart(4, '0') + '.jsonl.gz')
    const righe = gunzipSync(bytes).toString().trimEnd().split('\n')
    assert.equal(righe.length, 40)
    for (const riga of righe) {
      const g = JSON.parse(riga)
      assert.equal(g.id, ++id)
      assert.deepEqual(g.mosse, calendario[id - 1].mosse)
      const b = new Chess(g.fen)
      assert.equal(g.fen, calendario[id - 1].fen)
      let ply = g.mosse.length
      for (const risposta of g.replies) {
        assert.equal(risposta.ply, ++ply)
        esegui(b, risposta.move)
        giocate.add(orbita(b.fen()))
        mosse++
      }
      assert.equal(b.fen(), g.final)
    }
  }
  assert.deepEqual([id, mosse, giocate.size], [1000, 116487, 109688])
  return { famiglie, libro, giocate, id, mosse }
}

// Le continuazioni vengono dalla frequenza della SAN che risponde alla
// precedente nel catalogo sullo stesso colore. Le mosse mai osservate
// in tale coppia si ordinano per frequenza semplice, poi per ASCII.
function frequenze(indice) {
  const conti = new Map()
  for (const { san } of indice.values()) {
    for (let i = 0; i < san.length; i++) {
      const colore = i % 2, m = san[i]
      for (const k of [colore + ' ' + m, colore + ' ' + san[i - 1] + ' ' + m])
        conti.set(k, (conti.get(k) ?? 0) + 1)
    }
  }
  return (b, ultima) => {
    const colore = b.turn() === 'w' ? 0 : 1
    const semplice = m => conti.get(colore + ' ' + m) ?? 0
    const risposta = m => conti.get(colore + ' ' + ultima + ' ' + m) ?? 0
    return b.moves().sort().sort((x, y) => risposta(y) - risposta(x) || semplice(y) - semplice(x))
  }
}

function candidata(r, giro, frequenti) {
  assert.equal(family(r.name), r.family)
  const b = new Chess(), san = [], mosse = [], cammino = []
  function gioca(s) {
    const m = b.move(s, { strict: true })
    assert.equal(s, m.san)
    san.push(s)
    mosse.push(m.lan)
    cammino.push(orbita(b.fen()))
  }
  for (const s of r.san) gioca(s)
  // Una riga di almeno otto semimosse viene provata senza estensioni.
  // Le più corte raggiungono otto. Ogni giro varia la prima aggiunta.
  while (san.length < 8 && !b.isGameOver()) {
    const opzioni = frequenti(b, san.at(-1))
    const m = opzioni[san.length === r.san.length ? giro : 0]
    if (!m) return null
    gioca(m)
  }
  const chiave = cammino.pop()
  const linea = { famiglia: r.family, eco: r.eco, fonte: fonte(r), nome: r.name,
    aggiunte: mosse.slice(r.san.length), mosse, fen: b.fen(), chiave }
  return { linea, san, cammino, terminale: b.isGameOver(), legali: b.moves().length }
}

export function scarto({ linea, san, cammino, terminale, legali }, r, indice, storico, radici, prefissi) {
  const k = linea.chiave
  if (terminale) return 'terminale'
  if (legali < 2) return 'mossa unica'
  if (longest(indice, san) !== r) return 'prefisso di catalogo più lungo'
  if (storico.libro.has(k)) return 'libro o riserva P03-01'
  if (storico.giocate.has(k)) return 'continuazione P03-01'
  if (radici.has(k)) return 'radice equivalente'
  if (prefissi.has(k) || cammino.includes(k)) return 'radice già attraversata'
  if (cammino.some(p => radici.has(p))) return 'prefisso su radice selezionata'
}

export function generaCalendario(storia = esclusioni()) {
  const indice = catalog(), frequenti = frequenze(indice)
  const righe = [...indice.values()].filter(r =>
    !storia.famiglie.has(r.family) && r.san.length >= 4 && r.san.length <= 14)
  const perNome = Map.groupBy(righe, r => r.family)
  const famiglie = [...perNome.keys()].sort().sort((x, y) => perNome.get(y).length - perNome.get(x).length)
    .slice(0, 20).sort()
  const selezione = new Map(), scarti = [], conteggi = []
  const radici = new Set(), prefissi = new Set([orbita(new Chess().fen())])
  for (const famiglia of famiglie) {
    const scelte = [], fonti = perNome.get(famiglia).toSorted((x, y) => y.san.length - x.san.length)
    const da = scarti.length
    for (let giro = 0; giro < 16 && scelte.length < 16; giro++) {
      for (const r of fonti) {
        if (giro && r.san.length >= 8) continue
        const c = candidata(r, giro, frequenti)
        if (!c) continue
        const motivo = scarto(c, r, indice, storia, radici, prefissi)
        if (motivo) {
          scarti.push({ giro, motivo, ...c.linea })
          continue
        }
        scelte.push(c.linea)
        radici.add(c.linea.chiave)
        for (const p of c.cammino) prefissi.add(p)
        if (scelte.length === 16) break
      }
    }
    assert.equal(scelte.length, 16, famiglia)
    const distinte = new Set(scelte.map(r => r.fonte)).size
    const rami = new Set(scelte.map(r => r.mosse.slice(0, 8).join(' '))).size
    assert(distinte >= 2 && rami >= 2)
    conteggi.push({ famiglia, disponibili: fonti.length, fonti: distinte, rami,
      eco: [...new Set(scelte.map(r => r.eco))].sort(), estese: scelte.filter(r => r.aggiunte.length).length,
      scarti: scarti.length - da })
    selezione.set(famiglia, scelte)
  }
  // I sorteggi delle famiglie sono riproducibili dai soli nomi e dal seme.
  // Lo stesso generatore sceglie poi l’ordine interno a ciascuna famiglia.
  const mescola = shuffler(seme)
  const giri = Array.from({ length: 16 }, () => mescola(famiglie))
  for (const nome of famiglie) selezione.set(nome, mescola(selezione.get(nome)))
  const calendario = []
  for (const [i, ordine] of giri.entries()) {
    for (const famiglia of ordine) {
      const linea = selezione.get(famiglia)[i]
      const coppia = calendario.length / 2 + 1
      for (const [bianco, nero] of [['C', 'S'], ['S', 'C']]) {
        calendario.push({ id: calendario.length + 1, fase: 3, coppia, bianco, nero, ...linea })
      }
    }
  }
  assert.equal(radici.size, 320)
  const separazione = {
    seme, partite: calendario.length, coppie: radici.size, famiglie: conteggi,
    pilota: { famiglie: [...storia.famiglie].sort(), partite: storia.id, semimosse: storia.mosse,
      libro: somma(storia.libro), continuazioni: somma(storia.giocate), unione: somma(storia.libro.union(storia.giocate)) },
    radici: somma(radici), prefissi: somma(prefissi),
    intersezioni: { libro: radici.intersection(storia.libro).size, continuazioni: radici.intersection(storia.giocate).size,
      prefissi: radici.intersection(prefissi).size, famiglie: new Set(famiglie).intersection(storia.famiglie).size },
    scarti: Object.fromEntries([...Map.groupBy(scarti, r => r.motivo)].map(([k, v]) => [k, v.length]))
  }
  assert(Object.values(separazione.intersezioni).every(v => v === 0))
  return { calendario, scarti, separazione }
}

function documenti(crea) {
  const { calendario, scarti, separazione } = generaCalendario()
  const dati = {
    'calendario.json': '[\n' + calendario.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n]\n',
    'scarti.json.gz': JSON.stringify(scarti) + '\n',
    'separazione.json': JSON.stringify(separazione, null, 2) + '\n'
  }
  for (const [nome, testo] of Object.entries(dati)) {
    const file = percorso(nome), zip = nome.endsWith('.gz')
    if (crea) writeFileSync(file, zip ? gzipSync(testo) : testo, { flag: 'wx' })
    const dati = readFileSync(file)
    assert.equal((zip ? gunzipSync(dati) : dati).toString(), testo, nome)
  }
  return calendario
}

export const verificaCalendario = () => documenti(false)

if (import.meta.main) {
  const modo = process.argv[2]
  assert(process.argv.length === 3 && ['genera', 'verifica'].includes(modo))
  const calendario = documenti(modo === 'genera')
  console.log('P03-01-SEL', calendario.length, 'partite, 320 coppie, 20 famiglie, separazione verificata')
}
