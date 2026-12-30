import assert from 'node:assert/strict'
import { referee, renderPGN } from '../banco/partite.mjs'
import { pgn } from '../auto02/partite.mjs'
import { ora } from '../pilota/archivio.mjs'
import { limiti } from '../auto01/coda.mjs'

export const go = 'go nodes 262144'
const quota = limiti.nodes
const piano = r => ({ round: r.id, white: r.bianco, black: r.nero, opening: r.mosse,
  options: limiti.options, timeoutMs: limiti.timeoutMs, go })

// Il libro non genera crediti. Il saldo è sempre individuale e rappresenta
// le visite ancora disponibili PRIMA di ricevere la quota del turno attuale.
export function nuovoConto() {
  return { credito: 0, spese: 0, turni: 0 }
}

export function paga(conto, tipo, risposta) {
  const { nodes, levels, traccia: t } = risposta
  assert(['A','C','H'].includes(tipo))
  assert.equal(t.credito, conto.credito)
  const p = levels.find(l => l.nodes >= 65536 && l.nodes < quota && l.depth < 128)
  assert.equal(t.d, p?.depth ?? 0)
  assert.equal(t.n, p?.nodes ?? 0)
  assert([0,1,2].includes(t.a))
  let h = 1
  if (p && p.depth > 1) {
    if (p.move === levels[p.depth - 2].move) h = 0
    else if (conto.credito >= quota) h = 2
  }
  assert.equal(t.h, h)
  if (tipo === 'H') assert.equal(t.a, h)
  if (!p || tipo === 'C') assert.equal(t.a, 1)
  if (t.a === 2) assert(conto.credito >= quota, 'Estensione senza credito pregresso')
  const tetto = [t.n, quota, 2 * quota][t.a]
  assert(Number.isSafeInteger(nodes) && nodes > 0 && nodes <= tetto)
  assert(nodes === tetto || levels.length === 128, 'Arresto anticipato')
  if (t.a === 0) assert.equal(levels.length, t.d)
  const creditoPrima = conto.credito
  const creditoDopo = creditoPrima + quota - nodes
  // Totale indipendente dal saldo di cassa, anche se il livello è interrotto.
  const spese = conto.spese + nodes, turni = conto.turni + 1
  assert(Number.isSafeInteger(spese) && spese <= quota * turni)
  assert.equal(creditoDopo, quota * turni - spese)
  assert(creditoDopo >= 0)
  Object.assign(conto, { spese, turni, credito: creditoDopo })
  return { tipo, creditoPrima, creditoDopo, nodi: nodes, traccia: t }
}

function richiesta(stato) {
  const q = stato.ref.request()
  const credito = stato.conti[q.engine].credito
  return { ...q, options: q.engine === 'C' ? [] : ['credito ' + credito] }
}

function applica(stato, q, raw) {
  const { ref, conti, valuta, model } = stato
  const conto = conti[q.engine]
  const v = valuta(raw, q.engine, conto.credito, model)
  const move = ref.apply({ lines: v.canoniche, ns: raw.ns })
  assert.equal(v.move, move)
  return { ...q, ...raw, ...paga(conto, q.engine, v), move }
}

// Un solo percorso per i turni in diretta, per le riprese e per il
// ricalcolo offline. Si ricavano i saldi da zero verificando ogni addebito.
export function ricostruisci(g, r, contesto, regole) {
  for (const [k,v] of Object.entries(r)) assert.deepEqual(g[k], v)
  for (const k of ['impronta','eseguibili','pesi','modello']) assert.deepEqual(g[k], contesto[k])
  assert.equal(g.go, go)
  assert.deepEqual(g.options, limiti.options)
  assert.equal(g.tempi.length, g.replies.length)
  const ref = referee(piano(r), { ...limiti, nodes: 2 * quota })
  const conti = { [r.bianco]: nuovoConto(), [r.nero]: nuovoConto() }
  const stato = { ref, conti, ...regole }
  assert.equal(ref.board.fen(), r.fen)
  for (const reply of g.replies) {
    assert(!ref.end(), 'Turno dopo il termine')
    const { lines, ns } = reply
    assert.deepEqual(applica(stato, richiesta(stato), { lines, ns }), reply)
  }
  if (g.result) {
    assert(g.replies.length && g.result !== '*' && g.inizio <= g.fine)
    const end = ref.end()
    assert.deepEqual(end, { result: g.result, reason: g.reason })
    assert.equal(ref.board.fen(), g.final)
    assert.equal(renderPGN(ref, piano(r), end), g.pgn)
  } else assert(!ref.end(), 'Posizione terminale senza esito')
  return stato
}

export async function esegui(g, stato, motori, sessione, timer, persisti, fermo) {
  let scambio
  try {
    await Promise.all([g.bianco, g.nero].map(async tipo => {
      const m = motori[tipo]
      await m.ready(limiti.options)
      assert.deepEqual(m.sent.splice(0), [[...limiti.options, 'isready'].join('\n')])
    }))
    g.inizio ??= ora()
    while (!fermo()) {
      const q = richiesta(stato), m = motori[q.engine]
      scambio = q
      const raw = await m.search(q)
      const fine = timer()
      scambio = { ...q, ...raw }
      assert.deepEqual(m.sent.splice(0), [[...q.options, q.position, 'isready'].join('\n'), go, 'isready'])
      const reply = applica(stato, q, raw)
      g.replies.push(reply)
      g.tempi.push([sessione, m.invio(), fine])
      const end = stato.ref.end()
      if (end) {
        assert(end.result !== '*')
        Object.assign(g, end, { fine: ora(), final: stato.ref.board.fen() })
        g.pgn = pgn(g, stato.ref)
      }
      persisti(g)
      if (end) return g
    }
    return null
  } catch (e) {
    e.partita = g
    e.richiesta = scambio
    throw e
  }
}
