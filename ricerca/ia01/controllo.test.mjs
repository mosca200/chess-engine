import assert from 'node:assert/strict'
import test from 'node:test'
import { verifica } from './controllo.mjs'

const mosse = s => s.split(' ')
const matto = m => ({ m, d: [] })

test('matto immediato, foglia falsa, mossa illegale e mosse dopo il matto', () => {
  const controlla = prova => verifica(mosse('f2f3 e7e5'), 'g2g4', prova, 'F')
  assert.deepEqual(controlla(matto('d8h4')), {
    san: ['g4', 'Qh4#'], linea: ['g2g4', 'd8h4'], profondita: 1,
    tranquille: 0, difese: 0, foglie: 1, nodi: 2
  })
  assert.throws(() => controlla(matto('d8h5')))
  assert.throws(() => controlla(matto('Qh4#')), /non UCI/)
  assert.throws(() => controlla({ m: 'd8h4', d: [{ m: 'a2a3', p: {} }] }), /dopo il matto/)
  assert.throws(() => verifica(mosse('e2e4 e7e5 g1f3 d7d6 f1c4 c8g4 b1c3 g7g6 f3e5'),
    'g4d1', matto('c4f7'), 'F'), /incompleto/)
})

// Storia sintetica con arrocco. Dopo Qh6+ sono possibili due fughe.
// Per ciascuna, f6 prepara il matto, ma la casa di ingresso dipende dalla difesa.
const storia = mosse('e2e4 g7g5 f2f4 g5g4 f4f5 g4g3 h2h4 f8g7 h4h5 g8f6 h5h6 e8g8 h6g7 g8g7 d1h5 f6d5 e4d5')
function albero() {
  const comuni = mosse('a6a5 a8a7 b8c6 d8e8 f8e8 b7b6 b7b5 c7c6 c7c5 d7d6 e7e6 e7e5 e7f6')
  function fuga(m, extra) {
    const d = [...comuni, ...extra].map(r => ({
      m: r, p: matto(r === 'e7f6' || r === 'f8g8' ? 'h6h7' : 'h6g7')
    }))
    return { m, p: { m: 'f5f6', d } }
  }
  return { m: 'h5h6', d: [fuga('g7h8', ['h8g8', 'f8g8']), fuga('g7g8', ['g8h8'])] }
}

test('tre mosse con una tranquilla per variante, ordine canonico delle linee a pari lunghezza', () => {
  assert.deepEqual(verifica(storia, 'a7a6', albero(), 'P'), {
    san: ['a6', 'Qh6+', 'Kg8', 'f6', 'a5', 'Qg7#'],
    linea: mosse('a7a6 h5h6 g7g8 f5f6 a6a5 h6g7'),
    profondita: 3, tranquille: 2, difese: 31, foglie: 29, nodi: 64
  })
  assert.throws(() => verifica(storia, 'a7a6', albero(), 'F'), /tranquilla/)
})

test('anche una sola risposta mancante, doppia o confutata invalida il certificato', () => {
  function altera(cambia) {
    const prova = albero()
    cambia(prova.d[1].p.d)
    verifica(storia, 'a7a6', prova, 'P')
  }
  assert.throws(() => altera(d => d.pop()), /incompleto/)
  assert.throws(() => altera(d => d.push(d[0])), /duplicata/)
  assert.throws(() => altera(d => { d[0].p.m = 'a2a3' }), /tranquilla/)
  assert.throws(() => altera(d => { d[0].p.m = 'h6f8' }), /entro tre mosse/)
})

test('la difesa Kg8 dichiarabile per triplice ripetizione invalida il matto', () => {
  const prefisso = [...storia, ...mosse('g7h8 h5h6 h8g8 h6h5 g8g7 h5h6 g7g8 h6h5')]
  assert.throws(() => verifica(prefisso, 'g8g7', albero(), 'P'), /triplice ripetizione/)
})

test('alla centesima semimossa il matto precede il reclamo, altrimenti è patta', () => {
  const linea = mosse('f2f3 h7h5 g2g4 e7e5')
  // Alterna due percorsi per colore senza generare una triplice.
  function cavallo(n, periodo, sinistra, destra) {
    const raro = n % periodo === 0
    const ciclo = mosse(raro ? destra : sinistra)
    const i = raro ? n / periodo - 1 : n - 1 - Math.floor(n / periodo)
    return ciclo[i % 4] + ciclo[(i + 1) % 4]
  }
  for (let n = 1; n <= 50; n++) {
    linea.push(cavallo(n, 12, 'b1 a3 b5 c3', 'g1 h3 f4 h3'))
    if (n < 50) linea.push(cavallo(n, 4, 'b8 a6 b4 c6', 'g8 f6 g8 f6'))
  }
  const a = linea.pop()
  assert.deepEqual(verifica(linea, a, matto('d8h4'), 'F').san, ['Nb5', 'Qh4#'])
  assert.throws(() => verifica(linea, a, matto('a6b8'), 'P'), /50 mosse/)
})

test('en passant e sottopromozione senza scacco rientrano fra le forzanti', () => {
  // La verifica raggiunge la lista di risposte, assente in queste false foglie.
  assert.throws(() => verifica(mosse('e2e4 a7a6 e4e5'), 'd7d5', matto('e5d6'), 'F'), /incompleto/)
  assert.throws(() => verifica(mosse('a2a4 h7h5 a4a5 h5h4 a5a6 h4h3 a6b7'),
    'b8c6', matto('b7b8n'), 'F'), /incompleto/)
})
