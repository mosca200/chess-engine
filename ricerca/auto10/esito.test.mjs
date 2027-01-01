import assert from 'node:assert/strict'
import test from 'node:test'
import { programma } from './calendario.mjs'
import { confrontoAzioni, riepilogo } from './esito.mjs'

const T = 262144
const serie = ['A-B1','A-B2','B1-C','B2-C','A-C']
const patta = '1/2-1/2'
const vittoria = g => g.bianco === g.chi ? '1-0' : '0-1'
const sconfitta = g => g.bianco === g.chi ? '0-1' : '1-0'

// Registri sintetici, senza archivio, arbitro o motori.
function torneo(scelta = () => ({}), durata = 1) {
  const radici = Array.from({ length: 144 }, (_,i) => ({
    famiglia: 'f' + String(i % 24).padStart(2,'0'), chiave: i, fen: 'radice' + i, mosse: ['libro',String(i)]
  }))
  const partite = programma(radici)
  let turni = 0
  for (const g of partite) {
    const { bianco, nero } = g, k = g.chi + '-' + g.avversario
    g.replies = []
    g.tempi = []
    const conti = { [bianco]: 0, [nero]: 0 }
    for (let t = 1; t <= durata; t++) for (const engine of [bianco,nero]) {
      const creditoPrima = conti[engine]
      const { a = 1, nodi = T, utile = true, richiesta = a } = scelta(k, engine, t, g)
      const traccia = engine === 'C' ? null : { d: utile ? 10 : 0, n: utile ? (a === 0 ? nodi : T/4) : 0,
        a, credito: creditoPrima }
      const estrazione = engine.startsWith('B') ? { richiesta, fascia: Math.min(3, Math.floor(creditoPrima/T)) } : null
      const creditoDopo = conti[engine] += T - nodi
      g.replies.push({ engine, tipo: engine === 'C' ? 'C' : 'A', creditoPrima, creditoDopo,
        nodi, traccia, effettiva: a, estrazione })
      g.tempi.push([1,0,1])
      turni++
    }
    g.result = vittoria(g)
  }
  const sim = { partite: partite.length, turni, riusi: 0, ricerche: turni,
    massimoPartite: 12, massimoRicerche: 12, nsDodici: 1, anomalie: 0 }
  return { partite, sim }
}

test('cinque serie e due medie appaiate per famiglia e colore', () => {
  const { partite, sim } = torneo()
  for (const g of partite) {
    if (g.apertura === 1 && g.bianco === 'B1') g.result = sconfitta(g)
    if (g.bianco === 'B2') g.result = patta
  }
  const { esito, famiglie } = riepilogo(partite, sim)
  assert.deepEqual([esito.primaria, esito.seme, esito.repliche], ['A-B', 20081, 10000])
  assert.deepEqual(Object.keys(esito.prove), [...serie, 'A-B','B-C'])
  assert(esito.completa && esito.comparabile && esito.segnaliSostenuti)
  assert.deepEqual(esito.prove['A-C'].ic, [100,100])
  for (const k of ['A-B','B-C']) {
    const { n, vinte, patte, perse, punti, percentuale } = esito.prove[k]
    assert.deepEqual([n, vinte, patte, perse, punti, percentuale], [576,431,144,1,503,50300/576])
    assert.equal(famiglie.perFamiglia.f00[k].n, 24)
  }
  assert.equal(famiglie.totale['A-B1'].nero.perse, 1)
  assert.equal(famiglie.totale['B2-C'].bianco.patte, 144)
  assert.equal(famiglie.perFamiglia.f00['B1-C'].bianco.perse, 1)
  assert.equal(famiglie.perFamiglia.f00['A-B2'].nero.patte, 6)
  assert.deepEqual(famiglie.totale['B-C'].nero.ic, [100,100])
})

test('stesse famiglie per entrambe le repliche, medie ricalcolate a ogni estrazione', () => {
  const { partite, sim } = torneo()
  for (const g of partite) {
    const primaMeta = Number(g.famiglia.slice(1)) < 12
    if (g.avversario === (primaMeta ? 'B1' : 'B2')) g.result = sconfitta(g)
    if (g.chi === (primaMeta ? 'B1' : 'B2')) g.result = patta
  }
  const x = riepilogo(partite, sim)
  const { esito: { prove, interpretazione, segnaliSostenuti }, famiglie } = x
  assert(!segnaliSostenuti)
  assert.match(interpretazione, /flessibilità/)
  assert.match(interpretazione, /non dimostra equivalenza/)
  assert.deepEqual(prove['A-B'].ic, [50,50])
  assert.deepEqual(prove['B-C'].ic, [75,75])
  assert(prove['A-B1'].ic[0] < 50 && prove['A-B1'].ic[1] > 50)
  assert.deepEqual(famiglie.totale['A-B2'].nero.ic, prove['A-B2'].ic)
  assert.deepEqual(riepilogo(partite.reverse(), sim), x)
})

test('soglie strette per entrambe le repliche, intervallo primario e A contro C', () => {
  const { partite, sim } = torneo()
  const valuta = () => riepilogo(partite, sim).esito
  assert(!riepilogo(partite, { ...sim, anomalie: 1 }).esito.segnaliSostenuti)
  for (const g of partite) if (g.chi === 'A' && g.avversario === 'C') g.result = patta
  assert(!valuta().segnaliSostenuti)
  for (const g of partite) g.result = g.avversario === 'B1' ? patta : vittoria(g)
  const divise = valuta()
  assert(!divise.segnaliSostenuti && !divise.supera['A-B1'] && divise.prove['A-B'].ic[0] > 50)
  for (const g of partite) if (g.avversario !== 'C') g.result = g.apertura === 1 ? vittoria(g) : patta
  const incerto = valuta()
  assert(incerto.supera['A-B1'] && incerto.supera['A-B2'])
  assert.equal(incerto.prove['A-B'].ic[0], 50)
  assert(!incerto.segnaliSostenuti)
})

test('azioni sui soli punti utili, spesa su tutti i turni, fasce prima dell’accredito', () => {
  const { partite, sim } = torneo((k, engine, t) => {
    if (engine === 'C') return {}
    if (t <= 6) return { a: 0, nodi: T/2 }
    if (t === 7) return { a: 2, nodi: 2*T }
    return { utile: false, richiesta: 2, nodi: T - 7 }
  }, 8)
  const { confronto: { repliche, comparabile } } = riepilogo(partite, sim)
  assert(comparabile)
  for (const { A, B, fasce } of Object.values(repliche)) {
    assert.deepEqual(A, B)
    assert.equal(B.utili, 7*288)
    assert.equal(B.senzaPunto, 288)
    assert.equal(B.ordinarie, 0)
    assert.equal(B.frequenze.arresti, 600/7)
    assert.equal(B.frequenze.estensioni, 100/7)
    assert.equal(B.nodiPerTurno, (6*T - 7)/8)
    assert.equal(B.creditoResiduo, 288*(2*T + 7))
    assert.equal(B.creditoMedioResiduo, 2*T + 7)
    for (const f of ['0','1','2']) assert.equal(fasce[f].B.arresti, 576)
    assert.equal(fasce['3+'].B.estensioni, 288)
    assert.equal(fasce['2'].B.senzaPunto, 288)
    assert.equal(fasce['2'].B.creditoResiduo, B.creditoResiduo)
  }
})

test('scarti esatti ai due estremi inclusi con denominatori diversi', () => {
  const a = { turni: 23, utili: 20, nodi: 2300, arresti: 8, ordinarie: 6, estensioni: 6 }
  for (const s of [-1,1]) {
    const b = { turni: 50, utili: 40, nodi: 5000 + s*250, arresti: 16 + s*2, ordinarie: 12 - s*2, estensioni: 12 }
    const { scarti, entroTolleranza } = confrontoAzioni(a,b)
    assert.deepEqual(scarti, { nodiPercento: s*5, arrestiPP: s*5, ordinariePP: -s*5, estensioniPP: 0 })
    assert(Object.values(entroTolleranza).every(Boolean))
    assert(!confrontoAzioni(a, { ...b, nodi: b.nodi + s }).entroTolleranza.nodiPercento)
    assert(!confrontoAzioni(a, { ...b, arresti: b.arresti + s }).entroTolleranza.arrestiPP)
    assert(!confrontoAzioni(a, { ...b, ordinarie: b.ordinarie - s }).entroTolleranza.ordinariePP)
    assert(!confrontoAzioni(a, { ...b, estensioni: 12 + s*3 }).entroTolleranza.estensioniPP)
  }
})

test('ogni replica conta separatamente, le fasce e gli incontri con C sono descrittivi', () => {
  function valuta(limite) {
    const { partite, sim } = torneo((k, engine, t, g) => {
      if (engine !== 'B2' || (k === 'A-B2' && g.apertura > limite)) return {}
      return { a: 0, nodi: T/2 }
    })
    return riepilogo(partite, sim)
  }
  const { esito, confronto } = valuta(12)
  assert(!esito.segnaliSostenuti && !esito.comparabile)
  assert.match(esito.verdetto, /sospesa/)
  assert(confronto.repliche['A-B1'].comparabile)
  assert(!confronto.repliche['A-B2'].entroTolleranza.arrestiPP)
  assert(confronto.repliche['A-B2'].entroTolleranza.nodiPercento)
  const valido = valuta(1)
  assert.equal(valido.confronto.repliche['A-B1'].fasce['3+'].scarti.nodiPercento, null)
  assert(valido.esito.segnaliSostenuti)
  const senza = torneo(() => ({ utile: false }))
  assert(!riepilogo(senza.partite, senza.sim).esito.comparabile)
})

test('nessun verdetto per un torneo incompleto, duplicato o con registri incoerenti', () => {
  const { partite, sim } = torneo()
  assert.throws(() => riepilogo(partite.slice(1), sim))
  assert.throws(() => riepilogo([{ ...partite[1], id: 1 }, ...partite.slice(1)], sim))
  const g = partite[0], q = g.replies[1]
  function rifiuta(x, k, v) {
    const originale = x[k]
    x[k] = v
    assert.throws(() => riepilogo(partite, sim))
    x[k] = originale
  }
  rifiuta(q, 'creditoDopo', 1)
  rifiuta(q, 'effettiva', 0)
  rifiuta(q.estrazione, 'richiesta', 0)
  rifiuta(q.traccia, 'd', 128)
  rifiuta(q.traccia, 'n', T)
  rifiuta(g, 'result', '*')
})
