import assert from 'node:assert/strict'

// P04-02, modello logistico pentanomiale di fastchess v1.8.3-alpha.
// https://github.com/Disservin/fastchess/blob/v1.8.3-alpha/app/src/matchmaking/sprt/sprt.cpp
export const limit = Math.log(19)
const expected = [0, 30].map(elo => 1 / (1 + 10 ** (-elo / 400)))

// Massima verosimiglianza con media vincolata. La funzione è decrescente.
// Come nell'ITP dell'arbitro, l'estremo con valore negativo è a destra.
// La tolleranza su theta incide sul risultato, soprattutto nei primi turni.
function fitted(p, score) {
  const d = p.map((_, i) => i / 4 - score)
  const eps = 1e-3
  let a = -1 / d[0], b = -1 / d[4], fa = -Infinity, fb = Infinity
  const n = Math.ceil(Math.log2(Math.abs(b - a) / (2 * eps))) + 0.99
  for (let k = 0; Math.abs(b - a) > 2 * eps; k++) {
    const mid = (a + b) / 2
    const radius = eps * 2 ** (n - k) - (b - a) / 2
    const delta = 0.1 * (b - a) ** 2
    // Con uno o entrambi gli estremi infiniti la secante non è definita.
    // In quel caso si usa il punto medio, come per una secante troppo vicina.
    const secant = (fb * a - fa * b) / (fb - fa)
    const direction = Math.sign(mid - secant)
    const t = delta <= Math.abs(mid - secant) ? secant + direction * delta : mid
    const x = Math.abs(t - mid) <= radius ? t : mid - direction * radius
    let value = 0
    for (let i = 0; i < 5; i++) value += p[i] * d[i] / (1 + x * d[i])
    if (value === 0) return distribution(x)
    if (value < 0) {
      a = x
      fa = value
    } else {
      b = x
      fb = value
    }
  }
  return distribution((a + b) / 2)

  function distribution(theta) {
    return p.map((prob, i) => prob / (1 + theta * d[i]))
  }
}

// Conteggi dal lato candidato in ordine di punti per coppia, 0, ½, 1, 1½, 2.
// La cella centrale riunisce due patte e una vittoria per parte prima di
// sostituire i soli zeri con 0,001. L'arbitro somma da WW verso LL.
export function llr(counts) {
  assert(Array.isArray(counts) && counts.length === 5)
  for (const c of counts) assert(Number.isSafeInteger(c) && c >= 0)
  const frequencies = counts.map(c => c || 1e-3)
  const total = frequencies.reduceRight((s, f) => s + f, 0)
  const p = frequencies.map(f => f / total)
  const [p0, p1] = expected.map(score => fitted(p, score))
  const mean = p.reduce((s, w, i) => s + (Math.log(p1[i]) - Math.log(p0[i])) * w, 0)
  return total * mean
}
