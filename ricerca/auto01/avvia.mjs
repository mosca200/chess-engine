import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { blocca } from '../pilota/archivio.mjs'
import { area, out, ora, hash, leggi, conserva, aggiorna as progresso, stop, controlloPersonale,
  invariato, modello, rete } from './comune.mjs'
import { verifica, manifesto } from './piano.mjs'
import { sviluppo, finali, verificaCalendario } from './aperture.mjs'
import { storicoS, addestra } from './dati.mjs'
import { gioca, rileggi } from './partite.mjs'
import { seleziona } from './scelte.mjs'
import { studia, dopo } from './studia.mjs'
import { misura } from './costo.mjs'
import { verdetto } from './verdetto.mjs'

const offline = process.argv[2] === 'verifica'
assert(process.argv.length === 2 || (offline && process.argv.length === 3))
let uscita = false
process.on('SIGINT', () => { uscita = true })
process.on('SIGTERM', () => { uscita = true })
const fermo = () => !offline && (uscita ||= stop())
const fase = nome => {
  console.log(ora(), nome)
  if (!offline) progresso('progresso.json', {fase:nome})
}
const mostra = dati => {
  progresso('progresso.json', dati)
  if (!(dati.concluse % 8)) console.log(ora(), JSON.stringify(dati))
}
const file = nome => join(out, nome)
function esito(v) {
  console.log('Candidato G2',v.candidato,'evidenza per la selezione',v.selezione,'G0 disponibile')
  for (const k of ['G1','C','R']) console.log(k,v[k].punti,v[k].percentuale,v[k].ic)
}

async function partite(calendario, nomi, impronta, piano) {
  const modelli = Object.fromEntries(nomi.map(k=>[k, modello(k)]))
  const p = { calendario, out, impronta }
  if (!offline) controlloPersonale()
  const games = offline ? rileggi(p) : await gioca({...p, modelli, area, fermo, mostra})
  if (!games) return null
  const contatori = leggi(file((nomi.length === 2 ? 'sviluppo' : 'finale') + '/simultaneita.json'))
  for (const k of nomi) {
    assert.equal(contatori.contesto.eseguibili[k], k === 'C' ? piano.eseguibili.C : piano.eseguibili.rete)
    assert.equal(contatori.contesto.pesi[k], k === 'C' ? piano.pesi : hash(rete(k)))
  }
  assert.equal(contatori.massimoRicerche, 12)
  return { games, contatori }
}

async function ciclo() {
  const impronta = verifica(offline), piano = leggi(file('piano.json'))
  if (!offline && existsSync(file('esito.json'))) {
    if (existsSync(file('SHA256SUMS'))) manifesto(true)
    esito(leggi(file('esito.json')))
    return true
  }
  if (offline) verificaCalendario()
  else {
    controlloPersonale()
    const firma = join(area,'impronta.txt')
    invariato(firma,impronta)
    if (fermo()) return false
  }
  fase('Ricostruzione delle 480 partite S/S')
  const rows = storicoS(offline)
  if (fermo()) return false
  fase('G1')
  const G1 = addestra('G1',rows,[],offline)
  if (fermo()) return false
  fase('Sviluppo G1 contro C')
  const a = await partite(sviluppo(), ['C','G1'], impronta, piano)
  if (!a || fermo()) return false
  fase('Scelta delle radici e rianalisi G1')
  if (!offline) controlloPersonale()
  const selezione = seleziona(a.games,offline)
  const studio = await studia(selezione,offline,fermo)
  if (!studio || fermo()) return false
  fase('Aggiornamenti indipendenti da G1')
  const G2 = addestra('G2',rows,studio.figli.G2,offline)
  if (fermo()) return false
  const R = addestra('R',rows,studio.figli.R,offline)
  const modelli = { impronta, C:piano.pesi, G1:G1.sha256, G2:G2.sha256, R:R.sha256 }
  conserva('modelli.json',modelli,offline)
  if (fermo()) return false
  fase('Confronto delle decisioni dopo il congelamento')
  if (!offline) controlloPersonale()
  if (!await dopo(selezione,studio,offline,fermo) || fermo()) return false
  fase('Verifica delle famiglie e delle riserve')
  const { calendario, separazione } = finali(a.games, [...studio.posizioni])
  conserva('calendario-finale.json',calendario,offline)
  conserva('controllo-finale.json',separazione,offline)
  if (fermo()) return false
  fase('Costo isolato')
  const costo = await misura(offline,fermo)
  if (!costo || fermo()) return false
  fase('Finale G2 contro G1, C e R')
  const b = await partite(calendario,['C','G1','G2','R'],impronta,piano)
  if (!b) return false
  for (const k of ['G1','G2','R']) assert.equal(hash(rete(k)),modelli[k])
  const v = verdetto(a.games,b.games,costo,a.contatori.anomalie+b.contatori.anomalie)
  conserva('esito.json',v,offline)
  if (offline && existsSync(file('SHA256SUMS'))) manifesto(true)
  esito(v)
  return true
}

const unlock = offline ? null : await blocca(area)
try {
  const fine = await ciclo()
  if (!offline) fase(fine ? 'Concluso' : 'Sospeso')
  else console.log('Verifica offline completata')
} catch (e) {
  if (!offline) progresso('diagnosi.json',{stack:e.stack,scambio:e.exchange})
  throw e
} finally {
  if (unlock) await unlock()
}