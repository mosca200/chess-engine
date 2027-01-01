import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Chess, shuffler } from '../qualita/base.mjs'
import { catalog } from '../conferma/aperture.mjs'
import { keys } from '../replica/simmetrie.mjs'

// Ogni riga del catalogo contiene già la famiglia normalizzata da selezione/famiglie.
const quote = [
  { siciliandefense: 70, queensgambit: 65, ruylopez: 60, frenchdefense: 60,
    englishopening: 50, kingsindiandefense: 45, carokanndefense: 40,
    nimzoindiandefense: 40, scotchgame: 25, dutchdefense: 25 },
  { italiangame: 24, slavdefense: 24, benonidefense: 24, alekhinedefense: 24, queensindiandefense: 24 },
  Object.fromEntries([
    'kingsgambit', 'grunfelddefense', 'blackmardiemergambit', 'queenspawngame', 'philidordefense',
    'pterodactyldefense', 'fourknightsgame', 'scandinaviandefense', 'viennagame', 'petrovsdefense',
    'retiopening', 'moderndefense', 'bishopsopening', 'benkogambit', 'nimzowitschdefense',
    'catalanopening', 'pircdefense', 'tarraschdefense', 'latviangambit', 'kingspawngame'
  ].map(nome => [nome, 10]))
]
const famiglie = new Set(quote.flatMap(Object.keys))
assert.equal(famiglie.size, 35)
const seme = 53100
export const chiave = fen => keys(fen).orbit

// Un solo insieme di radici per calendario e riserve, disgiunto da ogni
// posizione intermedia anche per trasposizione o simmetria.
function linee() {
  const radici = new Set(), interne = new Set([chiave(new Chess().fen())])
  const scelte = []
  const righe = [...catalog().values()].filter(r => famiglie.has(r.family) &&
    r.san.length >= 6 && r.san.length <= 22)
  for (const r of righe.sort((a, b) => b.san.length - a.san.length)) {
    const scacchiera = new Chess(), mosse = [], percorso = []
    for (const san of r.san) {
      const m = scacchiera.move(san, { strict: true })
      assert.equal(m.san, san)
      mosse.push(m.lan)
      percorso.push(chiave(scacchiera.fen()))
    }
    const radice = percorso.pop()
    if (radici.has(radice) || interne.has(radice) || percorso.includes(radice) ||
        percorso.some(p => radici.has(p)) || scacchiera.isGameOver() || scacchiera.moves().length < 2) continue
    radici.add(radice)
    for (const p of percorso) interne.add(p)
    scelte.push({ famiglia: r.family, eco: r.eco, fonte: r.file + ':' + r.line, mosse,
      fen: scacchiera.fen(), chiave: radice })
  }
  return Map.groupBy(scelte, r => r.famiglia)
}

// Un elemento per gruppo a giro. L'ordine iniziale spezza i pareggi.
function alterna(gruppi) {
  const lista = []
  for (let i = 0; gruppi.size; i++) {
    for (const [k, g] of gruppi) {
      lista.push(g[i])
      if (i + 1 === g.length) gruppi.delete(k)
    }
  }
  return lista
}

export function generaCalendario() {
  const calendario = [], riserve = [], pool = linee(), mescola = shuffler(seme)
  for (const [i, gruppi] of quote.entries()) {
    const fase = i + 1, scelte = []
    for (const famiglia of Object.keys(gruppi).sort()) {
      const n = gruppi[famiglia]
      const perEco = Map.groupBy(mescola(pool.get(famiglia)), r => r.eco)
      for (const [eco, righe] of perEco) {
        perEco.set(eco, alterna(Map.groupBy(righe, r => r.mosse.slice(0, 6).join(' '))))
      }
      const ordine = alterna(perEco)
      assert(ordine.length >= n + 2, famiglia + ' senza riserve sufficienti')
      scelte.push(...ordine.slice(0, n))
      for (const r of ordine.slice(n, n + 10)) riserve.push({ fase, riserva: riserve.length + 1, ...r })
    }
    for (const r of mescola(scelte)) {
      const coppia = fase === 3 ? 1 + (calendario.length - 600) / 2 : null
      const colori = fase === 3 ? [['C', 'S'], ['S', 'C']] : [['S', 'S']]
      for (const [bianco, nero] of colori) {
        calendario.push({ id: calendario.length + 1, fase, coppia, bianco, nero, riserva: null, ...r })
      }
    }
  }
  assert.equal(calendario.length, 1000)
  return { calendario, riserve }
}

// Include le linee del catalogo anche quando non compaiono né nel calendario
// né nelle riserve. Indipendente da risultati e da sostituzioni.
export function posizioniLibro(calendario, riserve) {
  const tutte = new Set([chiave(new Chess().fen())])
  for (const r of catalog().values()) {
    const scacchiera = new Chess()
    for (const san of r.san) {
      assert.equal(scacchiera.move(san, { strict: true }).san, san)
      tutte.add(chiave(scacchiera.fen()))
    }
  }
  for (const r of [...calendario, ...riserve]) {
    if (r.coppia && r.nero === 'C') continue
    const scacchiera = new Chess()
    for (const uci of r.mosse) {
      const m = scacchiera.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      assert.equal(m.lan, uci)
      tutte.add(chiave(scacchiera.fen()))
    }
    assert.equal(scacchiera.fen(), r.fen)
    assert.equal(chiave(r.fen), r.chiave)
  }
  return tutte
}

// "incontrate" contiene le orbite di tutte le continuazioni delle fasi passate.
// Le sostituzioni avvengono in ordine di ID, mai nell'ordine di fine partita.
export function preparaFase(calendario, riserve, fase, incontrate) {
  assert([1, 2, 3].includes(fase) && incontrate instanceof Set)
  const partite = [], sostituzioni = [], usate = new Set()
  const righe = calendario.filter(r => r.fase === fase)
  const passo = fase === 3 ? 2 : 1
  const inizio = [1, 481, 601][fase - 1]
  assert.equal(righe.length, [480, 120, 400][fase - 1])
  for (let i = 0; i < righe.length; i += passo) {
    const prima = righe[i], turno = righe.slice(i, i + passo)
    const { famiglia } = prima
    assert(Object.hasOwn(quote[fase - 1], famiglia))
    for (const [j, r] of turno.entries()) {
      assert.equal(r.id, inizio + i + j)
      assert.equal(r.famiglia, famiglia)
      assert.equal(r.chiave, prima.chiave)
      assert.equal(r.coppia, fase === 3 ? 1 + i / 2 : null)
      assert.equal(r.bianco, fase === 3 && !j ? 'C' : 'S')
      assert.equal(r.nero, j ? 'C' : 'S')
    }
    if (incontrate.has(prima.chiave)) {
      const nuova = riserve.find(r => r.fase === fase && r.famiglia === famiglia &&
        !incontrate.has(r.chiave) && !usate.has(r.chiave))
      assert(nuova, 'Riserve esaurite per ' + famiglia + ' alla partita ' + prima.id)
      sostituzioni.push({ fase, famiglia, ids: turno.map(r => r.id), originale: prima.fonte,
        chiaveOriginale: prima.chiave, riserva: nuova.riserva, fonte: nuova.fonte, chiave: nuova.chiave })
      for (const r of turno) partite.push({ ...r, ...nuova })
      usate.add(nuova.chiave)
    } else {
      assert(!usate.has(prima.chiave))
      usate.add(prima.chiave)
      partite.push(...turno)
    }
  }
  assert.equal(usate.size, righe.length / passo)
  assert(partite.every(r => !incontrate.has(r.chiave)))
  return { partite, sostituzioni }
}

if (import.meta.main) {
  const modo = process.argv[2]
  assert(process.argv.length === 3 && ['genera', 'verifica'].includes(modo))
  const dir = new URL('../runs/P03-01/', import.meta.url)
  const { calendario, riserve } = generaCalendario()
  if (modo === 'genera') mkdirSync(dir, { recursive: true })
  for (const [nome, righe] of Object.entries({ calendario, riserve })) {
    const file = new URL(nome + '.json', dir)
    const testo = '[\n' + righe.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n]\n'
    if (modo === 'genera') writeFileSync(file, testo, { flag: 'wx' })
    assert.equal(readFileSync(file, 'utf8'), testo, nome)
  }
  for (const fase of [1, 2, 3]) {
    const { partite } = preparaFase(calendario, riserve, fase, new Set())
    console.log('Fase', fase, 'partite', partite.length, 'radici', new Set(partite.map(r => r.chiave)).size,
      'famiglie', new Set(partite.map(r => r.famiglia)).size, 'ECO', new Set(partite.map(r => r.eco)).size,
      'riserve', riserve.filter(r => r.fase === fase).length)
  }
  console.log('Orbite del libro', posizioniLibro(calendario, riserve).size)
}
