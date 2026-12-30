import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'

function puntiC(g) {
  assert(['1-0', '0-1', '1/2-1/2'].includes(g.result), 'Esito incompleto alla partita ' + g.id)
  if (g.result === '1/2-1/2') return 0.5
  return Number((g.result === '1-0' ? g.bianco : g.nero) === 'C')
}

function bilancio(partite) {
  const punteggi = partite.map(puntiC)
  const vittorie = punteggi.filter(n => n === 1).length
  const patte = punteggi.filter(n => n === 0.5).length
  const sconfitte = punteggi.length - vittorie - patte
  const punti = vittorie + patte / 2
  return { partite: punteggi.length, vittorie, patte, sconfitte, punti, percentuale: 100 * punti / punteggi.length }
}

function perColore(partite) {
  return {
    bianco: bilancio(partite.filter(g => g.bianco === 'C')),
    nero: bilancio(partite.filter(g => g.nero === 'C'))
  }
}

// Una famiglia porta sempre con sé le sue dieci coppie. Sommare i venti
// esiti prima del campionamento conserva anche le estrazioni ripetute.
function intervallo(famiglie) {
  const seme = 53101, campioni = 10000, ranghi = [250, 9750]
  const estrai = random(seme)
  const punteggi = famiglie.map(f => 2 * f.punti)
  const istogramma = Array(801).fill(0)
  for (let i = 0; i < campioni; i++) {
    let n = 0
    for (let j = 0; j < 20; j++) n += punteggi[Math.floor(20 * estrai())]
    istogramma[n]++
  }
  const limiti = ranghi.map(rango => {
    let cumulata = 0
    return istogramma.findIndex(numero => (cumulata += numero) >= rango)
  })
  assert(limiti[0] >= 0 && limiti[1] >= limiti[0])
  return { generatore: 'Mulberry32', seme, campioni, ranghi, ordine: famiglie.map(f => f.famiglia),
    istogrammaMezziPunti: istogramma, limitiMezziPunti: limiti }
}

const numero = x => String(x).replace('.', ',')
const quota = x => numero(x) + '%'

function tabella(analisi, distinta, perditaRidotta) {
  const { totale, bianco, nero, famiglie, inferiore, superiore, verdetto } = analisi
  const riga = (tipo, g) => '| ' + [tipo, g.vittorie, g.patte, g.sconfitte,
    numero(g.punti), quota(g.percentuale)].join(' | ') + ' |'
  return [
    '## Sfida indipendente', '',
    'C ottiene **' + numero(totale.punti) + ' punti su 400 (' + quota(totale.percentuale) +
      ')**. Intervallo descrittivo al 95% da **' + quota(inferiore) + ' a ' + quota(superiore) + '**.',
    '',
    'Il segnale è **' + verdetto + '**. ' +
      (!distinta ? 'Il ciclo non ha prodotto una variante distinta.' :
        perditaRidotta ? 'La perdita di validazione diminuisce.' : 'La perdita di validazione non diminuisce.') +
      (inferiore === superiore ? ' L’intervallo è degenere.' :
        inferiore > 50 ? ' Il limite inferiore supera il 50%.' : ' Il limite inferiore non supera il 50%.'),
    '',
    '| C | Vittorie | Patte | Sconfitte | Punti | Punteggio |',
    '|---|---:|---:|---:|---:|---:|',
    riga('Totale', totale), riga('Bianco', bianco), riga('Nero', nero), '',
    '| Famiglia | V | P | S | Punti | Punteggio | C Bianco | C Nero |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    ...famiglie.map(f => riga(f.famiglia, f) + ' ' + quota(f.bianco.percentuale) +
      ' | ' + quota(f.nero.percentuale) + ' |'),
    '',
    'Ogni famiglia comprende dieci coppie a colori invertiti. L’intervallo usa 10.000 campioni di 20 ' +
      'famiglie intere con reinserimento, ordine ASCII, Mulberry32 con seme 53101 e ranghi 250 e 9.750 da uno.',
    ''
  ].join('\n')
}

export function analisiSfida(games, metrics, model) {
  assert.equal(games.length, 400)
  assert(Number.isFinite(metrics.lossS) && Number.isFinite(metrics.lossC))
  assert.equal(typeof model.distinct, 'boolean')
  const coppie = [], radici = new Set()
  for (let i = 0; i < 400; i += 2) {
    const a = games[i], b = games[i + 1], coppia = 1 + i / 2
    assert.deepEqual([a.id, b.id, a.coppia, b.coppia], [601 + i, 602 + i, coppia, coppia])
    assert.deepEqual([a.fase, b.fase, a.bianco, a.nero, b.bianco, b.nero], [3, 3, 'C', 'S', 'S', 'C'])
    assert.match(a.famiglia, /^[a-z]+$/)
    for (const k of ['famiglia', 'eco', 'fonte', 'mosse', 'fen', 'chiave', 'riserva'])
      assert.deepEqual(a[k], b[k], 'Aperture discordanti nella coppia ' + coppia)
    assert(a.chiave && !radici.has(a.chiave), 'Radice duplicata o mancante')
    radici.add(a.chiave)
    coppie.push({ coppia, famiglia: a.famiglia, eco: a.eco, fonte: a.fonte,
      bianco: { id: a.id, result: a.result, punti: puntiC(a) },
      nero: { id: b.id, result: b.result, punti: puntiC(b) },
      ...bilancio([a, b]) })
  }
  const gruppi = Map.groupBy(games, g => g.famiglia)
  assert.equal(gruppi.size, 20)
  const famiglie = [...gruppi.keys()].sort().map(famiglia => {
    const gruppo = gruppi.get(famiglia)
    assert.equal(gruppo.length, 20)
    return { famiglia, ...bilancio(gruppo), ...perColore(gruppo) }
  })
  const distribuzioneCoppie = [0, 0.5, 1, 1.5, 2].map(punti =>
    ({ punti, numero: coppie.filter(c => c.punti === punti).length }))
  const totale = bilancio(games)
  assert.equal(famiglie.reduce((s, f) => s + f.punti, 0), totale.punti)
  assert.equal(distribuzioneCoppie.reduce((s, d) => s + d.punti * d.numero, 0), totale.punti)
  const bootstrap = intervallo(famiglie)
  const [inferiore, superiore] = bootstrap.limitiMezziPunti.map(n => 100 * n / 800)
  const perditaRidotta = metrics.lossC < metrics.lossS
  const promettente = model.distinct && perditaRidotta && inferiore > 50 && superiore > inferiore
  const negativo = model.distinct && superiore < 50 && superiore > inferiore
  const verdetto = promettente ? 'promettente' : negativo ? 'negativo' : 'inconcludente'
  const analisi = { totale, ...perColore(games), coppie, distribuzioneCoppie, famiglie,
    bootstrap, inferiore, superiore, promettente, verdetto }
  return { ...analisi, markdown: tabella(analisi, model.distinct, perditaRidotta) }
}
