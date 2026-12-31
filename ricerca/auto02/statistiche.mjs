import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'

const seme = 12044, repliche = 10000, ranghi = [250, 9750]
const azioni = ['attivo', 'fisso']
const misure = [...azioni, 'differenza']

function bilancio(righe) {
  const n = righe.length, dati = { n }
  for (const k of azioni) {
    const migliori = righe.filter(r => r[k] === 1).length
    const peggiori = righe.filter(r => r[k] === -1).length
    const saldo = migliori - peggiori
    dati[k] = { migliori, peggiori, zeri: n - migliori - peggiori, saldo, saldo100: 100 * saldo / n }
  }
  // Una storia può pesare ±2 nella differenza se le azioni hanno segni opposti.
  const saldo = dati.attivo.saldo - dati.fisso.saldo
  const coppie = Array.from({ length: 3 }, () => [0, 0, 0])
  for (const r of righe) coppie[1 + r.attivo][1 + r.fisso]++
  dati.differenza = { saldo, saldo100: 100 * saldo / n, coppie }
  return dati
}

// Lo stesso sorteggio vale per le due azioni. La dimensione effettiva
// del denominatore varia se le famiglie non hanno uguale numerosità.
function intervalli(famiglie, dati) {
  const estrai = random(seme)
  const serie = { attivo: [], fisso: [], differenza: [] }
  for (let i = 0; i < repliche; i++) {
    let n = 0, a = 0, b = 0
    for (let j = 0; j < famiglie.length; j++) {
      const f = famiglie[Math.floor(estrai() * famiglie.length)]
      n += f.n
      a += f.attivo.saldo
      b += f.fisso.saldo
    }
    serie.attivo.push(100 * a / n)
    serie.fisso.push(100 * b / n)
    serie.differenza.push(100 * (a - b) / n)
  }
  for (const k of misure) {
    const ordine = serie[k].sort((a, b) => a - b)
    const ic = ranghi.map(r => ordine[r - 1])
    dati[k].ic = ic
    dati[k].pareggioPossibile = ic[0] <= 0 && ic[1] >= 0
  }
}

// Il chiamante verifica completezza, identità delle storie e assenza
// di anomalie prima di passare il campione appaiato e il rapporto dei tempi.
export function esito(righe, costo) {
  assert(righe.length > 0 && righe.length <= 1920)
  assert(Number.isFinite(costo) && costo > 0)
  for (const r of righe) {
    assert(typeof r.famiglia === 'string' && r.famiglia.length > 0)
    for (const k of azioni) assert([-1, 0, 1].includes(r[k]))
  }
  const gruppi = Map.groupBy(righe, r => r.famiglia)
  const famiglie = gruppi.size
  assert(famiglie >= 8 && famiglie <= 16)
  const perFamiglia = [...gruppi.keys()].sort().map(famiglia =>
    ({ famiglia, ...bilancio(gruppi.get(famiglia)) }))
  const totale = bilancio(righe)
  intervalli(perFamiglia, totale)
  const superaZero = totale.attivo.saldo > 0
  const superaFisso = totale.differenza.saldo > 0
  const entroCosto = costo <= 1.10
  return { ...totale, famiglie, seme, repliche, ranghi, costo, superaZero, superaFisso,
    entroCosto, promettente: superaZero && superaFisso && entroCosto, perFamiglia }
}
