import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { coda, distribuisci, ripercorri } from './coda.mjs'
import { llr, limit } from '../selezione/sprt.mjs'

// Il banco simulato restituisce solo un esito e un identificativo di prova.
// Nessun motore, PGN o log della selezione viene aperto.
const calendario = Array.from({ length: 640 }, (_, i) => ({
  id: i + 1, coppia: 1 + Math.floor(i / 2), bianco: i % 2 ? 'S' : 'C', nero: i % 2 ? 'C' : 'S'
}))
const sempre = () => false
const niente = () => {}
const copia = stato => JSON.parse(JSON.stringify(stato))

function conclusa(dati, flusso, id, vince) {
  assert(!dati.has(id), 'ID duplicato ' + id)
  const r = calendario[id - 1]
  assert(r)
  if (id % 2 === 0) assert.equal(dati.get(id - 1)?.flusso, flusso)
  const result = vince(r.coppia) === (r.bianco === 'C') ? '1-0' : '0-1'
  const g = { ...r, flusso, result, fine: new Date().toISOString(), digest: 'prova-' + id }
  dati.set(id, g)
  return { g, digest: g.digest }
}

test('distribuzione continua, lacuna, prima soglia durante recupero multiplo e drenaggio dopo ripresa', async () => {
  const x = coda(calendario), dati = new Map(), attese = new Map()
  const vince = coppia => coppia <= 36
  // Trattiene il primo flusso e lascia avanzare gli altri sette fino
  // alla coppia 39. Tutte le prenotazioni restano riproducibili.
  const gioca = (i, id) => new Promise(ok => {
    assert(!attese.has(id))
    attese.set(id, () => ok(conclusa(dati, i, id, vince)))
  })
  const serie = distribuisci(x, gioca, niente, sempre)
  async function termina(id) {
    assert(attese.has(id), 'ID non attivo ' + id)
    attese.get(id)()
    attese.delete(id)
    await Promise.resolve()
  }
  assert.deepEqual([...attese.keys()], [1, 3, 5, 7, 9, 11, 13, 15])
  for (let id = 3; id <= 78; id++) {
    await termina(id)
    assert.equal(attese.size, 8)
  }
  assert.equal(x.stato().assegnate, 46)
  assert.equal(x.stato().esito.prefisso, 0)
  await termina(1)
  assert.equal(x.stato().esito.stop, false)
  await termina(2)
  const stato = copia(x.stato())
  assert.equal(stato.chiusura.id, 2)
  assert.equal(stato.chiusura.assegnate, 46)
  assert.equal(stato.chiusura.prefisso, 36)
  assert.equal(stato.esito.llr, llr([0, 0, 0, 0, 36]))
  assert(stato.esito.llr >= limit && llr([1, 0, 0, 0, 36]) < limit)
  assert.equal(x.prenota(1), null)
  // Una copia riparte con la soglia già raggiunta. Finisce le coppie
  // prese in carico, senza prenotarne altre e senza ripetere alcun ID.
  const ripresa = new Map(dati)
  const y = ripercorri(calendario, stato, ripresa)
  await distribuisci(y, (i, id) => conclusa(ripresa, i, id, vince), niente, sempre)
  for (let id = 79; id <= 92; id++) await termina(id)
  await serie
  for (const z of [x, y]) {
    const finale = z.stato()
    assert.equal(finale.assegnate, 46)
    assert.equal(finale.concluse, 92)
    assert.deepEqual(finale.attive, {})
    assert.deepEqual(finale.chiusura, stato.chiusura)
    assert.deepEqual(finale.esito, stato.esito)
    assert.equal(z.prenota(8), null)
  }
  assert.equal(attese.size, 0)
  assert.deepEqual([...dati.keys()].sort((a, b) => a - b), Array.from({ length: 92 }, (_, i) => i + 1))
})

test('pausa pulita dopo otto assegnazioni, ripresa in ordine e tetto assoluto di 640 senza soglia', async () => {
  const x = coda(calendario), dati = new Map()
  const gioca = (i, id) => conclusa(dati, i, id, k => k % 2 === 0 || k % 20 === 19)
  let scritture = 0
  await distribuisci(x, gioca, () => { scritture++ }, () => dati.size >= 8)
  const pausa = copia(x.stato())
  assert.equal(scritture, 8 + 16)
  assert.equal(pausa.concluse, 16)
  assert.deepEqual(pausa.attive, {})
  assert.equal(pausa.esito.stop, false)
  const y = ripercorri(calendario, pausa, dati)
  await distribuisci(y, gioca, niente, sempre)
  const finale = y.stato()
  assert.equal(dati.size, 640)
  assert.equal(finale.concluse, 640)
  assert.equal(finale.assegnate, 320)
  assert.equal(finale.esito.esito, 'inconcludente')
  assert.deepEqual(finale.esito.conteggi, [144, 0, 0, 0, 176])
  assert.equal(y.prenota(8), null)
  assert.deepEqual(ripercorri(calendario, copia(finale), dati).stato(), finale)
})

test('ripresa con seconda partita prenotata, rifiuto di cronologia, log e decisione incoerenti', async () => {
  const x = coda(calendario), dati = new Map()
  const nuovo = (i, id) => conclusa(dati, i, id, () => false)
  x.prenota(1)
  const { g, digest } = nuovo(1, 1)
  x.registra(g, digest)
  assert.throws(() => x.registra(g, digest))
  const stato = copia(x.stato())
  const y = ripercorri(calendario, stato, dati)
  assert.equal(y.corrente(1), 2)
  assert.equal(y.prenota(1), 2)
  assert.throws(() => ripercorri(calendario, stato, new Map()))
  for (const modifica of [{ digest: 'diverso' }, { flusso: 2 }, { result: '1-0' }])
    assert.throws(() => ripercorri(calendario, stato, new Map([[1, { ...g, ...modifica }]])))
  const corrotto = copia(stato)
  corrotto.eventi[1].utc = '2000-01-01T00:00:00.000Z'
  assert.throws(() => ripercorri(calendario, corrotto, dati))
  await distribuisci(y, nuovo, niente, sempre)
  const finale = copia(y.stato())
  assert.equal(finale.esito.esito, 'negativa')
  assert.equal(finale.esito.prefisso, 33)
  assert.equal(dati.size, 2 * finale.assegnate)
  finale.esito.llr++
  assert.throws(() => ripercorri(calendario, finale, dati))
})

test('il guasto di un flusso arresta le assegnazioni senza esiti d’ufficio', async () => {
  const x = coda(calendario), avvii = [], sospesi = []
  async function guasto(flusso, id, interrotto) {
    avvii.push(id)
    if (flusso === 1) throw new Error('incidente simulato')
    await setImmediate()
    if (interrotto()) sospesi.push(flusso)
    throw new Error('sospensione')
  }
  await assert.rejects(distribuisci(x, guasto, niente, sempre), /incidente simulato/)
  assert.equal(avvii.length, 8)
  assert.equal(sospesi.length, 7)
  assert.equal(x.stato().concluse, 0)
  assert.equal(x.stato().assegnate, 8)
  assert.equal(x.stato().esito.prefisso, 0)
})
