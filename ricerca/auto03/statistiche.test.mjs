import assert from 'node:assert/strict'
import { test } from 'node:test'
import { esito } from './statistiche.mjs'

const quota = 262144
const esitoVinto = g => g.bianco === 'A' ? '1-0' : '0-1'
const esitoPerso = g => g.bianco === 'A' ? '0-1' : '1-0'

// Già arbitrati dal banco nei dati reali. Qui si simulano unicamente
// i turni contabili e le righe UCI lette dal secondo conteggio.
function campione() {
  const partite = []
  for (let i = 0; i < 48; i++) {
    for (const [bianco,nero] of [['A','C'],['C','A'],['A','H'],['H','A']]) {
      const k = partite.length
      const g = { id: k + 1, apertura: i + 1, chiave: String(i), fen: String(i), mosse: [],
        coppia: 1 + Math.floor(k / 2), bianco, nero, avversario: bianco === 'A' ? nero : bianco,
        famiglia: 'f' + (i % 12), result: '1/2-1/2', replies: [] }
      const c = { A: 0, C: 0, H: 0 }
      for (let j = 0; j < 8; j++) {
        const tipo = j % 2 ? nero : bianco
        const a = tipo === 'C' ? 1 : tipo === 'H' ? 0 : [0,0,2,1][j >> 1]
        const nodi = [quota / 2,quota,quota * 2][a]
        const credito = c[tipo]
        c[tipo] += quota - nodi
        const lines = ['info depth 1 score cp 1 nodes 100 time 0 pv e2e4',
          'info depth 2 score cp 1 nodes 131072 time 0 pv e2e4']
        if (a === 2) lines.push('info depth 3 score cp 3 nodes 390000 time 0 pv d2d4')
        g.replies.push({ tipo, ply: j + 1, nodi, move: a === 2 ? 'd2d4' : 'e2e4',
          creditoPrima: credito, creditoDopo: c[tipo], lines,
          traccia: { credito, a, h: 0, d: 2, n: quota / 2 } })
      }
      partite.push(g)
    }
  }
  return partite
}

test('Ricampionamento di famiglie intere e pareggio dei due confronti', () => {
  const p = campione()
  for (const g of p) if (g.avversario === 'C')
    g.result = Number(g.famiglia.slice(1)) < 6 ? esitoVinto(g) : esitoPerso(g)
  const r = esito(p)
  assert.deepEqual(esito(p), r)
  assert.equal(r.candidato, false)
  assert.deepEqual([r.C.vinte,r.C.patte,r.C.perse,r.C.punti,r.C.percentuale],[48,0,48,48,50])
  assert.deepEqual([r.H.vinte,r.H.patte,r.H.perse,r.H.punti,r.H.percentuale],[0,96,0,48,50])
  assert.deepEqual(r.C.ic,[25,75])
  assert.deepEqual(r.H.ic,[50,50])
  assert(r.C.pareggioPossibile && r.H.pareggioPossibile)
  assert.equal(r.esempi.vittoria.id,1)
  assert.equal(r.esempi.sconfitta.id,25)
  assert.equal(r.esempi.patta.id,3)
})

test('Una candidatura richiede due punteggi sopra il 50% senza anomalie', () => {
  const p = campione()
  p[0].result = esitoVinto(p[0])
  assert(!esito(p).candidato)
  p[3].result = esitoVinto(p[3])
  assert(esito(p).candidato)
  assert(!esito(p,1).candidato)
  assert.equal(esito(p).H.nero.punti,24.5)
})

test('Saldo per colore, finanziamento delle estensioni, confronto sui prefissi di A', () => {
  const r = esito(campione())
  assert.equal(r.uso.A.turni,192 * 4)
  assert.equal(r.uso.A.risparmi,192 * quota)
  assert.equal(r.uso.A.reinvestiti,192 * quota)
  assert.equal(r.uso.A.creditoInutilizzato,0)
  assert.equal(r.uso.A.nodiPerTurno,quota)
  assert.equal(r.uso.A.percentualeDiversaH,50)
  assert.equal(r.uso.H.creditoInutilizzato,96 * 2 * quota)
  assert.equal(r.uso.C.estensioni,0)
  const e = r.esempi.patta
  assert.deepEqual(e.fonti.map(f=>[f.ply,f.usati]),[[1,quota/2],[3,quota/2]])
  assert.equal(e.ultima.mossa,'d2d4')
  assert.equal(e.ordinaria.mossa,'e2e4')
  assert.equal(e.ply,5)
  assert.equal(e.creditoPrima,quota)
})

test('Nessun verdetto con serie parziali, aperture diverse, debiti o consigli H incoerenti', () => {
  assert.throws(()=>esito(campione().slice(1)))
  for (const cambia of [
    p=>{ p[2].fen = 'diversa' },
    p=>{ p[4].replies[0].traccia.a = 2 },
    p=>{ p[3].replies[1].creditoPrima++ },
    p=>{ p[5].replies[2].traccia.h = 1 },
    p=>{ p[10].result = '*' },
    p=>{ p[40].replies[2].nodi-- }
  ]) {
    const p = campione()
    cambia(p)
    assert.throws(()=>esito(p))
  }
})

test('Senza punto di scelta A conserva il tetto di C e il confronto con H', () => {
  const p = campione()
  const t = p[0].replies[6]
  assert.equal(t.traccia.a, 1)
  t.lines[1] = 'info depth 2 score cp 1 nodes 65535 time 0 pv e2e4'
  Object.assign(t.traccia, { d: 0, n: 0, h: 1 })
  const { A } = esito(p).uso
  assert.equal(A.senzaPunto, 1)
  assert.equal(A.diversoDaH, 383)
  assert.equal(A.percentualeDiversaH, 100 * 383 / 768)
  assert.equal(A.percentualeDiversaAlPunto, 100 * 383 / 767)
})
