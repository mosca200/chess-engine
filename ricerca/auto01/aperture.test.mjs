import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Chess } from '../qualita/base.mjs'
import { gameFromStart } from '../banco/partite.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { sviluppo, finali, sostituisci } from './aperture.mjs'

const dati = nome => JSON.parse(readFileSync(new URL('../runs/' + nome + '.json', import.meta.url)))
const primo = sviluppo(), secondo = dati('AUTO-01/finali'), riserve = dati('AUTO-01/riserve')
const separazione = dati('AUTO-01/separazione')
const famiglie = righe => new Set(righe.map(r => r.famiglia))
const uniche = (righe, n) => righe.filter((_, i) => i % n === 0)
const linee = [...uniche(primo, 2), ...uniche(secondo, 6), ...riserve]

test('ID, colori, famiglie e confronti fissati per radice', () => {
  const pilota = dati('P03-01/calendario')
  const storiche = famiglie([...pilota, ...dati('P03-01-SEL/calendario')])
  assert.equal(storiche.size, 55)
  assert.equal(famiglie(primo).difference(famiglie(pilota.slice(0, 480))).size, 0)
  assert.equal(famiglie(secondo).intersection(storiche).size, 0)
  assert.deepEqual(famiglie(secondo), famiglie(riserve))
  for (const [v, n, k, candidato] of [[primo, 2, 8, 'G1'], [secondo, 6, 16, 'G2']]) {
    const fase = v === primo ? 1 : 2
    assert.equal(v.length, 64 * n)
    assert.equal(famiglie(v).size, k)
    for (let i = 0; i < v.length; i += n * k) assert.deepEqual(famiglie(v.slice(i, i + n * k)), famiglie(v))
    for (const [i, r] of v.entries()) {
      const coppia = Math.floor(i / n) + 1
      const altro = fase === 1 ? 'C' : ['G1', 'C', 'R'][Math.floor(i / 2) % 3]
      assert.deepEqual(r, { ...v[i - i % n], id: (fase === 1 ? 1 : 129) + i, fase, coppia,
        avversario: altro, bianco: i % 2 ? altro : candidato, nero: i % 2 ? candidato : altro, riserva: null })
    }
    for (const gruppo of Map.groupBy(v, r => r.famiglia).values())
      assert(new Set(gruppo.map(r => r.fonte)).size >= 2)
  }
  assert.equal(riserve.length, 64)
  for (const [i, r] of riserve.entries()) assert.equal(r.riserva, i + 1)
  for (const gruppo of Map.groupBy(riserve, r => r.famiglia).values()) assert.equal(gruppo.length, 4)
})

test('192 radici legali con prefisso esatto e nessuna equivalenza o radice intermedia', () => {
  const indice = catalog(), radici = new Set(), interne = new Set()
  for (const r of linee) {
    const { board, end } = gameFromStart(r.mosse)
    assert.equal(end(), undefined)
    assert(board.moves().length >= 2)
    assert.equal(board.fen(), r.fen)
    assert.equal(r.chiave, keys(board.fen()).orbit)
    const san = board.history(), origine = longest(indice, san)
    assert.equal(r.fonte, origine.file + ':' + origine.line)
    assert.deepEqual([r.famiglia, r.eco, r.nome], [origine.family, origine.eco, origine.name])
    assert.equal(r.mosse.length, Math.max(8, origine.san.length))
    assert.deepEqual(r.aggiunte, r.mosse.slice(origine.san.length))
    for (const m of board.history({ verbose: true })) interne.add(keys(m.before).orbit)
    radici.add(r.chiave)
  }
  assert.equal(radici.size, 192)
  assert.equal(radici.intersection(interne).size, 0)
  assert.equal(interne.size, separazione.prefissi.numero)
  assert(Object.values(separazione.intersezioni).every(v => v === 0))
})

test('riserva della stessa famiglia, sei sostituzioni insieme, rifiuto a esaurimento', () => {
  const r = secondo[0], alternative = riserve.filter(t => t.famiglia === r.famiglia)
  const viste = new Set([r.chiave, alternative[0].chiave])
  const s = sostituisci(secondo, riserve, viste)
  assert.equal(s.sostituzioni.length, 1)
  assert.deepEqual(s.sostituzioni[0].id, [129, 130, 131, 132, 133, 134])
  for (let i = 0; i < 6; i++) assert.deepEqual(s.calendario[i], { ...secondo[i], ...alternative[1] })
  assert.deepEqual(s.calendario.slice(6), secondo.slice(6))
  for (const a of alternative) viste.add(a.chiave)
  assert.throws(() => sostituisci(secondo, riserve, viste), /Riserve esaurite/)
  const guasto = structuredClone(secondo)
  guasto[1].mosse = alternative[0].mosse
  assert.throws(() => sostituisci(guasto, riserve, new Set()))
})

test('controllo prefinale su storie simulate e FEN di rianalisi, anche con contatori diversi', () => {
  const tratti = primo.map(r => {
    const b = new Chess(r.fen), move = b.move(b.moves()[0]).lan
    return { ...r, replies: [{ ply: r.mosse.length + 1, move }], final: b.fen() }
  })
  const fen = dati('P03-01/calendario').slice(0, 256).map(r => r.fen)
  const s = finali(tratti, fen)
  assert.deepEqual(s.calendario, secondo)
  assert.equal(s.separazione.sviluppo.semimosse, 128)
  const bersaglio = secondo[0].fen.split(' ').slice(0, 4).join(' ') + ' 8 42'
  const t = finali(tratti, [...fen, bersaglio])
  assert.equal(t.separazione.sostituzioni.length, 1)
  assert.equal(t.separazione.sostituzioni[0].coppia, 1)
  assert.equal(t.separazione.intersezioni.rianalisi, 0)
  assert.throws(() => finali(tratti, []), /Rianalisi/)
  assert.throws(() => finali(tratti.toReversed(), fen))
})
