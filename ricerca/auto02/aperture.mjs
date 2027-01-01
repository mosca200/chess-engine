// Costruzione in memoria dopo il congelamento del modello.
import assert from 'node:assert/strict'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { somma, storia } from './aperture-storico.mjs'

const seme = 53104
const numero = 192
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
  const tentativi = []
  for (let n = 16; n >= 8; n--) {
    if (ordine.length < n) {
      tentativi.push({ obiettivo: n, disponibili: ordine.length })
      continue
    }
    const radici = new Set(), prefissi = new Set([orbita(new Chess().fen())])
    const scarti = {}, escluse = [], usate = [], scelte = new Map()
    const mescola = shuffler(seme)
    for (const famiglia of ordine) {
      const quota = Math.floor(numero / n) + Number(scelte.size < numero % n)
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
      if (scelte.size === n) break
    }
    tentativi.push({ obiettivo: n, ammesse: scelte.size, escluse, scarti })
    if (scelte.size !== n) continue
    const nomi = [...scelte.keys()].sort(), calendario = []
    for (let i = 0; i < Math.ceil(numero / n); i++) {
      for (const f of mescola(nomi)) {
        const r = scelte.get(f)[i]
        if (!r) continue
        const id = calendario.length + 1
        calendario.push({ id, fase: 1, coppia: id, bianco: 'C', nero: 'C', ...r })
      }
    }
    assert.equal(calendario.length, numero)
    assert.equal(radici.size, numero)
    const intersezioni = { storico: radici.intersection(storico.tutte).size,
      prefissi: radici.intersection(prefissi).size,
      famiglie: new Set(nomi).intersection(storico.famiglie).size }
    assert(Object.values(intersezioni).every(x => x === 0))
    const separazione = { seme, storico: storico.riepilogo, catalogo: indice.size, tentativi, usate,
      radici: somma(radici), prefissi: somma(prefissi), intersezioni }
    return { calendario, separazione }
  }
  throw Error('Meno di otto famiglie ammissibili. ' + JSON.stringify(tentativi))
}

export function genera(extra = []) {
  return costruisci(catalog(), storia(extra))
}
