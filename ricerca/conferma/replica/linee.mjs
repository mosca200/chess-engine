import assert from 'node:assert/strict'
import { Chess } from '../../qualita/base.mjs'

// Prefissi SAN del catalogo. Ciascuna riga aggiunge un tronco costruito
// a mano, tre alternative del Bianco e tre risposte del Nero. Tutte le
// combinazioni sono emesse in ordine fisso prima del mescolamento.
const plans = {
  // Australian. Controllare c5 oppure riportare il cavallo verso c7.
  'd4 Na6': [
    'c4 c5 d5 d6 Nc3 Nf6 | e4 g3 Nf3 | g6 e6 Nc7',
    'c4 e6 Nc3 d5 Nf3 Be7 | e3 cxd5 Bf4 | Nf6 c6 Nb4',
    'c4 g6 Nc3 Bg7 e4 d6 Nf3 c5 | Be2 Be3 d5 | Nf6 Bg4 Nc7',
    'e4 c5 d5 d6 Nf3 Nc7 | Be2 Nc3 c4 | g6 Nf6 e6',
    'e4 e6 Nf3 c5 d5 exd5 exd5 d6 | Nc3 Be2 c4 | Bd7 Nc7 Be7',
    'e4 d5 exd5 Qxd5 Nc3 Qd8 | Nf3 Bf4 Bc4 | Nf6 e6 c6',
    'Nf3 c6 c4 Nc7 Nc3 d5 | Bf4 e3 cxd5 | Nf6 e6 g6',
    'Nf3 d5 e3 Nf6 Bd3 e6 O-O Be7 | c4 b3 Nbd2 | O-O c6 Nb4',
    'g3 g6 Bg2 Bg7 Nf3 d6 O-O c6 | c4 e4 Nc3 | Nf6 Nc7 e5',
    'Bf4 Nf6 e3 c5 c3 d5 | Nf3 Nd2 Bd3 | e6 g6 Nc7'
  ],

  // Barnes. Preparare la lotta al centro con e6, d6 o c6 e dare al cavallo vie alternative.
  'e4 f6': [
    'd4 e6 Nf3 d5 Nc3 Bb4 | Bd3 exd5 Qd3 | Ne7 c6 b6',
    'd4 g6 Nc3 Bg7 Nf3 d6 | Be2 Bc4 Be3 | Nh6 c6 Nd7',
    'd4 d6 Nc3 e5 Nf3 c6 | Bc4 Be2 h3 | Nd7 g6 Qc7',
    'd4 c5 d5 d6 Nc3 g6 | Nf3 Be2 f4 | Bg7 a6 Nd7',
    'Nf3 e5 d4 d6 Bc4 Nc6 | O-O c3 Nc3 | Bd7 Bg4 Nge7',
    'Nf3 d5 exd5 Qxd5 Nc3 Qa5 | d4 Bc4 Be2 | c6 e6 Nc6',
    'Nf3 c6 d4 d5 Nc3 e6 | Bd3 Be2 Bf4 | Bd6 Nd7 Ne7',
    'Bc4 e6 Nc3 c6 d4 d5 exd5 exd5 | Bb3 Bd3 Be2 | Bd6 Nh6 Nd7',
    'Nc3 g6 d4 Nh6 Nf3 Nf7 | Bc4 Bd3 Bf4 | Bg7 d6 c6',
    'c4 e5 Nc3 Bc5 d3 d6 Nf3 Nc6 | Be2 g3 a3 | Nge7 a6 Be6'
  ],

  // Basque. Sviluppare l’alfiere in b2 e scegliere fra c4 ed e3.
  'd4 Nf6 b3': [
    'd5 Bb2 e6 Nf3 Be7 | e3 g3 c4 | O-O c5 b6',
    'd5 Nf3 Bf5 e3 e6 Bd3 Bg6 O-O Bd6 | c4 Bb2 Nbd2 | O-O c6 Nbd7',
    'g6 Bb2 Bg7 Nf3 O-O e3 d6 | c4 Be2 Bd3 | Nbd7 c5 Nc6',
    'g6 Nf3 Bg7 g3 d5 Bg2 O-O | O-O Bb2 c4 | c6 Nbd7 b6',
    'e6 Bb2 b6 e3 Bb7 | Nf3 c4 Bd3 | Be7 d5 c5',
    'e6 Nf3 c5 e3 Nc6 Bb2 d5 | Bd3 Be2 Nbd2 | Bd6 Be7 b6',
    'c5 d5 e6 c4 exd5 cxd5 d6 | Bb2 Nc3 Nf3 | g6 Be7 a6',
    'c5 e3 cxd4 exd4 d5 Nf3 Nc6 | Bb2 Bd3 Be2 | Bg4 e6 g6',
    'd6 Bb2 g6 Nd2 Bg7 e4 O-O | Ngf3 Bd3 c4 | e5 c5 c6',
    'b6 c4 Bb7 Nc3 e6 Nf3 Bb4 | Bd2 Bb2 Qc2 | O-O d5 c5'
  ],

  // Clemenz. Sostenere il centro senza consentire l’inchiodatura in g4.
  'h3': [
    'd5 d4 Nf6 Nf3 e6 c4 Be7 | Nc3 e3 g3 | O-O b6 c6',
    'd5 g3 e5 Bg2 c6 d3 Nf6 | Nf3 Nd2 e4 | Bd6 Be7 Nbd7',
    'e5 e4 Nf6 Nc3 Nc6 Nf3 Bc5 | Bc4 Bb5 d3 | d6 O-O a6',
    'e5 c4 Nf6 Nc3 d5 cxd5 Nxd5 | g3 e3 Nf3 | Nc6 Be6 Be7',
    'Nf6 Nf3 g6 d4 Bg7 Bf4 d6 e3 O-O | Be2 c4 Nbd2 | Nbd7 c5 b6',
    'c5 e4 Nc6 Nf3 d6 Bb5 Bd7 O-O Nf6 | Re1 d3 Nc3 | e6 g6 Rc8',
    'g6 d4 Bg7 Nc3 d6 e4 Nf6 Nf3 O-O | Be3 Bc4 Bd3 | c6 a6 Nbd7'
  ],

  // Spike Lee. Accettare il gambetto oppure reagire subito al centro.
  'h3 h5 g4': [
    'hxg4 Bg2 gxh3 Nxh3 d5 d4 Nf6 | Nc3 Bf4 c4 | c6 e6 g6',
    'hxg4 d4 gxh3 Nxh3 Nf6 Bg2 d5 Nc3 c6 | Bf4 Qd3 Bg5 | Nbd7 e6 g6',
    'd5 gxh5 Rxh5 d4 Nf6 Nf3 e6 | Bg2 Bf4 e3 | c5 Bd6 Be7'
  ],

  // Duras. Catturare il pedone offerto o accelerare lo sviluppo.
  'e4 f5': [
    'exf5 Nf6 d4 d5 Bd3 c5 | c3 Nf3 Be3 | Nc6 e6 Qd6',
    'exf5 Nf6 Nf3 d5 d4 Bxf5 Bd3 Bxd3 Qxd3 e6 | O-O c4 Nc3 | Be7 c6 Nc6',
    'exf5 d5 d4 Bxf5 Nf3 e6 | Nc3 Be2 c4 | Nf6 Bd6 Nc6',
    'exf5 d5 d4 Nf6 Bd3 Nc6 c3 e6 | fxe6 Nf3 Qe2 | Bd6 Qe7 Be7',
    'exf5 Nh6 d4 Nxf5 Bd3 d5 Nf3 g6 | O-O c3 Bf4 | Bg7 c6 Nc6',
    'd4 fxe4 Nc3 Nf6 f3 d5 fxe4 dxe4 | Bc4 Be3 Nge2 | Nc6 e6 c6',
    'd4 d6 Nc3 Nf6 e5 dxe5 dxe5 Qxd1+ Nxd1 Ne4 | Nf3 Bd3 Bf4 | e6 Nc6 g6',
    'Nc3 fxe4 Nxe4 Nf6 Nxf6+ exf6 | d4 Bc4 Nf3 | d5 d6 Nc6',
    'Nf3 fxe4 Ng5 Nf6 d3 exd3 Bxd3 d5 | O-O Nc3 Bf4 | e6 g6 Nc6',
    'd3 e5 Nc3 Nf6 Nf3 d6 Be2 Be7 O-O O-O | Bg5 Re1 Nd5 | Nc6 c6 Kh8'
  ],

  // East Indian. Strutture con c3, fianchetto di donna o espansione con e4.
  'd4 Nf6 Nf3 g6': [
    'c3 Bg7 Bg5 d6 Nbd2 O-O | e4 e3 Qc2 | c5 c6 Nbd7',
    'c3 d5 Bg5 Bg7 Nbd2 O-O e3 c6 | Bd3 Be2 Qb3 | Nbd7 a5 Re8',
    'e3 Bg7 Be2 O-O O-O d6 | c4 b3 c3 | Nbd7 c5 Nc6',
    'e3 d5 c4 Bg7 Nc3 O-O | Be2 Bd3 Qb3 | c6 e6 b6',
    'Nc3 Bg7 e4 d6 Be2 O-O | O-O h3 Be3 | c6 a6 Nbd7',
    'Nc3 d5 e3 Bg7 Be2 O-O | O-O b4 Ne5 | c6 b6 a5',
    'Nbd2 Bg7 e4 d6 c3 O-O | Bd3 Be2 g3 | Nbd7 c5 Nc6',
    'Nbd2 d5 e3 Bg7 c4 O-O | Bd3 Be2 b3 | c6 e6 b6',
    'b3 Bg7 Bb2 O-O e3 c5 | Be2 Bd3 c4 | e6 b6 Nc6',
    'h3 Bg7 c3 O-O Bf4 d6 | e3 Nbd2 Bh2 | c5 Nbd7 b6'
  ],

  // Goldsmith. Scegliere fra il centro largo e lo sviluppo dei pezzi leggeri.
  'e4 h5': [
    'd4 d5 exd5 Qxd5 Nc3 Qa5 | Nf3 Bc4 Bd3 | c6 Nf6 e6',
    'd4 g6 Nc3 Bg7 Nf3 d6 | Bc4 Be3 Be2 | Nf6 c6 Nd7',
    'd4 e6 Nf3 d5 Nc3 Nf6 e5 Nfd7 | Be3 Bd3 Be2 | c5 c6 a6',
    'Nf3 c5 d4 cxd4 Nxd4 Nc6 Nc3 g6 | Be3 Bc4 Be2 | Bg7 Nf6 d6',
    'Nf3 d6 d4 Nf6 Nc3 c6 | Bc4 Bd3 Be2 | e6 Qc7 g6',
    'Bc4 e6 Nf3 d5 exd5 exd5 Bb3 Nf6 | d4 d3 O-O | Bd6 Be7 c6',
    'Nc3 e5 Nf3 Nc6 Bc4 Bc5 O-O d6 | d3 Re1 a3 | Nf6 Be6 a6'
  ],

  // Picklepuss. Sfruttare il guadagno di tempo sul cavallo.
  'e4 h5 d4 Nf6': [
    'e5 Nd5 c4 Nb6 Nc3 d6 | Nf3 f4 Be3 | g6 e6 Bf5',
    'e5 Nd5 Nf3 d6 c4 Nb6 Nc3 g6 | Be2 Bd3 Be3 | Bg7 c6 Nc6',
    'Bd3 d5 e5 Ne4 Nd2 Nxd2 Bxd2 c5 | c3 Nf3 dxc5 | e6 g6 Nc6'
  ],

  // Montevideo. Contrastare il pedone avanzato con c5, e6 o il fianchetto.
  'd4 Nc6 d5 Nb8': [
    'e4 e5 Nf3 d6 Nc3 Nf6 | Be2 Bd3 h3 | Be7 Nbd7 g6',
    'e4 d6 Nf3 g6 Be2 Bg7 O-O Nf6 | Nc3 c4 Re1 | O-O c6 Nbd7',
    'e4 c5 Nc3 d6 | Nf3 f4 Be2 | g6 Nf6 a6',
    'e4 e6 c4 exd5 cxd5 d6 | Nf3 Nc3 Bd3 | Nf6 Be7 g6',
    'c4 c5 Nc3 d6 e4 g6 | Nf3 Be2 Bd3 | Bg7 Nf6 e6',
    'c4 e5 Nc3 Bc5 e3 d6 | Bd3 Nf3 a3 | Nf6 Ne7 a5',
    'c4 Nf6 Nc3 e6 e4 exd5 cxd5 d6 | Nge2 Bd3 Be3 | g6 Be7 Nbd7',
    'Nf3 d6 c4 Nf6 Nc3 g6 | e4 g3 Bg5 | Bg7 c6 Nbd7',
    'Nf3 f5 g3 Nf6 Bg2 g6 | O-O c4 Nc3 | Bg7 d6 c6',
    'g3 g6 Bg2 Bg7 Nf3 c5 | O-O c4 e4 | d6 Nf6 e6'
  ],

  // Zukertort, ala di re. Preparare f5 oppure portare il cavallo in f5.
  'Nf3 Nh6 d4 g6': [
    'e4 Bg7 Nc3 O-O Be2 d6 | O-O h3 Be3 | f5 c6 a6',
    'e4 d5 exd5 Nf5 c4 Bg7 | Be2 Nc3 Bd3 | O-O c6 Nd7',
    'c4 Bg7 Nc3 O-O e4 d6 | Be2 h3 Be3 | f5 c6 Nd7',
    'c4 Nf5 g3 Bg7 Bg2 O-O O-O c5 | d5 e3 Nc3 | d6 b6 e6',
    'g3 Bg7 Bg2 d5 O-O O-O | c4 b3 c3 | c6 a5 Nf5'
  ],

  // Zukertort, cavallo siciliano. Aprire il centro o preparare d4 con c3.
  'Nf3 Na6 e4 c5': [
    'd4 cxd4 Nxd4 d6 Nc3 Nf6 | Be2 Bc4 Be3 | g6 e6 Nc7',
    'd4 e6 d5 d6 Nc3 Nc7 | Bc4 Be2 a4 | Nf6 g6 Be7',
    'c3 d5 exd5 Qxd5 d4 Nf6 | Be2 Bd3 h3 | e6 g6 Nc7',
    'Bc4 e6 O-O d5 exd5 exd5 Bb3 Nf6 | d3 h3 c3 | Be7 Bd6 Nc7',
    'Nc3 d6 d4 cxd4 Nxd4 g6 | Be3 Bc4 Be2 | Bg7 Nc7 Bd7'
  ]
}

export function* continuations({ san }) {
  const key = san.join(' ')
  assert(Object.hasOwn(plans, key), 'Prefisso fuori piano ' + key)
  for (const row of plans[key]) {
    const [stem, first, second] = row.split(' | ').map(s => s.split(' '))
    assert([10, 12, 14].includes(san.length + stem.length + 2))
    const board = new Chess()
    const play = move => assert.equal(board.move(move, { strict: true }).san, move)
    for (const move of [...san, ...stem]) play(move)
    for (const a of first) {
      play(a)
      for (const b of second) {
        play(b)
        assert(!board.isGameOver())
        yield [...stem, a, b]
        board.undo()
      }
      board.undo()
    }
  }
}
