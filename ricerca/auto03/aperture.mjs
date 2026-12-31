import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { sha } from '../pilota/archivio.mjs'
import { somma, storia } from '../auto02/aperture-storico.mjs'

const seme = 53105, famiglie = 12, quota = 4
const archivio = '22458fc463f933a93f0500e91af570b8436568f192c27738030d62e37b05a6a8'

// Regole e ordinamento delle estensioni di AUTO-02, con una quota nuova.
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

export function costruisci(indice, storico) {
  const ordina = frequenze(indice)
  const origini = [...indice.values()].filter(r =>
    !storico.famiglie.has(r.family) && r.san.length >= 1 && r.san.length <= 12)
  const perNome = Map.groupBy(origini, r => r.family)
  for (const righe of perNome.values()) righe.sort((a, b) => b.san.length - a.san.length)
  const ordine = [...perNome.keys()].sort().sort((x, y) => perNome.get(y).length - perNome.get(x).length)
  const radici = new Set(), prefissi = new Set([orbita(new Chess().fen())])
  const scarti = {}, escluse = [], usate = [], scelte = new Map()
  const mescola = shuffler(seme)
  for (const famiglia of ordine) {
    const righe = perNome.get(famiglia)
    const linee = gruppo(righe, quota, { indice, ordina, storico, radici, prefissi, scarti })
    if (linee.length < quota) {
      escluse.push({ famiglia, quota, trovate: linee.length })
      continue
    }
    const fonti = [...new Set(linee.map(r => r.fonte))].sort()
    usate.push({ famiglia, disponibili: righe.length, linee: linee.length, fonti: fonti.length,
      origini: fonti, eco: [...new Set(linee.map(r => r.eco))].sort(),
      secondeAggiunte: new Set(linee.map(r => r.aggiunte[1])).size })
    scelte.set(famiglia, mescola(linee))
    if (scelte.size === famiglie) break
  }
  assert.equal(scelte.size, famiglie, 'Meno di dodici famiglie ammissibili. ' + JSON.stringify(escluse))
  const nomi = [...scelte.keys()].sort(), calendario = [], aperture = []
  for (let i = 0; i < quota; i++) {
    for (const f of mescola(nomi)) {
      const r = { apertura: aperture.length + 1, ...scelte.get(f)[i] }
      aperture.push(r)
      for (const avversario of ['C', 'H']) {
        const coppia = calendario.length / 2 + 1
        for (const [bianco, nero] of [['A', avversario], [avversario, 'A']])
          calendario.push({ id: calendario.length + 1, fase: 1, coppia, bianco, nero, avversario, ...r })
      }
    }
  }
  assert.equal(calendario.length, 192)
  assert.equal(radici.size, 48)
  const intersezioni = { storico: radici.intersection(storico.tutte).size,
    prefissi: radici.intersection(prefissi).size,
    famiglie: new Set(nomi).intersection(storico.famiglie).size }
  assert(Object.values(intersezioni).every(x => x === 0))
  const separazione = { seme, storico: storico.riepilogo, catalogo: indice.size, scarti, escluse, usate,
    radici: somma(radici), prefissi: somma(prefissi), intersezioni }
  return { calendario, aperture, separazione }
}

// Includere anche i figli di mosse invariate. Nessun valore del giudice
// entra nel filtro. I seguiti esistono solo per i figli rianalizzati.
export function precedenti(righe, confronti) {
  assert.equal(righe.length, confronti.length)
  const viste = new Set()
  for (const [i, r] of righe.entries()) {
    const c = confronti[i]
    assert.equal(r.id, i + 1)
    assert.deepEqual([c.id, c.partita, c.ply], [r.id, r.partita, r.ply])
    viste.add(r.fen)
    const mosse = new Set([c.base.mossa, ...c.risultati.map(z => z.mossa)])
    assert.deepEqual(new Set(Object.keys(c.figli)), mosse.size > 1 ? mosse : new Set())
    for (const m of mosse) {
      const b = new Chess(r.fen)
      assert.equal(b.move(m).lan, m)
      viste.add(b.fen())
      const f = c.figli[m]
      if (!f) continue
      assert.equal(f.fen, b.fen())
      if (f.seguito) {
        assert.equal(b.move(f.risposta).lan, f.risposta)
        assert.equal(b.fen(), f.seguito)
        viste.add(f.seguito)
      }
    }
  }
  return viste
}

export function genera(extra = []) {
  const file = nome => readFileSync(new URL('../runs/AUTO-02/' + nome, import.meta.url))
  const indice = file('SHA256SUMS')
  assert.equal(sha(indice), archivio)
  const impronte = new Map(indice.toString().trimEnd().split('\n').map(s => s.split('  ').reverse()))
  function apri(nome) {
    const b = file(nome)
    assert.equal(sha(b), impronte.get(nome), nome)
    return JSON.parse(gunzipSync(b))
  }
  const { righe } = apri('sviluppo/campione.json.gz')
  assert.equal(righe.length, 3840)
  const vecchie = precedenti(righe, apri('sviluppo/confronti.json.gz'))
  const nuove = new Set(Array.from(extra, fen => new Chess(fen).fen()))
  const storico = storia(vecchie.union(nuove))
  storico.riepilogo.auto02 = { archivio, ...somma(new Set(Array.from(vecchie, orbita))) }
  storico.riepilogo.auto03 = somma(new Set(Array.from(nuove, orbita)))
  return costruisci(catalog(), storico)
}
