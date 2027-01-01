import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { Chess } from '../qualita/base.mjs'
import { catalog, longest } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { somma } from '../auto02/aperture-storico.mjs'
import { scegli, storicoOrbite } from './aperture.mjs'

const piano = JSON.parse(readFileSync(new URL('../runs/AUTO-05/aperture.json', import.meta.url)))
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
  assert.equal(radici.size, 700)
  assert.deepEqual(somma(radici), piano.radici)
  assert.deepEqual(somma(prefissi), piano.prefissi)
  assert.equal(radici.intersection(prefissi).size, 0)
  assert.equal(radici.intersection(storico).size, 0)
})

test('Famiglie disgiunte, fasi e riserve in sei cicli e nella finale', () => {
  const precedente = JSON.parse(readFileSync(new URL('../runs/AUTO-04/aperture.json', import.meta.url)))
  const studio = nomi('studio1'), controllo = nomi('controllo1'), sfida = nomi('sfida1')
  const finale = nomi('finale'), storiche = new Set(piano.storico.famiglie)
  assert.deepEqual(studio, new Set(precedente.fasi.studio1.righe.map(r => r.famiglia)))
  assert.deepEqual(storiche, new Set([...precedente.storico.famiglie,
    ...precedente.fasi.finale.righe.map(r => r.famiglia)]))
  assert.deepEqual([studio.size, controllo.size, sfida.size, finale.size, storiche.size], [8,4,4,10,95])
  const sviluppo = studio.union(controllo).union(sfida)
  assert.equal(sviluppo.size, 16)
  assert(sviluppo.isSubsetOf(storiche))
  assert.equal(finale.intersection(storiche).size, 0)
  for (let i = 1; i <= 6; i++) {
    assert.deepEqual(nomi('studio' + i), studio)
    assert.deepEqual(nomi('controllo' + i), controllo)
    assert.deepEqual(nomi('sfida' + i), sfida)
  }
  let titolari = 0, scorte = 0
  for (const [fase, { righe, riserve, calendario }] of Object.entries(piano.fasi)) {
    assert.deepEqual(scegli(piano, fase, new Set()).calendario, calendario)
    const n = fase.startsWith('controllo') ? 3 : fase.startsWith('sfida') ? 4 : 5
    for (const f of nomi(fase)) {
      assert.equal(righe.filter(r => r.famiglia === f).length, n)
      assert.equal(riserve.filter(r => r.famiglia === f).length, fase === 'finale' ? 5 : 2)
    }
    const giro = nomi(fase).size
    for (let i = 0; i < righe.length; i += giro)
      assert.deepEqual(new Set(righe.slice(i, i + giro).map(r => r.famiglia)), nomi(fase))
    assert.deepEqual(calendario, righe.map((r, i) => ({...r, fase, apertura: i + 1})))
    titolari += righe.length
    scorte += riserve.length
  }
  assert.deepEqual([Object.keys(piano.fasi).length, titolari, scorte], [19,458,242])
})

test('Esclusioni storiche comprensive delle riserve e delle rianalisi di AUTO-04', () => {
  const { primaDiAuto04, auto04, totale } = piano.storico
  assert.deepEqual([primaDiAuto04.numero, auto04.radici, auto04.partite, auto04.semimosse,
    auto04.confronti, auto04.rianalisi.numero, totale.numero], [413707,256,768,91845,710,3372,500814])
  const storico = storicoOrbite()
  const precedente = JSON.parse(readFileSync(new URL('../runs/AUTO-04/aperture.json', import.meta.url)))
  for (const { righe, riserve } of Object.values(precedente.fasi)) {
    for (const r of [...righe, ...riserve]) assert(storico.has(r.chiave))
  }
})

test('Una collisione simmetrica impone la prima riserva libera', () => {
  const fase = 'finale', { righe, riserve, calendario } = piano.fasi[fase]
  const r = righe[0], alternative = riserve.filter(x => x.famiglia === r.famiglia)
  const [scacchiera, turno, diritti, ep] = r.fen.split(' ')
  assert.deepEqual([diritti,ep], ['KQkq','-'])
  const invertita = scacchiera.split('/').reverse().join('/').replace(/[a-z]/ig,
    c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())
  const specchio = invertita + (turno === 'w' ? ' b' : ' w') + ' KQkq - 4 25'
  const extra = [specchio, alternative[0].fen]
  const selezione = scegli(piano, fase, extra)
  assert.deepEqual(scegli(piano, fase, new Set(extra.map(orbita))), selezione)
  assert.equal(selezione.sostituzioni.length, 1)
  assert.equal(selezione.intersezioni, 0)
  assert.deepEqual(selezione.calendario[0], { ...alternative[1], fase, apertura: 1 })
  assert.deepEqual(selezione.calendario.slice(1), calendario.slice(1))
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
  alterato.fasi[fase].calendario[0].apertura++
  assert.throws(() => scegli(alterato, fase, extra))
})
