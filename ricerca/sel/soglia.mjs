import assert from 'node:assert/strict'
import { gameFromStart, startBoard } from '../banco/partite.mjs'
import { llr, limit } from '../selezione/sprt.mjs'

const celle = () => [0, 0, 0, 0, 0]
const risultati = ['0-1', '1/2-1/2', '1-0']
const soglia = valore => valore >= limit ? 'positiva' : valore <= -limit ? 'negativa' : null

// Mezzi punti per C. L'esito PGN è sempre dalla parte del Bianco.
function valore(g) {
  const n = risultati.indexOf(g.result)
  assert(n >= 0, 'Esito non valido alla partita ' + g.id)
  return g.bianco === 'C' ? n : 2 - n
}

function perID(games) {
  const indice = new Map()
  for (const g of games) {
    const { id } = g
    assert(Number.isInteger(id) && id >= 1 && id <= 640 && !indice.has(id), 'ID fuori calendario o ripetuto')
    assert.equal(g.coppia, Math.ceil(id / 2))
    assert.equal(g.bianco, id % 2 ? 'C' : 'S')
    assert.equal(g.nero, id % 2 ? 'S' : 'C')
    valore(g)
    indice.set(id, g)
  }
  return indice
}

// Una coppia pronta oltre una lacuna non contribuisce nemmeno in parte.
// Alla chiusura della lacuna ogni passaggio è valutato singolarmente.
// La decisione così ricalcolata non dipende dal salvataggio del cursore.
function percorso(indice, andamento) {
  const conteggi = celle()
  let prefisso = 0, rapporto = 0, esito = 'in corso'
  for (let id = 1; id <= 639; id += 2) {
    const a = indice.get(id), b = indice.get(id + 1)
    if (!a || !b) break
    const n = valore(a) + valore(b)
    conteggi[n]++
    prefisso++
    rapporto = llr(conteggi)
    assert(Number.isFinite(rapporto))
    andamento?.push({ coppia: prefisso, puntiC: n / 2, conteggi: [...conteggi], llr: rapporto })
    const raggiunta = soglia(rapporto)
    if (raggiunta || prefisso === 320) {
      esito = raggiunta ?? 'inconcludente'
      break
    }
  }
  return { stop: esito !== 'in corso', esito, prefisso, llr: rapporto, conteggi }
}

export function decisione(games) {
  return percorso(perID(games))
}

function bilancio(games) {
  const partite = games.length
  const conti = [0, 0, 0]
  for (const g of games) conti[valore(g)]++
  const [sconfitte, patte, vittorie] = conti
  const punti = vittorie + patte / 2
  return { partite, vittorie, patte, sconfitte, punti, percentuale: partite ? 100 * punti / partite : null }
}

function suddividi(games) {
  return { totale: bilancio(games), bianco: bilancio(games.filter(g => g.bianco === 'C')),
    nero: bilancio(games.filter(g => g.nero === 'C')) }
}

function blocco(games) {
  const conteggi = celle()
  for (let i = 0; i < games.length; i += 2) {
    const a = games[i], b = games[i + 1]
    assert.equal(a.coppia, b.coppia)
    for (const k of ['famiglia', 'eco', 'fonte', 'mosse', 'fen', 'chiave'])
      assert.deepEqual(a[k], b[k], 'Aperture discordanti alla coppia ' + a.coppia)
    conteggi[valore(a) + valore(b)]++
  }
  const gruppi = Map.groupBy(games, g => g.famiglia)
  const famiglie = [...gruppi.keys()].sort().map(famiglia => {
    assert.match(famiglia, /^[a-z]+$/)
    return { famiglia, ...suddividi(gruppi.get(famiglia)) }
  })
  const dati = suddividi(games)
  assert.equal(dati.totale.punti, conteggi.reduce((s, c, i) => s + c * i / 2, 0))
  return { coppie: games.length / 2, conteggi, ...dati, famiglie }
}

const numero = x => String(x).replace('.', ',')
const decimali = (x, n) => numero(Number(x.toFixed(n)))
function tabella(dati) {
  const riga = (nome, g) => '| ' + [nome, g.vittorie, g.patte, g.sconfitte, numero(g.punti),
    decimali(g.percentuale, 3) + '%'].join(' | ') + ' |'
  return [
    'Pentanomiale di C per 0 / ½ / 1 / 1½ / 2 punti a coppia, nell’ordine **' + dati.conteggi.join(' / ') + '**.',
    '',
    '| C | Vittorie | Patte | Sconfitte | Punti | Punteggio |',
    '|---|---:|---:|---:|---:|---:|',
    riga('Totale', dati.totale), riga('Bianco', dati.bianco), riga('Nero', dati.nero), '',
    '| Famiglia | V | P | S | Punti | Punteggio | Punti C Bianco | Punti C Nero |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    ...dati.famiglie.map(f => riga(f.famiglia, f.totale) + ' ' + numero(f.bianco.punti) + '/' +
      f.bianco.partite + ' | ' + numero(f.nero.punti) + '/' + f.nero.partite + ' |')
  ]
}

function testo({ decisione: d, andamento, valide, extra }) {
  const estremi = [Math.min, Math.max].map(op => andamento.find(x => x.llr === op(...andamento.map(y => y.llr))))
  const tappe = andamento.filter(x => x.coppia % 20 === 0 || x.coppia === 1 ||
    x.coppia >= d.prefisso - 1 || estremi.includes(x))
  return [
    '## Decisione sul prefisso di calendario', '',
    '**Selezione ' + d.esito + '**. ' +
      (d.esito === 'inconcludente' ? 'Nessuna soglia raggiunta in 320 coppie.' :
        'Primo attraversamento alla coppia ' + d.prefisso + '.') +
      ' Il rapporto logaritmico di verosimiglianza (LLR) dal lato di C è ' + decimali(d.llr, 9) +
      '. Il prefisso comprende gli ID da 1 a ' + 2 * d.prefisso + '.', '',
    'SPRT pentanomiale con ipotesi logistiche 0 e +30 Elo e rischi nominali del 5% per lato. ' +
      'Soglie ±ln(19), circa ±' + decimali(limit, 9) + '. I confronti precedono gli arrotondamenti. ' +
      'Le aperture della stessa famiglia possono dare esiti correlati. I rischi nominali del modello ' +
      'non garantiscono gli stessi tassi di errore su queste famiglie.', '',
    '| Coppie incluse | LLR |',
    '|---:|---:|',
    ...tappe.map(x => '| ' + x.coppia + ' | ' + decimali(x.llr, 9) + ' |'), '',
    '### Coppie valide per la decisione (' + valide.coppie + ')', '',
    ...tabella(valide), '',
    '### Coppie ulteriori (' + extra.coppie + ')', '',
    ...(extra.coppie ? [
      'Sono gli ID da ' + (2 * d.prefisso + 1) + ' a ' + (2 * (d.prefisso + extra.coppie)) +
      '. Erano già assegnati alla decisione e restano esclusi dal LLR.', '',
      ...tabella(extra)
    ] : ['Nessuna partita oltre il prefisso.']), ''
  ].join('\n')
}

export function rendiconto(games) {
  const indice = perID(games), andamento = []
  const d = percorso(indice, andamento)
  assert(d.stop && games.length % 2 === 0, 'Decisione non definitiva o coppie incomplete')
  const ordinate = Array.from({ length: indice.size }, (_, i) => {
    assert(indice.has(i + 1), 'Lacuna nel calendario finale')
    return indice.get(i + 1)
  })
  const valide = blocco(ordinate.slice(0, d.prefisso * 2))
  const extra = blocco(ordinate.slice(d.prefisso * 2))
  assert.deepEqual(valide.conteggi, d.conteggi)
  const dati = { decisione: d, andamento, valide, extra }
  return { ...dati, markdown: testo(dati) }
}

// Si accetta il formato prodotto da renderPGN. Si verificano i tag originali
// prima che loadPgn possa sovrascrivere Result o un'altra intestazione.
function leggiPGN(testo, calendario) {
  const [testata, mosse, ...resto] = testo.split('\n\n')
  assert(mosse && !resto.length)
  const tag = new Map()
  for (const riga of testata.split('\n')) {
    const m = riga.match(/^\[(\w+) "([^"]+)"\]$/)
    assert(m && !tag.has(m[1]), 'Tag PGN mancante o ripetuto')
    tag.set(m[1], m[2])
  }
  const id = Number(tag.get('Round')), r = calendario[id - 1]
  assert(r && r.id === id && String(id) === tag.get('Round'))
  const result = tag.get('Result'), reason = tag.get('Termination')
  assert.equal(tag.size, 8)
  for (const [k, v] of Object.entries({ Event: 'PVS go nodes 262144', Site: 'Locale',
    Date: '????.??.??', White: r.bianco, Black: r.nero })) assert.equal(tag.get(k), v)
  assert(reason && risultati.includes(result) && mosse.trimEnd().split(/\s+/).at(-1) === result)
  const board = startBoard()
  board.loadPgn(testo, { strict: true })
  const storia = board.history({ verbose: true })
  assert(storia.length > r.mosse.length)
  assert.deepEqual(storia.slice(0, r.mosse.length).map(x => x.lan), r.mosse)
  assert.equal(storia[r.mosse.length].before, r.fen)
  assert.equal(board.getHeaders().Result, result)
  if (result !== '1/2-1/2') {
    assert.equal(reason, 'matto')
    assert(board.isCheckmate())
    assert.equal(result, board.turn() === 'b' ? '1-0' : '0-1')
  } else {
    // Solo per la patta che richiede il controllo di tutte le mosse legali
    // si riutilizza il criterio di posizione morta dell'arbitro del pilota.
    if (reason === 'stallo') assert(board.isStalemate())
    else if (reason === 'materiale insufficiente') assert(board.isInsufficientMaterial())
    else if (reason === 'reclamo per 50 mosse') assert(board.isDrawByFiftyMoves())
    else if (reason === 'reclamo per triplice ripetizione') assert(board.isThreefoldRepetition())
    else {
      assert.equal(reason, 'materiale insufficiente dopo ogni mossa')
      assert.deepEqual(gameFromStart(storia.map(m => m.lan)).end(), { reason, result })
    }
  }
  return { ...r, result }
}

export function verificaPGN(text, calendario) {
  const parti = text.replaceAll('\r\n', '\n').trim().split(/\n\n(?=\[Event ")/)
  const games = parti.map(t => leggiPGN(t, calendario))
  const risultato = rendiconto(games)
  // Secondo conteggio diretto dal segno del risultato PGN, senza utilizzare
  // la coda, l'ordine di arrivo o i contatori salvati durante la selezione.
  const esiti = games.sort((a, b) => a.id - b.id).map(g => risultati.indexOf(g.result))
  const conta = celle()
  for (let i = 0; i < esiti.length; i += 2) {
    conta[2 + esiti[i] - esiti[i + 1]]++
    const v = llr(conta)
    assert.equal(risultato.andamento[i / 2].llr, v)
    if (v >= limit || v <= -limit || i === 638) {
      assert.equal(risultato.decisione.prefisso, 1 + i / 2)
      assert.deepEqual(risultato.decisione.conteggi, conta)
      return risultato
    }
  }
  assert.fail('PGN privo della prima decisione')
}
