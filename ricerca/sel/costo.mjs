import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { hrtime } from 'node:process'
import { gunzipSync } from 'node:zlib'
import { gameFromStart, legalAnswer, position } from '../banco/partite.mjs'
import { compare } from '../banco/risposta.mjs'
import { ora, sha } from '../pilota/archivio.mjs'
import { controllo, limiti } from '../pilota/partite.mjs'
import { validaIdentita } from './processi.mjs'

const file = new URL('../runs/P03-01-SEL/campione.json', import.meta.url)
const origine = new URL('../runs/P03-01/campione-1.json.gz', import.meta.url)
const impronta = '142c99ecc019cbba2a68e9ad9b5a1a44c232b740b6938ff16e4c1cd550981844'
const go = 'go nodes 262144'

export function estrai() {
  const bytes = readFileSync(origine)
  assert.equal(sha(bytes), impronta, 'Campione di addestramento diverso dal pilota')
  const { phase, games } = JSON.parse(gunzipSync(bytes))
  assert.equal(phase, 1)
  assert.equal(games.length, 480)
  games.sort((a, b) => a.id - b.id)
  for (const [i, g] of games.entries()) assert.equal(g.id, i + 1)
  const famiglie = Map.groupBy(games, g => g.family)
  assert.equal(famiglie.size, 10)
  const scelte = []
  for (const righe of famiglie.values()) {
    assert(righe.length >= 10)
    scelte.push(...righe.slice(0, 10))
  }
  scelte.sort((a, b) => a.id - b.id)
  return scelte.map(({ id, family, moves, bookPlies, rows }, i) => {
    const { ply, fen } = rows[5]
    assert(Number.isInteger(ply) && bookPlies < ply && ply < moves.length)
    return { indice: i + 1, id, famiglia: family, esempio: 6, ply, fen, mosse: moves.slice(0, ply),
      ordine: i % 2 ? 'CSSC' : 'SCCS' }
  })
}

function prepara(genera = false) {
  const righe = estrai()
  assert.equal(righe.length, 100)
  assert.equal(new Set(righe.map(r => r.fen)).size, 100)
  // L'indice 0 è riservato al riscaldamento. La validazione delle storie
  // avviene prima di creare i due processi, senza toccare il tratto misurato.
  const partite = righe.map(r => {
    const game = gameFromStart(r.mosse)
    assert.equal(game.board.fen(), r.fen)
    assert(!game.end() && !game.board.inCheck())
    return game
  })
  const testo = '[\n' + righe.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n]\n'
  if (genera) writeFileSync(file, testo, { flag: 'wx' })
  assert.equal(sha(readFileSync(file)), sha(testo))
  const righeUCI = [{ indice: 0, ordine: 'SCCS', mosse: [] }, ...righe]
  const giochi = [gameFromStart([]), ...partite]
  return { campione: sha(testo), prove: righeUCI.flatMap(r =>
    [...r.ordine].map(versione => ({ indice: r.indice, versione,
      position: position(r.mosse), partita: giochi[r.indice] }))) }
}

export function verificaTurno(r, prova, precedente) {
  const { versione, indice, partita } = prova
  assert.equal(r.versione, versione)
  assert.equal(r.indice, indice)
  assert.deepEqual(r.sent, [[...limiti.options, 'isready'].join('\n'), prova.position + '\nisready', go, 'isready'])
  assert(Number.isSafeInteger(r.daNs) && Number.isSafeInteger(r.aNs))
  assert(r.daNs >= (precedente?.aNs ?? 0) && r.aNs - r.daNs >= r.ns, 'Intervalli di costo incoerenti')
  controllo({ ...r, go: r.sent[2] })
  return legalAnswer(partita.board, r, limiti.mode, partita.history)
}

export async function misura(apri) {
  const { prove, campione } = prepara()
  const uci = {}
  const dati = { campione, identita: {}, inizio: ora(), risposte: [] }
  let errore
  try {
    for (const v of ['S', 'C']) {
      const sessione = uci[v] = await apri(v)
      validaIdentita(sessione.identita, v)
      dati.identita[v] = sessione.identita
    }
    assert.notEqual(dati.identita.S.pid, dati.identita.C.pid)
    const zero = hrtime.bigint()
    const adesso = () => Number(hrtime.bigint() - zero)
    for (const prova of prove) {
      const { versione, indice } = prova
      const m = uci[versione]
      m.sent.length = 0
      const daNs = adesso()
      await m.ready(limiti.options)
      const risposta = await m.search({ position: prova.position, go, timeoutMs: limiti.timeoutMs })
      const r = { indice, versione, daNs, aNs: adesso(), sent: m.sent.splice(0), ...risposta }
      dati.risposte.push(r)
      verificaTurno(r, prova, dati.risposte.at(-2))
    }
  } catch (e) {
    errore = e
  } finally {
    const uscite = await Promise.allSettled(Object.values(uci).map(m => m.close()))
    for (const x of uscite) if (x.status === 'rejected') errore ??= x.reason
  }
  dati.fine = ora()
  if (errore) {
    errore.datiCosto = dati
    throw errore
  }
  return dati
}

function distribuzione(lista) {
  const ordinati = lista.toSorted((a, b) => a - b)
  return [10, 50, 90].map(p => ordinati[Math.ceil(lista.length * p / 100) - 1])
}

function aggrega(righe) {
  const somma = k => righe.reduce((s, r) => s + r[k], 0)
  return { ricerche: righe.length, ns: somma('ns'), nodi: somma('nodi'),
    tempiNs: distribuzione(righe.map(r => r.ns)), nodiEffettivi: distribuzione(righe.map(r => r.nodi)),
    profondita: distribuzione(righe.map(r => r.profondita)),
    anticipi: righe.filter(r => r.nodi < limiti.nodes) }
}

export function confronto(nsS, nsC) {
  assert([nsS, nsC].every(n => Number.isSafeInteger(n) && n > 0))
  // La disuguaglianza esatta accetta anche il caso limite di +10%.
  return { costo: nsC / nsS - 1, passa: 10n * BigInt(nsC) <= 11n * BigInt(nsS) }
}

export function controlla(dati) {
  const { prove, campione } = prepara()
  assert.equal(dati.campione, campione)
  assert.equal(dati.risposte.length, prove.length)
  assert(Date.parse(dati.inizio) < Date.parse(dati.fine))
  for (const v of ['S', 'C']) validaIdentita(dati.identita[v], v)
  assert.notEqual(dati.identita.S.pid, dati.identita.C.pid)
  const prime = new Map(), turni = []
  for (const [i, r] of dati.risposte.entries()) {
    const c = verificaTurno(r, prove[i], dati.risposte[i - 1])
    const k = r.indice + r.versione
    if (prime.has(k)) compare(prime.get(k), r.lines, k)
    else prime.set(k, r.lines)
    turni.push({ indice: r.indice, versione: r.versione, ns: r.ns, nodi: c.nodes, profondita: c.decisions })
  }
  const riscaldamento = turni.slice(0, 4)
  const totale = v => aggrega(turni.slice(4).filter(r => r.versione === v))
  const S = totale('S'), C = totale('C')
  assert.equal(S.ricerche, 200)
  assert.equal(C.ricerche, 200)
  const { costo, passa } = confronto(S.ns, C.ns)
  const f = n => n.toFixed(3).replace('.', ',')
  const riga = (v, d) => '| ' + [v, f(d.ns / 1e9), d.nodi, d.nodiEffettivi.join(' / '),
    d.profondita.join(' / '), d.anticipi.length].join(' | ') + ' |'
  const markdown = [
    '## Costo isolato', '',
    'Su 100 posizioni, 200 ricerche per versione dopo quattro ricerche di riscaldamento escluse. ' +
      'Costo relativo di C **' + (costo >= 0 ? '+' : '') + f(100 * costo) + '%**. ' +
      (passa ? 'Superato il controllo sul costo.' : 'Costo eccessivo. Nessuna partita avviata.'), '',
    '| Versione | Secondi totali | Nodi totali | Nodi P10 / P50 / P90 | Semimosse P10 / P50 / P90 | Arresti anticipati |',
    '|---|---:|---:|---:|---:|---:|', riga('S', S), riga('C', C), '',
    'La decisione usa le somme in nanosecondi prima di arrotondare. [Metodo](COSTO.md) · [Campione](campione.json)'
  ].join('\n')
  return { S, C, riscaldamento, costo, passa, markdown }
}

if (import.meta.main) {
  assert(process.argv.length === 3 && ['genera', 'verifica'].includes(process.argv[2]))
  const { prove, campione } = prepara(process.argv[2] === 'genera')
  console.log('Campione di costo, 100 storie verificate, ' + prove.length + ' richieste pianificate. SHA-256 ' + campione)
}
