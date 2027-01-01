import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { hash, root, sha } from '../pilota/archivio.mjs'
import { leggiModello, scegli } from '../auto03/modello.mjs'
import { quota as T } from '../auto03/ricerca.mjs'

const dominio = 'AUTO-10/B/v1', semi = {B1: 20011, B2: 20012}
const punti = 5330, limite = Math.floor(65536 / punti) * punti

// Un elemento per occorrenza, nell'ordine dell'archivio. Per le storie
// escluse non leggiamo neppure x. I bersagli non entrano nella proiezione.
export function calcola(righe, modello) {
  assert.equal(modello.prezzo, 32)
  const input = [], tabella = Array.from({length: 4}, () => [0, 0, 0])
  let storie = 0
  for (const r of righe) {
    if (r.validazione !== false) continue
    storie++
    if (r.x === null) continue
    const x = Object.freeze([...r.x])
    const azioni = tabella.map((conteggi, fascia) => {
      const a = scegli(modello, x, fascia * T)
      assert.equal(scegli(modello, x, (fascia + 1) * T - 1), a)
      conteggi[a]++
      return a
    })
    for (const credito of [4 * T, 8 * T, Number.MAX_SAFE_INTEGER])
      assert.equal(scegli(modello, x, credito), azioni[3])
    input.push(Object.freeze({x, azioni: Object.freeze(azioni)}))
  }
  return {storie, input: Object.freeze(input), tabella}
}

export function modelliCostanti() {
  const intestazione = 'ANDREA03 20 16 6 1\n' + (Array(27).fill(0).join(' ') + '\n').repeat(16)
  return {B0: intestazione + '0 0 0 0 0 0\n', B1: intestazione + '1 0 0 0 0 0\n',
    B2: intestazione + '1 2 0 0 0 0\n'}
}

// Il rifiuto del residuo usa un contatore locale alla stessa estrazione.
// Ogni indice ha esattamente dodici rappresentanti tra i valori accettati.
function sorteggia(replica, apertura, colore, turno) {
  assert(replica === 'B1' || replica === 'B2')
  assert(Number.isInteger(apertura) && apertura >= 1 && apertura <= 144)
  assert(colore === 'bianco' || colore === 'nero')
  assert(Number.isSafeInteger(turno) && turno > 0)
  for (let tentativo = 0; ; tentativo++) {
    const chiave = JSON.stringify([dominio, semi[replica], replica, apertura, colore, turno, tentativo])
    const u = Number.parseInt(sha(chiave).slice(0, 4), 16)
    if (u < limite) return u % punti
  }
}

export function estrai(input, replica, apertura, colore, turno, credito) {
  assert.equal(input.length, punti)
  assert(Number.isSafeInteger(credito) && credito >= 0)
  const indice = sorteggia(replica, apertura, colore, turno)
  const fascia = Math.min(3, Math.floor(credito / T))
  const richiesta = input[indice].azioni[fascia]
  assert([0, 1, 2].includes(richiesta) && (richiesta !== 2 || credito >= T))
  return {indice, richiesta, fascia}
}

export function prepara() {
  const dir = join(root, 'runs/AUTO-03')
  const modello = join(dir, 'modello.txt')
  const dati = readFileSync(join(dir, 'sviluppo/confronti.json.gz'))
  // Impronte fissate da AUTO-03/congelamento.json.
  assert.equal(sha(dati), '2b145b4657fefb8fb0d531d77d84383b4bab094c47681223d3799d512ee739c4')
  assert.equal(hash(modello), 'b3f04e07fe640d99a64f184201aca3895a2c12b2bfd633e411b7f23ee2e7df6b')
  const {storie, input, tabella} = calcola(JSON.parse(gunzipSync(dati)), leggiModello(modello))
  assert.equal(storie, 5920)
  assert.equal(input.length, punti)
  assert.deepEqual(tabella, [[5317, 13, 0], [3770, 113, 1447], [2264, 241, 2825], [1462, 302, 3566]])
  const sha256Input = sha(JSON.stringify(input))
  const flusso = seme => ({dominio, seme, punti, sha256Input})
  const strategie = {C: 'C', A: 'A', B1: flusso(semi.B1), B2: flusso(semi.B2)}
  return {input, tabella, strategie, modelli: modelliCostanti()}
}
