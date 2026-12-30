import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { gameFromStart } from '../banco/partite.mjs'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { family } from '../selezione/famiglie.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { scarto } from './aperture.mjs'

const file = nome => readFileSync(new URL('../runs/P03-01-SEL/' + nome, import.meta.url))
const calendario = JSON.parse(file('calendario.json'))
const linee = calendario.filter((_, n) => n % 2 === 0)
const indice = catalog()
const separazione = JSON.parse(file('separazione.json'))

test('giri, ID, colori, famiglie disgiunte e ramo per coppia', () => {
  const famiglie = [...new Set(linee.map(r => r.famiglia))].sort()
  const storico = new Set(JSON.parse(file('../P03-01/calendario.json')).map(r => r.famiglia))
  assert.equal(storico.size, 35)
  assert.equal(famiglie.length, 20)
  assert(famiglie.every(f => !storico.has(f)))
  assert.equal(calendario.length, 640)
  const mescola = shuffler(53102)
  for (let i = 0; i < 320; i += 20) {
    assert.deepEqual(linee.slice(i, i + 20).map(r => r.famiglia), mescola(famiglie))
  }
  for (const [i, a] of linee.entries()) {
    assert.deepEqual([a.id, a.coppia, a.bianco, a.nero], [2 * i + 1, i + 1, 'C', 'S'])
    assert.deepEqual(calendario[2 * i + 1], { ...a, id: 2 * i + 2, bianco: 'S', nero: 'C' })
  }
  for (const gruppo of Map.groupBy(linee, r => r.famiglia).values()) {
    assert.equal(gruppo.length, 16)
    assert(new Set(gruppo.map(r => r.fonte)).size >= 8)
    assert(new Set(gruppo.map(r => r.mosse.slice(0, 8).join(' '))).size >= 13)
  }
})

test('rigioco da startpos con arbitro, prefisso più lungo e simmetrie', () => {
  const radici = new Set(), prefissi = new Set([keys(new Chess().fen()).orbit])
  for (const r of linee) {
    const { board, end } = gameFromStart(r.mosse)
    assert.equal(end(), undefined)
    assert(board.moves().length >= 2)
    assert.equal(board.fen(), r.fen)
    assert.equal(r.chiave, keys(board.fen()).orbit)
    const mosse = board.history({ verbose: true })
    const san = mosse.map(m => m.san)
    const origine = longest(indice, san)
    assert.equal(r.fonte, origine.file + ':' + origine.line)
    assert.deepEqual([r.famiglia, r.eco, r.nome], [family(origine.name), origine.eco, origine.name])
    assert.deepEqual(r.aggiunte, mosse.slice(origine.san.length).map(m => m.lan))
    for (const m of mosse) prefissi.add(keys(m.before).orbit)
    radici.add(r.chiave)
  }
  assert.equal(radici.size, 320)
  assert.equal(radici.intersection(prefissi).size, 0)
  assert.equal(prefissi.size, separazione.prefissi.numero)
})

test('scarti effettivi e collisioni simulate, anche su prefissi comuni', () => {
  const scarti = JSON.parse(gunzipSync(file('scarti.json.gz')))
  for (const [motivo, n] of Object.entries(separazione.scarti))
    assert.equal(scarti.filter(r => r.motivo === motivo).length, n)
  assert.equal(scarti.length, Object.values(separazione.scarti).reduce((a, b) => a + b, 0))
  const linea = linee[0], k = linea.chiave, san = gameFromStart(linea.mosse).board.history()
  const r = longest(indice, san)
  const c = { linea, san, cammino: ['comune'], terminale: false, legali: 2 }
  const storico = { libro: new Set(['comune']), giocate: new Set() }
  const radici = new Set(), prefissi = new Set(['comune'])
  const motivo = altre => scarto({ ...c, ...altre }, r, indice, storico, radici, prefissi)
  assert.equal(motivo(), undefined)
  assert.equal(motivo({ terminale: true }), 'terminale')
  assert.equal(motivo({ legali: 1 }), 'mossa unica')
  assert.equal(motivo({ cammino: [k] }), 'radice già attraversata')
  for (const [insieme, causa] of [[storico.libro, 'libro o riserva P03-01'], [storico.giocate, 'continuazione P03-01'],
    [radici, 'radice equivalente'], [prefissi, 'radice già attraversata']]) {
    insieme.add(k)
    assert.equal(motivo(), causa)
    insieme.delete(k)
  }
  radici.add('comune')
  assert.equal(motivo(), 'prefisso su radice selezionata')
})
