import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'

const avversari = ['G1', 'C', 'R']

function calendario(partite, fase, radici) {
  const chi = fase === 1 ? 'G1' : 'G2'
  const rivali = fase === 1 ? ['C'] : avversari
  const passo = rivali.length * 2, blocco = fase === 1 ? 8 : 16
  assert.equal(partite.length, 64 * passo)
  const famiglie = new Set(partite.map(g => g.famiglia))
  assert.equal(famiglie.size, blocco)
  for (let i = 0; i < 64; i += blocco) {
    const giro = new Set()
    for (let j = i; j < i + blocco; j++) {
      const prima = partite[j * passo]
      assert(prima.chiave && !radici.has(prima.chiave), 'Radice mancante o ripetuta')
      radici.add(prima.chiave)
      assert.match(prima.famiglia, /^[a-z]+$/)
      giro.add(prima.famiglia)
      for (let k = 0; k < passo; k++) {
        const g = partite[j * passo + k], avversario = rivali[k >> 1]
        assert.equal(g.id, (fase === 1 ? 1 : 129) + j * passo + k)
        assert.deepEqual([g.fase, g.coppia, g.avversario], [fase, j + 1, avversario])
        assert.deepEqual([g.bianco, g.nero], k % 2 ? [avversario, chi] : [chi, avversario])
        assert(['1-0', '0-1', '1/2-1/2'].includes(g.result), 'Partita incompleta ' + g.id)
        for (const campo of ['famiglia', 'chiave', 'fen', 'mosse', 'riserva', 'fonte', 'eco'])
          assert.deepEqual(g[campo], prima[campo], 'Apertura discordante alla partita ' + g.id)
      }
    }
    assert.deepEqual(giro, famiglie)
  }
  return famiglie
}

function bilancio(gruppo, candidato) {
  let v = 0, p = 0, s = 0
  for (const g of gruppo) {
    if (g.result === '1/2-1/2') p++
    else if ((g.result === '1-0' ? g.bianco : g.nero) === candidato) v++
    else s++
  }
  const punti = v + p / 2
  return { n: gruppo.length, v, p, s, punti, percentuale: 100 * punti / gruppo.length }
}

// Ricampionamento a grappoli come nel pilota. Ogni estrazione porta
// il totale della famiglia, con tutte le aperture ed entrambi i colori.
function intervallo(famiglie) {
  const seme = 11050, repliche = 10000, ranghi = [250, 9750]
  const estrai = random(seme), n = famiglie.length
  const mezziPunti = famiglie.map(f => 2 * f.punti)
  const istogramma = Array(257).fill(0)
  for (let i = 0; i < repliche; i++) {
    let totale = 0
    for (let j = 0; j < n; j++) totale += mezziPunti[Math.floor(estrai() * n)]
    istogramma[totale]++
  }
  const limiti = ranghi.map(rango => {
    let cumulata = 0
    return istogramma.findIndex(conteggio => (cumulata += conteggio) >= rango)
  })
  assert(limiti[0] >= 0 && limiti[1] >= limiti[0])
  return { generatore: 'Mulberry32', seme, repliche, ranghi, estrazioni: n,
    ordine: famiglie.map(f => f.famiglia), mezziPunti, istogramma, limiti }
}

function serie(partite, candidato, avversario) {
  const righe = partite.filter(g => g.avversario === avversario)
  assert.equal(righe.length, 128)
  const gruppi = Map.groupBy(righe, g => g.famiglia)
  const famiglie = [...gruppi.keys()].sort().map(famiglia => {
    const partite = gruppi.get(famiglia)
    assert.equal(partite.length, 128 / gruppi.size)
    const coppie = []
    for (let i = 0; i < partite.length; i += 2) {
      const a = partite[i], b = partite[i + 1]
      assert.equal(a.coppia, b.coppia)
      coppie.push({ coppia: a.coppia, id: [a.id, b.id], punti: bilancio([a, b], candidato).punti })
    }
    return { famiglia, ...bilancio(partite, candidato), coppie }
  })
  const totale = bilancio(righe, candidato), bootstrap = intervallo(famiglie)
  const ic = bootstrap.limiti.map(n => 100 * n / (2 * totale.n))
  assert.equal(famiglie.reduce((s, f) => s + f.punti, 0), totale.punti)
  return { candidato, avversario, ...totale, ic,
    bianco: bilancio(righe.filter(g => g.bianco === candidato), candidato),
    nero: bilancio(righe.filter(g => g.nero === candidato), candidato),
    famiglie, bootstrap }
}

export function verdetto(sviluppo, finali, costo, anomalie) {
  assert(Number.isSafeInteger(anomalie) && anomalie >= 0)
  for (const nome of ['C', 'G1', 'G2', 'R']) assert(Number.isSafeInteger(costo[nome]) && costo[nome] > 0)
  const radici = new Set(), iniziali = calendario(sviluppo, 1, radici)
  assert.equal(calendario(finali, 2, radici).intersection(iniziali).size, 0)
  const prima = serie(sviluppo, 'G1', 'C')
  const [G1, C, R] = avversari.map(nome => serie(finali, 'G2', nome))
  const costoRelativo = (costo.G2 - costo.C) / costo.C
  const entroCosto = BigInt(costo.G2) * 10n <= BigInt(costo.C) * 11n
  const candidato = anomalie === 0 && G1.percentuale > 50 && C.percentuale > 50 && entroCosto
  const selezione = anomalie === 0 && R.ic[0] > 50 && R.ic[0] < R.ic[1]
  return { sviluppo: prima, G1, C, R, costoRelativo, anomalie, candidato, selezione }
}
