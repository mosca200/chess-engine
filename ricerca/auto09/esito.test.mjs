import assert from 'node:assert/strict'
import test from 'node:test'
import { programma } from './calendario.mjs'
import { confrontoModalita, riepilogo } from './esito.mjs'

const quota = 262144
const radici = Array.from({ length: 144 }, (_,i) => ({
  famiglia: 'f' + String(i % 24).padStart(2, '0'), chiave: i, fen: 'radice' + i, mosse: ['libro', String(i)]
}))

// Registri sintetici, senza arbitro né motori. A e C giocano la stessa
// prima mossa sulle radici 1 e 2. Solo sulla 1 il credito cambia la seconda.
function turno(g, engine, i, credito) {
  const tipo = ['R34','M'].includes(engine) ? i === 1 ? 'C' : 'A' : engine
  if (g.apertura <= 2 && i === 1)
    return tipo === 'A' ? { tipo, move: 'a2a3', a: 0, nodi: quota / 2 } : { tipo, move: 'a2a3' }
  const diversa = g.apertura <= 2 ? g.apertura === 1 && credito > 0 : tipo === 'A'
  return { tipo, move: diversa ? 'b2b3' : 'c2c3' }
}

function torneo(scelta = turno, durata = () => 2) {
  const partite = programma(radici).map(g => {
    const replies = [], tempi = [], conti = { [g.bianco]: 0, [g.nero]: 0 }
    let position = 'position startpos moves ' + g.mosse.join(' ')
    for (let i = 1; i <= durata(g); i++) for (const engine of [g.bianco, g.nero]) {
      const creditoPrima = conti[engine]
      const { tipo, move, a = 1, nodi = quota } = scelta(g, engine, i, creditoPrima)
      const traccia = tipo === 'A' ? { a, n: a === 0 ? nodi : 0, credito: creditoPrima } : null
      const creditoDopo = conti[engine] += quota - nodi
      const ns = g.id + i
      const lines = ['info depth 1 score cp 2 nodes 42 time ' + ns + ' pv ' + move]
      if (traccia) lines.push('info string auto03 ' + JSON.stringify(traccia))
      lines.push('info string total nodes ' + nodi + ' time ' + ns + ' peakbytes ' + ns + ' mode PVS',
        'bestmove ' + move)
      replies.push({ position, ply: replies.length + 3, engine, tipo, creditoPrima, creditoDopo,
        fen: position, options: [tipo], go: 'go nodes 262144', nodi, move, lines, traccia, ns })
      tempi.push([1, 0, ns])
      position += ' ' + move
    }
    return { ...g, replies, tempi, final: position, result: g.bianco === g.chi ? '1-0' : '0-1' }
  })
  const turni = partite.reduce((s,g) => s + g.replies.length, 0)
  const sim = { partite: partite.length, turni, riusi: 0, ricerche: turni,
    massimoPartite: 12, massimoRicerche: 12, nsDodici: 1, anomalie: 0 }
  return { partite, sim }
}

test('sei serie complete, conteggi per colore, prefissi contro C e divergenze disgiunte', () => {
  const { partite, sim } = torneo()
  for (const g of partite) if (g.apertura === 1 && g.chi === 'A' && g.avversario === 'C')
    g.result = g.bianco === 'A' ? '0-1' : '1-0'
  const { esito, sequenze, famiglie, confronto } = riepilogo(partite, sim)
  assert(esito.candidato && esito.comparabile)
  assert.equal(esito.primaria, 'R34-A')
  assert.deepEqual(Object.keys(esito.prove), ['R34-A','R34-C','R34-M','A-C','A-M','M-C'])
  assert.deepEqual(esito.minimo.ic, [100,100])
  assert.equal(esito.prove['A-C'].punti, 286)
  assert.equal(famiglie.totale['A-C'].bianco.vinte, 143)
  assert.equal(famiglie.perFamiglia.f00['A-C'].nero.perse, 1)
  assert.equal(famiglie.perFamiglia.f00['A-C'].nero.n, 6)
  assert.equal(confronto.diretto.M.partite, 288)
  assert.equal(confronto.globale.M.partite, 864)
  assert.equal(confronto.controA.R34.partite, 288)
  assert.equal(confronto.controC.M.partite, 288)
  const x = sequenze.totale
  assert.equal(x.identiche, 2)
  assert.equal(x.esitiCoincidenti, 286)
  assert.equal(x.modalitaDiversaMossaUguale, 4)
  assert.equal(x.partiteConModalitaDiversaMossaUguale, 4)
  assert.equal(x.divergenzeCreditoDiverso, 2)
  assert.equal(x.divergenzeModalitaDiversa, 284)
  assert.equal(x.divergenzeEntrambeDifferenze, 0)
  assert.equal(x.stessaModalitaCreditoDiversoMossaUguale, 2)
  assert.equal(sequenze.perFamiglia.f00.bianco.deltaPunti, 1)
  assert.equal(sequenze.perColore.nero.miglioriR34, 1)
  assert.equal(sequenze.dettaglio[0].divergenza.A.credito, quota / 2)
  assert.equal(sequenze.dettaglio[1].divergenza.ply, 6)
  assert.equal(sequenze.dettaglio[2].divergenza, null)
  assert(sequenze.coerenza.fraGiocatoriDiversi > 0)
})

test('ricampionamento per famiglia comune, minimo dentro ciascuna estrazione e pareggio escluso dalla candidatura', () => {
  const { partite, sim } = torneo()
  for (const g of partite) {
    const primaMeta = Number(g.famiglia.slice(1)) < 12
    if (g.avversario === 'A' ? !primaMeta : g.avversario === 'C' && primaMeta)
      g.result = g.bianco === g.chi ? '0-1' : '1-0'
  }
  const { esito } = riepilogo(partite, sim)
  const primaria = esito.prove['R34-A']
  assert.deepEqual([esito.seme, esito.repliche], [19081, 10000])
  assert.equal(primaria.percentuale, 50)
  assert(primaria.includePareggio && primaria.ic[1] > 50)
  assert.equal(esito.minimo.ic[1], 50)
  assert(esito.minimo.ic[0] < 50 && esito.minimo.includePareggio)
  assert.deepEqual(esito.prove['R34-C'], esito.prove['A-C'])
  assert.deepEqual(esito.supera, { A: false, C: false, M: true })
  assert(!esito.candidato)
  assert.deepEqual(riepilogo(partite.reverse(), sim).esito, esito)
})

test('candidatura distinta dall’incertezza, subordinata ai controlli e a tutti e tre i risultati', () => {
  const { partite, sim } = torneo()
  for (const g of partite) if (g.apertura !== 1 || g.bianco !== g.chi) g.result = '1/2-1/2'
  const { esito } = riepilogo(partite, sim)
  assert(esito.candidato && esito.minimo.includePareggio)
  assert.equal(esito.minimo.punti, 144.5)
  assert(!riepilogo(partite, { ...sim, anomalie: 1 }).esito.candidato)
  partite.find(g => g.bianco === 'R34' && g.nero === 'M' && g.apertura === 1).result = '1/2-1/2'
  assert(!riepilogo(partite, sim).esito.candidato)
})

test('la tolleranza include entrambi gli estremi anche con denominatori diversi', () => {
  const r = { A: 15, turni: 20, cambi: 7, transizioni: 10, nodi: 2000 }
  for (const segno of [-1,1]) {
    const m = { A: 30 + 2 * segno, turni: 40, cambi: 14 + segno, transizioni: 20, nodi: 4000 + 200 * segno }
    const { scarti, entroTolleranza } = confrontoModalita(r,m)
    assert.deepEqual(Object.values(scarti), [5 * segno, 5 * segno, 5 * segno])
    assert.deepEqual(Object.values(entroTolleranza), [true,true,true])
    for (const [k,v] of [['A','quotaAPP'],['cambi','cambiPP'],['nodi','nodiPercento']])
      assert.equal(confrontoModalita(r, { ...m, [k]: m[k] + segno }).entroTolleranza[v], false)
  }
})

test('solo il confronto diretto decide la comparabilità e un controllo lontano sospende il giudizio', () => {
  const cambiaM = diretto => torneo((g, engine, ...args) =>
    engine === 'M' && g.apertura > 2 && (g.chi === 'R34') === diretto ? { tipo: 'C', move: 'c2c3' } :
      turno(g, engine, ...args))
  const valuta = soloDiretto => {
    const { partite, sim } = cambiaM(soloDiretto)
    return riepilogo(partite, sim)
  }
  const interno = valuta(true)
  assert(!interno.esito.candidato && !interno.esito.comparabile)
  assert.match(interno.esito.sceltaContestuale, /sospeso/)
  const esterno = valuta(false)
  assert(esterno.esito.candidato && !esterno.confronto.globale.entroTolleranza.quotaAPP)
})

test('fasce per turno di arrivo, saldo riportato, scelte di A e consumo effettivo', () => {
  function profilo(g, engine, i, credito) {
    if (g.apertura !== 3) return turno(g, engine, i, credito)
    const tipo = g.avversario === 'M' && g.chi === 'R34' ?
      (i <= 3 || (i >= 21 && i <= 40) || i >= 61 ? 'A' : 'C') : turno(g, engine, i, credito).tipo
    const a = i <= 2 && tipo === 'A' ? 0 : i === 3 ? 2 : 1
    const nodi = a === 0 ? quota / 2 : i === 3 ? quota * 2 : i === 4 ? quota - 7 : quota
    return { tipo, a, nodi, move: tipo === 'A' ? 'b2b3' : 'c2c3' }
  }
  const { partite, sim } = torneo(profilo, g =>
    g.apertura === 3 && g.avversario === 'M' && g.chi === 'R34' ? 61 : 2)
  const { confronto: { diretto: d } } = riepilogo(partite, sim)
  assert.equal(d.R34.transizioni, 286 + 120)
  assert.equal(d.R34.arresti, 4)
  assert.equal(d.R34.estensioni, 2)
  assert.equal(d.R34.oltreQuota, 2)
  assert.equal(d.R34.sottoQuota, 6)
  assert.equal(d.R34.limiteProfonditaPrimaDelTetto, 2)
  assert.equal(d.R34.creditoResiduo, 14)
  assert.equal(d.fasce['1'].R34.frequenzaCambio, null)
  assert.equal(d.fasce['1'].scarti.cambiPP, null)
  assert.equal(d.fasce['2-20'].R34.creditoIniziale, quota)
  for (const k of ['21-40','41-60','61+']) {
    assert.equal(d.fasce[k].R34.cambi, 2)
    assert.equal(d.fasce[k].R34.creditoResiduo, 14)
    assert.equal(d.fasce[k].R34.transizioni, k === '61+' ? 2 : 40)
  }
})

test('campagna incompleta, colori duplicati, storico incoerente o righe UCI alterate bloccano le misure', () => {
  const { partite, sim } = torneo()
  assert.throws(() => riepilogo(partite.slice(1), sim))
  assert.throws(() => riepilogo([{ ...partite[1], id: 1 }, ...partite.slice(1)], sim))
  const g = partite.find(g => g.bianco === 'A' && g.nero === 'M' && g.apertura === 3)
  const q = g.replies[0]
  for (const i of [0,1,2]) {
    const riga = q.lines[i]
    q.lines[i] += ' alterata'
    assert.throws(() => riepilogo(partite, sim), /Divergenza UCI/)
    q.lines[i] = riga
  }
  const pari = partite.find(g => g.apertura === 2 && g.bianco === 'A' && g.nero === 'C')
  pari.result = '1/2-1/2'
  assert.throws(() => riepilogo(partite, sim), /Esiti diversi/)
})
