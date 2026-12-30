import assert from 'node:assert/strict'
import { startBoard } from '../banco/partite.mjs'
import { positionKey, recordPosition } from '../banco/ripetizioni.mjs'

// Come l'arbitro del banco, termina subito sulle patte reclamabili. Una difesa
// dichiarabile per ripetizione o 50 mosse viene verificata giocandola sulla
// copia con la storia del ramo. Il matto precede ogni altro esito.
function mattoOContinua(board, ripetizioni) {
  if (board.isCheckmate()) return true
  assert(!board.isStalemate(), 'Stallo')
  assert(!board.isInsufficientMaterial(), 'Materiale insufficiente')
  assert(!board.moves().every(m => {
    board.move(m)
    const morta = board.isInsufficientMaterial()
    board.undo()
    return morta
  }), 'Materiale insufficiente dopo ogni mossa')
  assert(ripetizioni < 3, 'Reclamo per triplice ripetizione')
  assert(!board.isDrawByFiftyMoves(), 'Reclamo per 50 mosse')
  return false
}

function uci(m) {
  assert(typeof m === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m), 'Mossa non UCI')
  return m
}

// Solo la storia precedente ad A e il certificato. Ogni difesa compare
// esattamente una volta. Si conserva la prima linea più lunga in ordine UCI.
export function verifica(mosse, a, prova, modo) {
  assert(Array.isArray(mosse) && (modo === 'F' || modo === 'P'))
  const board = startBoard()
  const storia = new Map()
  recordPosition(storia, board)
  const esito = { san: [], linea: [], profondita: 0, tranquille: 0, difese: 0, foglie: 0, nodi: 0 }

  function gioca(m, attacco = false) {
    const mossa = board.move(uci(m))
    assert.equal(mossa.lan, m)
    const matto = mattoOContinua(board, recordPosition(storia, board))
    assert(attacco || !matto, 'Matto precedente o del difensore')
    return { mossa, matto }
  }

  for (const m of mosse) gioca(m)
  const ramo = [gioca(a).mossa]
  esito.nodi++ // Posizione dopo A, esclusa la ricostruzione della storia.
  function ritira() {
    const chiave = positionKey(board.fen())
    const n = storia.get(chiave)
    if (n === 1) storia.delete(chiave)
    else storia.set(chiave, n - 1)
    board.undo()
    ramo.pop()
  }

  function visita(nodo, profondita, disponibile) {
    assert.deepEqual(Object.keys(nodo).sort(), ['d', 'm'])
    assert(Array.isArray(nodo.d), 'Difese mancanti')
    const { mossa, matto } = gioca(nodo.m, true)
    ramo.push(mossa)
    esito.nodi++
    if (!board.inCheck() && !mossa.captured && !mossa.promotion) {
      assert(disponibile, 'Mossa tranquilla non ammessa')
      disponibile = false
      esito.tranquille++
    }
    if (matto) {
      assert.equal(nodo.d.length, 0, 'Difese dopo il matto')
      esito.foglie++
      if (profondita > esito.profondita) {
        esito.profondita = profondita
        esito.linea = ramo.map(m => m.lan)
        esito.san = ramo.map(m => m.san)
      }
    } else {
      assert(profondita < 3, 'Nessun matto entro tre mosse')
      const legali = board.moves({ verbose: true }).map(m => m.lan).sort()
      const risposte = new Map()
      for (const d of nodo.d) {
        assert.deepEqual(Object.keys(d).sort(), ['m', 'p'])
        assert(!risposte.has(uci(d.m)), 'Difesa duplicata')
        risposte.set(d.m, d.p)
      }
      assert.deepEqual([...risposte.keys()].sort(), legali, 'Elenco difese incompleto o illegale')
      for (const m of legali) {
        ramo.push(gioca(m).mossa)
        esito.difese++
        esito.nodi++
        visita(risposte.get(m), profondita + 1, disponibile)
        ritira()
      }
    }
    ritira()
  }

  visita(prova, 1, modo === 'P')
  return esito
}
