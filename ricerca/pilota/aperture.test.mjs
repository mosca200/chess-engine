import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { catalog } from '../conferma/aperture.mjs'
import { Chess } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { family } from '../selezione/famiglie.mjs'
import { generaCalendario, posizioniLibro, preparaFase } from './aperture.mjs'

const leggi = nome => JSON.parse(readFileSync(new URL('../runs/P03-01/' + nome + '.json', import.meta.url)))
const calendario = leggi('calendario'), riserve = leggi('riserve')
const radici = calendario.filter(r => r.nero !== 'C')

test('rigenerazione, quote, ID, colori e famiglie indipendenti', () => {
  assert.deepEqual(generaCalendario(), { calendario, riserve })
  assert.equal(calendario.length, 1000)
  assert.equal(radici.length, 800)
  assert.equal(riserve.length, 307)
  for (const [i, r] of calendario.entries()) assert.equal(r.id, i + 1)
  for (const [i, r] of riserve.entries()) assert.equal(r.riserva, i + 1)
  assert.equal(new Set(radici.map(r => r.famiglia)).size, 35)
  for (const fase of [1, 2, 3]) {
    const { partite, sostituzioni } = preparaFase(calendario, riserve, fase, new Set())
    assert.deepEqual(sostituzioni, [])
    assert.deepEqual(partite, calendario.filter(r => r.fase === fase))
    const famiglie = Map.groupBy(partite, r => r.famiglia)
    assert.equal(famiglie.size, [10, 5, 20][fase - 1])
    assert.equal(new Set(partite.map(r => r.eco)).size, [296, 56, 74][fase - 1])
    for (const [famiglia, gruppo] of famiglie) {
      assert(riserve.filter(r => r.fase === fase && r.famiglia === famiglia).length >= 2)
      if (fase === 3) assert.equal(gruppo.length, 20)
    }
  }
  for (let i = 600; i < 1000; i += 2) {
    const prima = calendario[i], seconda = calendario[i + 1]
    assert.equal(prima.bianco, 'C')
    assert.deepEqual(seconda, { ...prima, id: prima.id + 1, bianco: 'S', nero: 'C' })
  }
})

test('replay SAN della fonte, esclusione delle radici dai prefissi e del libro dagli esempi', () => {
  const indice = new Map([...catalog().values()].map(r => [r.file + ':' + r.line, r]))
  const interne = new Set([keys(new Chess().fen()).orbit]), finali = new Set()
  for (const r of [...radici, ...riserve]) {
    const fonte = indice.get(r.fonte)
    assert.equal(family(fonte.name), r.famiglia)
    assert.equal(fonte.eco, r.eco)
    const board = new Chess()
    board.loadPgn(fonte.pgn, { strict: true })
    assert.equal(board.fen(), r.fen)
    assert(!board.isGameOver() && board.moves().length >= 2)
    const storia = board.history({ verbose: true })
    assert.deepEqual(storia.map(m => m.lan), r.mosse)
    for (const m of storia.slice(0, -1)) interne.add(keys(m.after).orbit)
    assert.equal(keys(board.fen()).orbit, r.chiave)
    assert(!finali.has(r.chiave))
    finali.add(r.chiave)
  }
  assert.equal(finali.size, 1107)
  assert.equal(interne.intersection(finali).size, 0)
  assert.equal(interne.union(finali).size, 4497)
  const libro = interne.union(finali)
  for (const fonte of indice.values()) {
    const board = new Chess()
    board.loadPgn(fonte.pgn, { strict: true })
    for (const m of board.history({ verbose: true })) libro.add(keys(m.after).orbit)
  }
  assert.equal(libro.size, 7983)
  assert.deepEqual(posizioniLibro(calendario, riserve), libro)
})

test('collisioni delle continuazioni, prima riserva libera e conservazione della coppia', () => {
  for (const fase of [2, 3]) {
    const prima = radici.find(r => r.fase === fase)
    const famiglia = r => r.famiglia === prima.famiglia
    const [a, b] = radici.filter(famiglia)
    const [saltata, primaLibera, secondaLibera] = riserve.filter(famiglia)
    const incontrate = new Set([b.chiave, saltata.chiave, a.chiave])
    const esito = preparaFase(calendario, riserve, fase, incontrate)
    assert.deepEqual(esito, preparaFase(calendario, riserve, fase, new Set([...incontrate].reverse())))
    assert.equal(esito.sostituzioni.length, 2)
    for (const [i, r] of [a, b].entries()) {
      const nuova = [primaLibera, secondaLibera][i]
      const ids = fase === 3 ? [r.id, r.id + 1] : [r.id]
      assert.deepEqual(esito.sostituzioni[i].ids, ids)
      for (const id of ids) {
        const trovata = esito.partite.find(p => p.id === id)
        assert.deepEqual(trovata, { ...calendario[id - 1], ...nuova })
      }
    }
    assert(esito.partite.every(r => !incontrate.has(r.chiave)))
    for (const r of riserve.filter(famiglia)) incontrate.add(r.chiave)
    assert.throws(() => preparaFase(calendario, riserve, fase, incontrate), /Riserve esaurite/)
  }
})
