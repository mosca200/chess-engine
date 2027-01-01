import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { hash, root, sha } from '../pilota/archivio.mjs'
import { leggiModello } from '../auto03/modello.mjs'
import { quota as T } from '../auto03/ricerca.mjs'

const dominio = 'AUTO-12/B/v1', semi = {B1: 22011, B2: 22012}
const punti = 5330, limite = Math.floor(65536 / punti) * punti

import { calcola, modelliCostanti } from '../auto10/strategie.mjs'
export { modelliCostanti, semi }

// Il rifiuto del residuo usa un contatore locale alla stessa estrazione.
// Ogni indice ha esattamente dodici rappresentanti tra i valori accettati.
function sorteggia(replica, apertura, colore, turno) {
  assert(replica === 'B1' || replica === 'B2')
  assert(Number.isInteger(apertura) && apertura >= 1 && apertura <= 96)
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

export function tabula(file) {
  const dati=readFileSync(join(root,'runs/AUTO-03/sviluppo/confronti.json.gz'))
  assert.equal(sha(dati),'2b145b4657fefb8fb0d531d77d84383b4bab094c47681223d3799d512ee739c4')
  // La regola di AUTO-10 controlla entrambi gli estremi di ciascuna fascia,
  // poi la saturazione a 4T, 8T e al massimo saldo intero sicuro.
  const r=calcola(JSON.parse(gunzipSync(dati)),leggiModello(file))
  assert.equal(r.storie,5920)
  assert.equal(r.input.length,punti)
  return {...r,modello:hash(file),sha256Input:sha(JSON.stringify(r.input))}
}

export function prepara(percorsi,rapporto) {
  const {input,tabella,modello,sha256Input}=tabula(percorsi.E)
  assert.equal(modello,rapporto.finalisti.E.sha256)
  assert.equal(sha(Buffer.from(input.flatMap(r=>r.azioni))),rapporto.finalisti.E.firma)
  const flusso=seme=>({dominio,seme,punti,sha256Input,modello})
  const strategie={C:'C',A:hash(percorsi.A),E:modello,R:hash(percorsi.R),
    B1:flusso(semi.B1),B2:flusso(semi.B2)}
  assert.equal(strategie.R,rapporto.finalisti.R.sha256)
  assert.equal(rapporto.coincidenti,strategie.R===modello)
  return {input,tabella,strategie,modelli:modelliCostanti()}
}
