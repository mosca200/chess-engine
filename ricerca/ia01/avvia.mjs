import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { estrai, ingresso, simula } from './estrai.mjs'
import { startBoard } from '../banco/partite.mjs'
import { verifica } from './controllo.mjs'
import { gruppo, modi, note, sintesi } from './analisi.mjs'
import { build, congela, controlla, dir, json, sha } from './piano.mjs'

const azione = process.argv[2]
const offline = azione === 'offline'
const scrivi = (nome, data) => writeFileSync(nome, data, { flag: 'wx' })
const bytes = nome => readFileSync(dir + nome)
const righe = text => text.trim() ? text.trim().split(/\r?\n/).map(x => JSON.parse(x)) : []
const apri = nome => righe(gunzipSync(bytes(nome + '.jsonl.gz')).toString())
const jsonl = arr => arr.map(x => JSON.stringify(x) + '\n').join('')

function conserva(nome, data) {
  if (offline) assert.equal(sha(data), sha(bytes(nome)), nome)
  else scrivi(dir + nome, data)
}
function archivio(nome, arr) {
  conserva(nome + '.jsonl.gz', gzipSync(jsonl(arr)))
}
const codice = q => [q.budget, q.A, ...q.storia].join(' ') + '\n'
const proiezione = rows => rows.map(ingresso).filter(Boolean).map(codice).join('')

function esegui(tool, input) {
  assert(!offline)
  if (!input) return []
  const output = execFileSync(build + tool + '.exe', [], {
    input, encoding: 'utf8', windowsHide: true, maxBuffer: 256 * 1024 * 1024
  })
  const results = righe(output)
  assert.equal(results.length, input.split('\n').length - 1)
  return results
}

function prepara() {
  const piano = controlla()
  const rows = estrai()
  const input = proiezione(rows)
  // Il file integrale rimane locale fino alla chiusura del processo cieco.
  scrivi(build + 'completo.gz', gzipSync(jsonl(rows)))
  scrivi(build + 'cieco.txt', input)
  scrivi(build + 'input.json', json({ piano, ingresso: sha(input), estrazione: sha(jsonl(rows)) }))
  console.log('Estrazione convalidata', rows.length, 'proiezione', sha(input))
}

function misura() {
  const sigillo = JSON.parse(readFileSync(build + 'input.json'))
  assert.equal(controlla(), sigillo.piano)
  const input = readFileSync(build + 'cieco.txt', 'utf8')
  assert.equal(sha(input), sigillo.ingresso)
  assert(!existsSync(dir + 'raccolta.jsonl.gz'))
  const inizio = new Date().toISOString()
  scrivi(build + 'misura.lock', inizio)
  const rapidi = esegui('verifica', input)
  const fine = new Date().toISOString()
  archivio('raccolta', rapidi)
  conserva('misura.json', json({ ...sigillo, inizio, fine, richieste: rapidi.length,
    raccolta: sha(bytes('raccolta.jsonl.gz')) }))
  console.log('Misura conclusa', inizio, fine)
}

function valida(r, a, modo, output) {
  const { nodi, ordinamento, ns, limite, prova } = output
  assert(Number.isInteger(nodi) && nodi > 0 && nodi <= 16384)
  assert(Number.isInteger(ordinamento) && ordinamento >= 0 && ordinamento < nodi)
  assert(Number.isSafeInteger(ns) && ns >= 0 && typeof limite === 'boolean')
  if (limite) assert(nodi === 16384 && prova === null)
  if (prova === null) return null
  const controllo = verifica(r.storia, a, prova, modo)
  assert(controllo.nodi <= nodi)
  return controllo
}

function leggi(rows, rapidi) {
  const prove = [], richieste = new Map(), dati = [], riuso = new Map()
  let index = 0
  for (const r of rows) {
    const { storia, ...d } = r
    const out = r.astensione ? null : rapidi[index++]
    if (out && note.includes(r.id)) riuso.set(r, out)
    let forzanti = false, allarme = false
    for (const modo of modi) {
      const risultato = out?.[modo]
      assert(r.astensione || risultato)
      const controllo = out && valida(r, r.A, modo, risultato)
      if (controllo) {
        prove.push({ id: r.id, ply: r.ply, modo, prova: risultato.prova, controllo })
        if (!controllo.tranquille) forzanti = true
        allarme = true
      }
      const { nodi = 0, ordinamento = 0, ns = 0, limite = false } = risultato ?? {}
      d[modo] = { nodi, ordinamento, ns, limite, allarme: Boolean(controllo), ...simula(r, nodi) }
    }
    d.giudizio = null
    if (allarme && gruppo(r) === 'cp') {
      const k = codice(ingresso(r))
      if (!richieste.has(k)) richieste.set(k, { r, forzanti, copie: [] })
      const richiesta = richieste.get(k)
      assert.equal(richiesta.forzanti, forzanti)
      richiesta.copie.push(d)
    }
    dati.push(d)
  }
  assert.equal(index, rapidi.length)
  return { prove, richieste: [...richieste.values()], dati, riuso }
}

function giudica(richieste) {
  const input = richieste.map(({ r, forzanti }) =>
    [r.id, r.ply, r.A, forzanti ? 'F' : 'P', ...r.storia].join(' ') + '\n').join('')
  const giudizi = offline ? apri('giudice') : esegui('giudice', input)
  assert.equal(giudizi.length, richieste.length)
  archivio('giudice', giudizi)
  let totale = 0
  for (const [i, g] of giudizi.entries()) {
    const { r, forzanti, copie } = richieste[i]
    assert.deepEqual([g.id, g.ply, g.a], [r.id, r.ply, r.A])
    assert(['difesa', 'tutte perdono entro tre', 'ignoto'].includes(g.esito))
    assert(['matto', 'escluso', 'ignoto'].includes(g.forzanti))
    if (forzanti) assert(g.forzanti === 'matto' && g.nodiForzanti === 0)
    if (g.esito === 'difesa') {
      assert(g.difesa !== r.A)
      assert.equal(startBoard(r.storia).move(g.difesa).lan, g.difesa)
    } else assert.equal(g.difesa, null)
    const max = Math.min(2000000, 100000000 - totale)
    assert(Number.isInteger(g.nodi) && g.nodi >= 0 && g.nodi <= max)
    assert(Number.isInteger(g.nodiForzanti) && g.nodiForzanti >= 0 && g.nodiForzanti <= g.nodi)
    assert(Number.isSafeInteger(g.ns) && g.ns >= 0)
    assert.equal(g.esaurito, g.esito === 'ignoto' || g.forzanti === 'ignoto')
    if (g.esaurito) assert.equal(g.nodi, max)
    totale += g.nodi
    assert.equal(totale, g.totale)
    for (const d of copie) d.giudizio = g
  }
  return giudizi
}

// Serie diagnostica separata, una sola volta sulle mosse giocate non già provate.
// Riuso integrale dell'uscita rapida se A era stata verificata ed è rimasta.
function regressioni(rows, riuso) {
  const casi = rows.filter(r => note.includes(r.id))
  const usa = r => riuso.has(r) && r.giocata === r.A
  const input = casi.filter(r => !usa(r)).map(r => codice({ storia: r.storia, A: r.giocata, budget: 16384 })).join('')
  const extra = offline ? apri('giocate') : esegui('verifica', input)
  archivio('giocate', extra)
  let i = 0
  const reg = casi.map(r => {
    const out = usa(r) ? riuso.get(r) : extra[i++]
    const d = { id: r.id, ply: r.ply, A: r.A, giocata: r.giocata, astensione: r.astensione, riuso: usa(r) }
    for (const m of modi) d[m] = { ...out[m], controllo: valida(r, r.giocata, m, out[m]) }
    return d
  })
  assert.equal(i, extra.length)
  archivio('regressioni', reg)
  return reg
}

function analizza() {
  const meta = JSON.parse(bytes('misura.json'))
  assert.equal(controlla(offline), meta.piano)
  assert.equal(sha(bytes('raccolta.jsonl.gz')), meta.raccolta)
  const rapidi = apri('raccolta')
  assert.equal(rapidi.length, meta.richieste)
  const rows = offline ? estrai() : righe(gunzipSync(readFileSync(build + 'completo.gz')).toString())
  assert.equal(sha(jsonl(rows)), meta.estrazione)
  assert.equal(sha(proiezione(rows)), meta.ingresso)
  if (!offline) scrivi(build + 'analisi.lock', meta.raccolta)
  const { prove, richieste, dati, riuso } = leggi(rows, rapidi)
  archivio('prove', prove)
  console.log('Prove convalidate', prove.length, 'richieste del giudice', richieste.length)
  const giudizi = giudica(richieste)
  archivio('decisioni', dati)
  const reg = regressioni(rows, riuso)
  const stats = sintesi(dati, giudizi, prove, reg)
  conserva('sintesi.json', json(stats))
  console.log('Decisioni', stats.decisioni, 'regressioni', reg.length, 'seguito', stats.seguito)
  console.log(offline ? 'Ricalcolo offline conforme' : 'Analisi conclusa')
}

switch (azione) {
  case 'congela': congela(process.argv[3]); break
  case 'estrazione': prepara(); break
  case 'misura': misura(); break
  case 'analisi':
  case 'offline': analizza(); break
  default: throw Error('Scegli congela, estrazione, misura, analisi oppure offline')
}