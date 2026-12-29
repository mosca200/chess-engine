import assert from 'node:assert/strict'
import { Chess } from '../qualita/base.mjs'

// La chiave identifica le mosse SAN del solo prefisso Lichess. Le righe sono
// continuazioni costruite a mano, distinte dal materiale di catalogo.
// Ogni riga contiene un tronco, alternative alla mossa successiva e
// possibili risposte. Il prodotto delle due liste dà i rami finali.
// I piani privilegiano il centro, lo sviluppo dei pezzi, il fianchetto e
// la sicurezza del re. Nessuna ricerca né scelta in base ai punteggi.
const plans = {
  // Anderssen. Usare a3 per sostenere b4 o per impedire un'inchiodatura.
  'a3': [
    'e5 c4 Nf6 Nc3 d5 cxd5 Nxd5 | g3 e3 d3 | Nc6 Be6 Be7',
    'e5 b4 d5 Bb2 Bd6 e3 Nf6 | c4 Nf3 d3 | O-O c6 Nbd7',
    'd5 d4 Nf6 Nf3 e6 c4 Be7 | Nc3 e3 g3 | O-O b6 c6',
    'd5 Nf3 Nf6 g3 g6 Bg2 Bg7 O-O O-O | d3 d4 c4 | e6 c6 Nbd7',
    'Nf6 b4 g6 Bb2 Bg7 Nf3 O-O e3 d6 | c4 d4 Be2 | Nbd7 c5 e5',
    'c5 e4 Nc6 Nf3 d6 Bb5 Bd7 O-O Nf6 | Re1 Nc3 d3 | g6 e6 Qc7',
    'c5 c4 Nc6 Nc3 g6 g3 Bg7 | Bg2 Nf3 e3 | d6 e6 Nf6',
    'g6 e4 Bg7 d4 d6 Nc3 Nf6 Nf3 O-O | Be2 Be3 h3 | c6 a6 Nbd7'
  ],
  'a3 a5 b4': [
    'axb4 Bb2 bxa3 Nxa3 Nf6 Nf3 e6 | e3 c4 g3 | d5 Be7 Nc6',
    'axb4 Bb2 bxa3 Nxa3 d5 Nf3 Nc6 | d4 e3 c4 | Nf6 Bf5 e6',
    'axb4 Bb2 Nc6 axb4 Rxa1 Bxa1 Nxb4 | e4 c4 Nf3 | d6 e6 Nf6',
    'd5 Bb2 Nf6 Nf3 e6 b5 Bd6 | c4 e3 g3 | O-O Nbd7 c6'
  ],

  // Carr. Strutture siciliane, francesi o con l'alfiere in g7.
  'e4 h6': [
    'd4 d5 exd5 Qxd5 Nc3 Qd8 | Nf3 Bf4 Bc4 | Nf6 c6 e6',
    'd4 g6 Nc3 Bg7 Nf3 d6 | Bc4 Be3 h3 | Nf6 a6 Nd7',
    'd4 c5 d5 d6 Nc3 Nf6 | Nf3 h3 Be2 | g6 e6 a6',
    'd4 e6 Nf3 d5 e5 c5 c3 Nc6 | Be2 Bd3 a3 | Bd7 Qb6 b6',
    'Nf3 d6 d4 Nf6 Nc3 c6 | Bc4 Bd3 h3 | e6 Qc7 Nbd7',
    'Nf3 Nc6 Bc4 e5 d3 Nf6 O-O Bc5 | c3 Nc3 Re1 | d6 O-O a6',
    'Nc3 c5 Nf3 Nc6 Bb5 e6 | d3 O-O Bc4 | Qc7 Nge7 d6',
    'Bc4 e6 Nf3 d5 exd5 exd5 Bb3 Nf6 | d4 d3 O-O | Bd6 Be7 c6'
  ],
  'e4 h6 d4 e5': [
    'dxe5 Nc6 Nf3 Qe7 Bf4 g5 Bg3 Bg7 | Nc3 Nbd2 Bb5 | Nxe5 h5 d6',
    'dxe5 Nc6 Nf3 Bc5 Nc3 Nge7 | Bc4 Be2 Bd3 | O-O Ng6 Bb4',
    'Nf3 exd4 Nxd4 Nf6 Nc3 Bb4 | Bd3 f3 Bc4 | O-O d6 c6',
    'c3 exd4 cxd4 d5 e5 c5 | Nf3 Be3 Nc3 | Nc6 b6 Be6'
  ],

  // Ware. Rispondere alle spinte laterali con l'occupazione del centro.
  'e4 a5': [
    'd4 d6 Nc3 Nf6 Nf3 g6 | Be3 Bc4 Be2 | Bg7 c6 Nc6',
    'd4 e6 Nc3 d5 e5 c5 Nf3 Nc6 | Be2 a3 Bd3 | Bd7 b6 Qb6',
    'd4 c6 Nf3 d5 exd5 cxd5 | Bd3 c4 Bf4 | Nf6 Nc6 e6',
    'd4 Nf6 e5 Nd5 c4 Nb6 Nc3 d6 | Nf3 f4 Be3 | g6 e6 Bf5',
    'Nf3 d5 exd5 Qxd5 Nc3 Qd8 | Bc4 d4 d3 | Nf6 e6 Nc6',
    'Nf3 c5 d4 cxd4 Nxd4 Nc6 Nc3 g6 | Be3 Bc4 Ndb5 | Bg7 Nf6 d6',
    'Nc3 e5 Nf3 Nc6 Bc4 Bc5 d3 d6 | Be3 O-O a3 | Nf6 h6 Be6',
    'Bc4 e5 Nf3 Nc6 O-O Nf6 d3 Be7 | Re1 Nc3 c3 | O-O d6 h6'
  ],
  'e4 a5 d4 Nc6': [
    'd5 Ne5 f4 Ng6 Nf3 e6 | Be3 Nc3 Bd3 | Nf6 b6 d6',
    'd5 Nb8 Nc3 e6 Nf3 Bb4 | Bd3 Be2 Bd2 | Nf6 d6 Ne7',
    'Nf3 d5 exd5 Qxd5 Nc3 Qd8 | Bd3 Bf4 Bc4 | Bg4 Nf6 e6',
    'Nc3 e5 dxe5 Nxe5 f4 Nc6 | Nf3 Nge2 Bc4 | d6 Nf6 Bc5'
  ],

  // Saragossa. Preparare d4, oppure mantenere il triangolo c3-d3-e4.
  'c3': [
    'e5 d4 exd4 cxd4 d5 Nc3 Nf6 | Nf3 Bg5 Bf4 | c6 Be7 Nc6',
    'e5 d4 e4 Bf4 d5 e3 Nf6 | c4 Nd2 h3 | c6 Be7 Bd6',
    'e5 d3 d5 Nf3 Nc6 g3 Nf6 Bg2 Be7 | O-O Nbd2 Qa4 | O-O a6 Be6',
    'd5 d4 Nf6 Nf3 c5 e3 Nc6 | Nbd2 Bd3 Be2 | e6 Qb6 b6',
    'Nf6 d4 g6 Bg5 Bg7 Nd2 O-O | e4 Ngf3 e3 | d6 c6 d5',
    'c5 e4 d5 exd5 Qxd5 d4 Nf6 Nf3 e6 | Be2 Be3 Na3 | Be7 Nc6 a6',
    'c5 d4 cxd4 cxd4 d5 Nc3 Nc6 | Nf3 Bf4 e3 | Nf6 e6 Bf5',
    'g6 e4 Bg7 d4 d6 Nf3 Nf6 Bd3 O-O | O-O h3 Nbd2 | c5 Nbd7 Nc6'
  ],

  // Valencia. Mettere al sicuro il re e preparare e4 o c4.
  'd3 e5 Nd2': [
    'd5 e4 Nf6 Ngf3 Nc6 | Be2 c3 g3 | Bd6 Be7 a5',
    'd5 Ngf3 Nc6 g3 Nf6 Bg2 Bd6 O-O O-O | e4 c4 c3 | Re8 Be6 h6',
    'd5 e4 d4 Ngf3 Nc6 | Be2 Nc4 c3 | f6 Nf6 Bd6',
    'Nc6 e4 Bc5 Ngf3 d6 Be2 Nf6 | O-O c3 Nb3 | O-O a6 Bb6',
    'Nc6 g3 g6 Bg2 Bg7 e4 d6 | Ne2 Ngf3 c3 | Nge7 Nf6 f5',
    'Nf6 Ngf3 Nc6 c3 d5 | Qc2 g3 b4 | Bd6 Be7 a6',
    'Nf6 e4 Bc5 Be2 d6 Ngf3 O-O | O-O c3 a4 | a5 c6 Re8',
    'g6 Ngf3 Bg7 e4 Nc6 | Be2 g3 c3 | d6 Nge7 Nf6'
  ],

  // Wade. Possibilità di cambio in f3 o di ritirata sulla diagonale h5-d1.
  'd4 d6 Nf3 Bg4': [
    'e4 Nf6 Nc3 e5 Be2 Nbd7 | O-O Be3 d5 | Be7 c6 a6',
    'e4 Nd7 Be2 e5 O-O Ngf6 | Nbd2 c3 d5 | Be7 c6 a6',
    'e4 Bxf3 Qxf3 Nc6 c3 e5 | Be2 Be3 Bb5 | Nf6 Be7 Qd7',
    'c4 Nf6 Nc3 Nbd7 e4 e5 | Be2 d5 Be3 | Be7 c6 a6',
    'c4 Bxf3 exf3 g6 Nc3 Bg7 | Be3 d5 Bd3 | Nf6 Nd7 e6',
    'c4 Nd7 Nc3 e5 e3 Ngf6 | Be2 Bd3 b3 | Be7 c6 g6',
    'g3 Bxf3 exf3 Nf6 Bg2 g6 | O-O c4 Nc3 | Bg7 c6 Nbd7',
    'Bf4 Nd7 e3 Ngf6 Be2 e6 | O-O c4 Nbd2 | Be7 c6 d5'
  ],

  // Canard. Struttura Stonewall o espansione con c4 e g3.
  'd4 Nf6 f4': [
    'd5 e3 e6 Nf3 c5 c3 Nc6 | Bd3 Nbd2 Be2 | Bd6 Be7 Qc7',
    'd5 Nf3 Bf5 e3 e6 | Bd3 c4 Be2 | c6 Nbd7 Be7',
    'd5 Nf3 c5 e3 Nc6 | c3 Bd3 Be2 | e6 Qb6 b6',
    'g6 Nf3 Bg7 e3 O-O Bd3 d6 | O-O c3 Nc3 | Nbd7 c5 Nc6',
    'g6 Nf3 Bg7 g3 d5 | Bg2 c3 c4 | O-O Nbd7 c6',
    'e6 Nf3 b6 e3 Bb7 | Bd3 Be2 c4 | Be7 c5 d5',
    'c5 d5 g6 Nc3 Bg7 e4 d6 | Nf3 Bd3 Be2 | O-O a6 Na6',
    'd6 Nf3 g6 Nc3 Bg7 e4 O-O | Bd3 Be2 Be3 | c5 Nc6 Nbd7'
  ],

  // Paleface. Sfruttare f3 per sostenere e4.
  'd4 Nf6 f3': [
    'g6 e4 d6 Nc3 Bg7 Be3 O-O | Qd2 Nge2 Bc4 | c6 Nbd7 Nc6',
    'g6 c4 Bg7 e4 d6 Nc3 O-O | Be3 Bg5 Nge2 | c5 Nc6 a6',
    'g6 e4 d5 e5 Nfd7 | f4 c3 Be3 | c5 Bg7 e6',
    'e6 e4 d5 e5 Nfd7 | f4 Be3 c3 | c5 Be7 b6',
    'e6 e4 c5 d5 d6 | c4 Nc3 Be3 | exd5 Be7 g6',
    'c5 d5 d6 e4 g6 | c4 Nc3 Be3 | Bg7 a6 Nbd7',
    'd5 c4 e6 Nc3 c5 e3 Nc6 | Bd3 Nge2 a3 | Be7 Bd6 a6',
    'd5 Bf4 e6 e3 Bd6 Bxd6 Qxd6 | c4 Nc3 Bd3 | c5 O-O Nbd7'
  ],

  // Döry. Sostenere il cavallo con d5 o preparargli una ritirata.
  'd4 Nf6 Nf3 Ne4': [
    'c4 d5 Nc3 Nxc3 bxc3 e6 | e3 Bf4 cxd5 | Be7 c6 Nd7',
    'c4 e6 e3 d5 Nc3 Nxc3 bxc3 c5 | Bd3 Be2 a4 | Nc6 Be7 Nd7',
    'c4 f5 g3 g6 Bg2 Bg7 | O-O Nc3 Nbd2 | O-O d6 e6',
    'e3 d5 Bd3 Nf6 O-O e6 | c4 b3 Nbd2 | Be7 Bd6 c5',
    'g3 d5 Bg2 g6 O-O Bg7 | c4 Nbd2 c3 | O-O c6 Bf5',
    'Nbd2 Nxd2 Bxd2 d5 e3 e6 | Bd3 Be2 c4 | Be7 Bd6 c5',
    'Bf4 d5 e3 e6 Bd3 Nf6 | O-O c4 c3 | Bd6 Be7 c5',
    'Nc3 Nxc3 bxc3 d5 e3 g6 | c4 Bd3 Be2 | Bg7 c6 e6'
  ],

  // Gunderam. Liberare la diagonale f8-a3 o giocare g6 e Bg7.
  'e4 e5 Nf3 Qe7': [
    'Bc4 d6 d3 c6 | Nc3 O-O c3 | Nf6 h6 g6',
    'Bc4 Nc6 Nc3 Nf6 d3 d6 | O-O Bg5 h3 | a6 Be6 g6',
    'd4 exd4 Qxd4 Nc6 Qe3 d6 | Nc3 Bc4 Bb5 | Nf6 h6 Bd7',
    'd4 d6 Nc3 Nf6 Be2 c6 | O-O Be3 h3 | g6 Nbd7 h6',
    'Nc3 c6 d4 d6 | Be2 Bc4 h3 | Nf6 g6 Nd7',
    'Nc3 Nf6 d4 exd4 Qxd4 Nc6 Qd3 d6 | Bg5 Be2 Be3 | g6 a6 Be6',
    'g3 d6 Bg2 Nc6 O-O g6 | d3 c3 Nc3 | Bg7 Nf6 Bd7',
    'd3 Nf6 g3 d6 Bg2 g6 | O-O c3 Nc3 | Bg7 h6 c6'
  ],

  // Lasker. Bloccare la spinta in h4 o predisporre la difesa dell'ala.
  'g3 h5': [
    'h4 d5 Bg2 e5 d3 Nc6 | Nf3 c4 c3 | Nf6 Be7 Be6',
    'h4 e5 Bg2 d5 c4 d4 | d3 b3 e3 | Nc6 Nf6 c5',
    'h4 Nf6 Bg2 g6 d4 Bg7 | c4 Nf3 c3 | O-O d6 d5',
    'd4 h4 gxh4 d5 Nf3 Nf6 | Bg2 Bf4 c4 | e6 c6 Nc6',
    'd4 d5 h4 Nf6 Bg2 e6 | c4 Nf3 Bg5 | c6 Be7 c5',
    'Bg2 h4 d4 hxg3 hxg3 Rxh1 Bxh1 d5 | c4 Nf3 Nc3 | Nf6 e6 c6',
    'Bg2 e5 h4 d5 d3 c6 | Nc3 c4 e4 | Nf6 Bd6 Be7',
    'Nf3 d5 h4 c5 Bg2 Nc6 | O-O c4 d3 | e6 Nf6 Bg4'
  ],

  // Lemming. Riportare il cavallo in gioco via c5 o c7.
  'e4 Na6': [
    'd4 c6 Nf3 Nc7 Nc3 d5 | Bd3 Be2 Bf4 | Nf6 Bg4 e6',
    'd4 c5 d5 d6 Nf3 g6 | Be2 c4 Nc3 | Bg7 Nc7 Nf6',
    'd4 e6 Nf3 d5 exd5 exd5 | Bd3 c4 Bf4 | Nf6 c6 Be7',
    'd4 g6 Nc3 Bg7 Nf3 d6 | Be2 Bc4 Be3 | c5 Nf6 c6',
    'Nf3 d6 d4 Nf6 Nc3 c6 | Bc4 Bd3 Be2 | Nc7 Bg4 e6',
    'Nf3 c5 Bxa6 bxa6 d4 cxd4 Qxd4 Bb7 | O-O Nc3 c4 | d6 Nf6 e6',
    'Nc3 c5 Nf3 Nc7 d4 cxd4 Nxd4 e6 | Be2 Bc4 Be3 | a6 d6 Nf6',
    'Bc4 e6 Nf3 d5 exd5 exd5 Bb3 Nf6 | d4 d3 O-O | c6 Be7 Bd6'
  ]
}

// L'ordine di generazione è fisso. Il sorteggio avviene a valle, dopo
// l'espansione. Una SAN non canonica segnala un errore nello schema.
export function* continuations({ san }) {
  const key = san.join(' ')
  assert(Object.hasOwn(plans, key), 'Prefisso fuori piano ' + key)
  for (const row of plans[key]) {
    const [stem, first, second] = row.split(' | ').map(s => s.split(' '))
    const board = new Chess()
    const play = move => assert.equal(board.move(move, { strict: true }).san, move)
    for (const move of [...san, ...stem]) play(move)
    for (const a of first) {
      play(a)
      for (const b of second) {
        play(b)
        yield [...stem, a, b]
        board.undo()
      }
      board.undo()
    }
  }
}
