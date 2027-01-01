// Le sole posizioni incontrate, senza selezione su valutazioni o esiti.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Chess } from '../qualita/base.mjs'
import { historical } from '../esterno/storico.mjs'
import { esclusioni } from '../sel/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'

const sha = x => createHash('sha256').update(x).digest('hex')
export const somma = s => ({ numero: s.size, sha256: sha(JSON.stringify([...s].sort())) })
const orbita = fen => keys(fen).orbit
const manifesti = {
  'P04-05': '608bffd69f98a104cd8341e87096a86c4a01a5a4daa044c6e479a0b9ccc90ff1',
  'P03-01-SEL': '6275f10e32a0240f0326f924093a52ed56f668fe6b55e4f2cf5f5b5c00c820d8',
  'AUTO-01': 'd9f3b509db5334c263e200a42807cfa32c8c25984742afa3b4eac7012d8e27ee'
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

function gioca(b, m) {
  assert.equal(b.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }).lan, m)
  return orbita(b.fen())
}

function attraversa(insieme, r) {
  const b = new Chess()
  for (const m of r.mosse ?? r.moves) insieme.add(gioca(b, m))
  assert.equal(b.fen(), r.fen)
}

export function rigioca(leggi, dir, calendario, lotto, posizioni) {
  let n = 0, semimosse = 0
  while (n < calendario.length) {
    const id = String(calendario[n].id).padStart(4, '0')
    const righe = leggi(dir + 'uci/' + id + '.jsonl.gz').trimEnd().split('\n')
    assert.equal(righe.length, Math.min(lotto, calendario.length - n))
    for (const riga of righe) {
      const g = JSON.parse(riga), r = calendario[n++]
      assert.deepEqual([g.id, g.fen, g.mosse], [r.id, r.fen, r.mosse])
      const b = new Chess(g.fen)
      let ply = g.mosse.length
      for (const q of g.replies) {
        assert.equal(q.ply, ++ply)
        posizioni.add(gioca(b, q.move))
        semimosse++
      }
      assert.equal(g.final, b.fen())
    }
  }
  return semimosse
}

function primaDiAuto01(atteso) {
  const { orbits } = historical()
  const esterno = archivio('P04-05')
  for (const r of JSON.parse(esterno('aperture.json'))) attraversa(orbits, r)
  for (const s of esterno('eventi.jsonl.gz').trimEnd().split('\n')) {
    const e = JSON.parse(s)
    if (e.event !== 'move') continue
    assert(e.legal)
    orbits.add(orbita(e.fen.split(' ')[3] === '-' ? e.fen : new Chess(e.fen).fen()))
  }
  const { famiglie, libro, giocate } = esclusioni()
  const tutte = orbits.union(libro).union(giocate)
  const sel = archivio('P03-01-SEL')
  const piano = JSON.parse(sel('calendario.json'))
  for (const r of piano) {
    famiglie.add(r.famiglia)
    attraversa(tutte, r)
  }
  assert.equal(rigioca(sel, '', piano.slice(0, 250), 40, tutte), 30456)
  assert.deepEqual([...famiglie].sort(), atteso.famiglie)
  assert.deepEqual(somma(tutte), atteso.totale)
  return { tutte, famiglie }
}

// Include i figli, le risposte e la mossa osservata dopo l'aggiornamento.
// Il digest deve coincidere con il controllo prefinale del ramo AUTO-01.
export function analisi(leggi) {
  const id = r => r.id + '/' + r.ply
  const radici = new Map(JSON.parse(leggi('radici.json.gz')).map(r => [id(r), r.fen]))
  const normalizza = fen => orbita(new Chess(fen).fen())
  const viste = new Set([...radici.values()].map(normalizza))
  for (const r of JSON.parse(leggi('confronti.json'))) {
    for (const c of [r.giocata, r.rivale]) {
      viste.add(normalizza(c.fen))
      if (c.seguito) viste.add(normalizza(c.seguito))
    }
  }
  for (const r of JSON.parse(leggi('cambi.json'))) {
    assert(radici.has(id(r)))
    viste.add(gioca(new Chess(radici.get(id(r))), r.G2))
  }
  assert.deepEqual(somma(viste), JSON.parse(leggi('controllo-finale.json')).rianalisi)
  return viste
}

export function storia(extra) {
  const leggi = archivio('AUTO-01')
  const prima = JSON.parse(leggi('separazione.json')).storico
  const { tutte, famiglie } = primaDiAuto01(prima)
  const sviluppo = JSON.parse(leggi('sviluppo.json')), finale = JSON.parse(leggi('calendario-finale.json'))
  const libro = new Set(), giocate = new Set(), studio = analisi(leggi)
  for (const r of [...sviluppo, ...finale, ...JSON.parse(leggi('finali.json')), ...JSON.parse(leggi('riserve.json'))]) {
    famiglie.add(r.famiglia)
    attraversa(libro, r)
  }
  const semimosse = rigioca(leggi, 'sviluppo/', sviluppo, 32, giocate)
    + rigioca(leggi, 'finale/', finale, 32, giocate)
  assert.deepEqual([famiglie.size, sviluppo.length, finale.length, semimosse], [71, 128, 384, 64649])
  const nuove = new Set(Array.from(extra, fen => orbita(new Chess(fen).fen())))
  for (const gruppo of [libro, giocate, studio, nuove]) for (const k of gruppo) tutte.add(k)
  const riepilogo = { manifesti, primaDiAuto01: prima.totale, famiglie: [...famiglie].sort(),
    auto01: { partite: sviluppo.length + finale.length, semimosse, libro: somma(libro),
      giocate: somma(giocate), rianalisi: somma(studio) },
    aggiuntive: somma(nuove), totale: somma(tutte) }
  return { tutte, famiglie, riepilogo }
}
