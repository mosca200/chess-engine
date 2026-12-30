import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { Chess } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { somma } from '../auto02/aperture-storico.mjs'
import { scegli, storicoOrbite } from './aperture.mjs'

const piano = JSON.parse(readFileSync(new URL('../runs/AUTO-04/aperture.json', import.meta.url)))
const orbita = fen => keys(fen).orbit
const nomi = fase => new Set(piano.fasi[fase].usate.map(r => r.famiglia))

test('Radici e riserve legali, distinte e assenti da ogni prefisso e dallo storico', () => {
  const indice = catalog(), storico = storicoOrbite()
  const radici = new Set(), prefissi = new Set([orbita(new Chess().fen())])
  for (const { righe, riserve } of Object.values(piano.fasi)) {
    for (const r of [...righe, ...riserve]) {
      const b = new Chess()
      assert(r.mosse.length >= 8 && r.aggiunte.length >= 2)
      for (const m of r.mosse) {
        prefissi.add(orbita(b.fen()))
        assert.equal(b.move(m).lan, m)
      }
      const fonte = longest(indice, b.history())
      assert.equal(r.fonte, fonte.file + ':' + fonte.line)
      assert.equal(r.famiglia, fonte.family)
      assert.deepEqual(r.aggiunte, r.mosse.slice(fonte.san.length))
      assert.equal(b.fen(), r.fen)
      assert(!b.isGameOver() && b.moves().length >= 2)
      assert.equal(orbita(r.fen), r.chiave)
      assert(!radici.has(r.chiave))
      radici.add(r.chiave)
    }
  }
  assert.equal(radici.size, 256)
  assert.deepEqual(somma(radici), piano.radici)
  assert.deepEqual(somma(prefissi), piano.prefissi)
  assert.equal(radici.intersection(prefissi).size, 0)
  assert.equal(radici.intersection(storico).size, 0)
})

test('Famiglie disgiunte, partite singole nello studio e coppie identiche per ogni confronto', () => {
  const studio = nomi('studio1'), verifica = nomi('verifica1'), finale = nomi('finale')
  assert.deepEqual([studio.size, verifica.size, finale.size], [8,2,12])
  assert.deepEqual(nomi('studio2'), studio)
  assert.deepEqual(nomi('verifica2'), verifica)
  assert.equal(studio.intersection(verifica).size, 0)
  const storiche = new Set(piano.storico.famiglie)
  assert.equal(storiche.size, 83)
  assert(studio.union(verifica).isSubsetOf(storiche))
  assert.equal(finale.intersection(storiche).size, 0)
  let partite = 0
  for (const [fase, { righe, riserve, calendario }] of Object.entries(piano.fasi)) {
    assert.deepEqual(scegli(piano, fase, []).calendario, calendario)
    const n = fase === 'finale' ? 4 : 6
    for (const f of nomi(fase)) {
      assert.equal(righe.filter(r => r.famiglia === f).length, n)
      assert.equal(riserve.filter(r => r.famiglia === f).length, 8 - n)
    }
    const i = fase.at(-1), p = i === '1' ? 'C' : 'G1'
    const confronti = fase === 'finale' ? ['G2-C','G1-C','G2-G1','G1-R1','G2-R2'] :
      fase.startsWith('studio') ? [p + '-' + p] :
        ['A' + i + '1','A' + i + '2','R' + i + '1','R' + i + '2'].map(x => x + '-' + p)
    let id = 0
    for (const [j, r] of righe.entries()) {
      for (const confronto of confronti) {
        const [a,b] = confronto.split('-')
        for (const [bianco,nero] of a === b ? [[a,b]] : [[a,b],[b,a]]) {
          const g = calendario[id++]
          assert.deepEqual(g, { ...r, fase, apertura: j + 1, confronto, bianco, nero, id,
            coppia: a === b ? null : Math.ceil(id / 2) })
        }
      }
    }
    assert.equal(id, calendario.length)
    partite += id
  }
  assert.equal(partite, 768)
})

test('Una collisione simmetrica impone la prima riserva libera in tutte e dieci le partite', () => {
  const fase = 'finale', { righe, riserve, calendario } = piano.fasi[fase]
  const r = righe[0], alternative = riserve.filter(x => x.famiglia === r.famiglia)
  // Scambia colori e traverse. L'arrocco di entrambi i lati resta ammesso.
  const [scacchiera, turno, diritti, ep] = r.fen.split(' ')
  assert.deepEqual([diritti,ep], ['KQkq','-'])
  const invertita = scacchiera.split('/').reverse().join('/').replace(/[a-z]/ig,
    c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())
  const specchio = invertita + (turno === 'w' ? ' b' : ' w') + ' KQkq - 4 25'
  const extra = [specchio, alternative[0].fen]
  const selezione = scegli(piano, fase, extra)
  assert.deepEqual(scegli(piano, fase, [...extra].reverse()), selezione)
  assert.equal(selezione.sostituzioni.length, 1)
  assert.equal(selezione.intersezioni, 0)
  for (const g of selezione.calendario.slice(0, 10)) assert.equal(g.chiave, alternative[1].chiave)
  assert.deepEqual(selezione.calendario.slice(10), calendario.slice(10))
  assert.notEqual(calendario[0].chiave, alternative[1].chiave)
  assert.throws(() => scegli(piano, fase, [specchio, ...alternative.map(x => x.fen)]), /Riserve esaurite/)
})

test('Riserve assegnate una sola volta e nessuna modifica del calendario prefissato', () => {
  const fase = 'studio2', { righe, riserve } = piano.fasi[fase]
  const f = righe[0].famiglia
  const extra = righe.filter(r => r.famiglia === f).slice(0,2).map(r => r.fen)
  const { sostituzioni } = scegli(piano, fase, extra)
  assert.deepEqual(sostituzioni.map(r => r.dopo), riserve.filter(r => r.famiglia === f).map(r => r.chiave))
  const alterato = structuredClone(piano)
  alterato.fasi[fase].calendario[0].id++
  assert.throws(() => scegli(alterato, fase, extra))
})
