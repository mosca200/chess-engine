import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'

const quota = 262144
const seme = 13044, repliche = 10000, ranghi = [250, 9750]
const avversari = ['C', 'H']
const percentuale = (n, d) => d ? 100 * n / d : null

function verificaSerie(games) {
  assert.equal(games.length, 192, 'Torneo incompleto')
  const radici = new Set(), famiglie = new Set(games.map(g => g.famiglia))
  assert.equal(famiglie.size, 12)
  for (let i = 0; i < games.length; i += 48) {
    const giro = new Set()
    for (let j = i; j < i + 48; j += 4) {
      const r = games[j]
      assert(r.famiglia && r.chiave && !radici.has(r.chiave))
      radici.add(r.chiave)
      giro.add(r.famiglia)
      for (let k = 0; k < 4; k++) {
        const g = games[j + k], v = avversari[k >> 1]
        assert.equal(g.id, j + k + 1)
        assert.equal(g.apertura, j / 4 + 1)
        assert.equal(g.coppia, Math.floor((j + k) / 2) + 1)
        assert.equal(g.avversario, v)
        assert.deepEqual([g.bianco, g.nero], k % 2 ? [v, 'A'] : ['A', v])
        for (const nome of ['chiave', 'famiglia', 'fen', 'mosse'])
          assert.deepEqual(g[nome], r[nome], 'Linee diverse nella stessa apertura')
        assert(['1-0','0-1','1/2-1/2'].includes(g.result), 'Esito mancante')
        assert(g.replies.length)
      }
    }
    assert.deepEqual(giro, famiglie)
  }
  assert.equal(radici.size, 48)
}

const esitoA = g => g.result === '1/2-1/2' ? 'patta'
  : (g.result === '1-0') === (g.bianco === 'A') ? 'vittoria' : 'sconfitta'

function bilancio(gruppo) {
  const n = gruppo.length
  const vinte = gruppo.filter(g => esitoA(g) === 'vittoria').length
  const patte = gruppo.filter(g => esitoA(g) === 'patta').length
  const perse = n - vinte - patte, punti = vinte + patte / 2
  return { n, vinte, patte, perse, punti, percentuale: percentuale(punti, n) }
}

// Estrazione unica della famiglia per entrambi i confronti. Nessun
// sorteggio di singole partite, neppure all'interno di una famiglia.
function intervalli(perFamiglia) {
  const estrai = random(seme)
  const punti = { C: [], H: [] }
  for (let i = 0; i < repliche; i++) {
    let c = 0, h = 0, n = 0
    for (let j = 0; j < perFamiglia.length; j++) {
      const f = perFamiglia[Math.floor(perFamiglia.length * estrai())]
      c += f.C.punti
      h += f.H.punti
      n += f.C.n
    }
    assert.equal(n, 96)
    punti.C.push(percentuale(c, n))
    punti.H.push(percentuale(h, n))
  }
  const ic = {}
  for (const nome of avversari) {
    punti[nome].sort((a,b) => a - b)
    ic[nome] = ranghi.map(r => punti[nome][r - 1])
  }
  return ic
}

// Il banco ha già verificato per ogni turno la legalità, le risposte UCI
// e l'inferenza. Qui si rifanno il conteggio e il confronto con H dalle PV.
function livelli(q) {
  const lista = []
  for (const line of q.lines) {
    if (!line.startsWith('info depth ')) continue
    const l = line.split(' ')
    const d = Number(l[2]), n = Number(l[l.indexOf('nodes') + 1])
    assert.equal(d, lista.length + 1)
    assert(n > (lista.at(-1)?.n ?? 0) && n <= q.nodi)
    lista.push({ d, n, mossa: l.at(-1) })
  }
  assert.equal(lista.at(-1)?.mossa, q.move)
  return lista
}

function controlla(q, credito) {
  const t = q.traccia, { tipo, nodi } = q
  assert.equal(q.creditoPrima, credito)
  assert.equal(t.credito, credito)
  const l = livelli(q), p = l.find(v => v.n >= 65536 && v.n < quota && v.d < 128)
  assert.equal(t.d, p?.d ?? 0)
  assert.equal(t.n, p?.n ?? 0)
  const h = !p || p.d === 1 ? 1 : p.mossa === l[p.d - 2].mossa ? 0 : credito >= quota ? 2 : 1
  assert.equal(t.h, h)
  if (tipo === 'H') assert.equal(t.a, h)
  if (tipo === 'C' || !p) assert.equal(t.a, 1)
  if (t.a === 2) assert(credito >= quota, 'Credito pregresso insufficiente')
  const tetto = [t.n, quota, 2 * quota][t.a]
  assert([0,1,2].includes(t.a) && Number.isSafeInteger(nodi) && nodi > 0 && nodi <= tetto)
  assert(nodi === tetto || l.length === 128)
  assert.equal(q.creditoDopo, credito + quota - nodi)
  return l
}

// Il saldo è fungibile. Per dare esempi riproducibili si attribuisce
// soltanto la spesa in eccesso alla quota accantonata meno recente.
function addebita(depositi, q) {
  let daPagare = q.nodi - quota
  const fonti = []
  while (daPagare > 0) {
    const f = depositi[0]
    assert(f && f.ply < q.ply)
    const usati = Math.min(daPagare, f.residuo)
    fonti.push({ ply: f.ply, mossa: f.mossa, risparmio: f.risparmio, usati })
    daPagare -= usati
    f.residuo -= usati
    if (!f.residuo) depositi.shift()
  }
  return fonti
}

function esempio(esempi, g, q, l, fonti) {
  const chiave = esitoA(g), ordinaria = l.findLast(v => v.n <= quota), ultima = l.at(-1)
  const cambio = ultima.mossa !== ordinaria.mossa, diversaH = q.traccia.h !== q.traccia.a
  const priorita = 2 * Number(cambio) + Number(diversaH)
  if (esempi[chiave] && esempi[chiave].priorita >= priorita) return
  const { id, famiglia, bianco, nero, result } = g
  const { ply, creditoPrima, creditoDopo, nodi } = q
  esempi[chiave] = { priorita, id, famiglia, bianco, nero, result, ply, creditoPrima, creditoDopo,
    nodi, extra: nodi - quota, fonti, punto: l[q.traccia.d - 1], ordinaria, ultima, cambio, diversaH,
    h: q.traccia.h }
}

const contatori = () => ({ turni: 0, nodi: 0, senzaPunto: 0, arresti: 0, ordinari: 0, estensioni: 0,
  oltreQuota: 0, risparmi: 0, reinvestiti: 0, creditoInutilizzato: 0, diversoDaH: 0,
  decisioni: Array.from({ length: 3 }, () => [0,0,0]) })

function utilizzo(games, esempi) {
  const uso = {}
  for (const g of games) {
    const crediti = { [g.bianco]: 0, [g.nero]: 0 }
    const turni = { ...crediti }, nodi = { ...crediti }, depositi = []
    for (const tipo of [g.bianco, g.nero]) uso[tipo] ??= contatori()
    for (const [j, q] of g.replies.entries()) {
      const { tipo, traccia: t } = q
      assert.equal(q.ply, g.mosse.length + j + 1)
      assert.equal(tipo, q.ply % 2 ? g.bianco : g.nero)
      const l = controlla(q, crediti[tipo])
      crediti[tipo] = q.creditoDopo
      turni[tipo]++
      nodi[tipo] += q.nodi
      assert(nodi[tipo] <= turni[tipo] * quota)
      assert.equal(crediti[tipo], turni[tipo] * quota - nodi[tipo])
      const c = uso[tipo]
      c.turni++
      c.nodi += q.nodi
      if (!t.d) c.senzaPunto++
      if (t.a === 0) c.arresti++
      else if (t.a === 1) c.ordinari++
      else c.estensioni++
      c.decisioni[t.a][t.h]++
      if (t.a !== t.h) c.diversoDaH++
      if (q.nodi < quota) {
        const risparmio = quota - q.nodi
        c.risparmi += risparmio
        if (tipo === 'A' && esempi)
          depositi.push({ ply: q.ply, mossa: q.move, risparmio, residuo: risparmio })
      } else if (q.nodi > quota) {
        c.oltreQuota++
        c.reinvestiti += q.nodi - quota
        if (tipo === 'A' && esempi) esempio(esempi, g, q, l, addebita(depositi, q))
      }
    }
    for (const tipo of [g.bianco, g.nero]) uso[tipo].creditoInutilizzato += crediti[tipo]
  }
  for (const c of Object.values(uso)) {
    assert.equal(c.creditoInutilizzato, c.risparmi - c.reinvestiti)
    assert.equal(c.nodi + c.creditoInutilizzato, c.turni * quota)
    c.nodiPerTurno = c.turni ? c.nodi / c.turni : null
    c.percentualeDiversaH = percentuale(c.diversoDaH, c.turni)
    c.percentualeDiversaAlPunto = percentuale(c.diversoDaH, c.turni - c.senzaPunto)
  }
  return uso
}

export function esito(games, anomalie = 0) {
  assert(Number.isSafeInteger(anomalie) && anomalie >= 0)
  verificaSerie(games)
  const gruppi = Map.groupBy(games, g => g.famiglia)
  const perFamiglia = [...gruppi.keys()].sort().map(famiglia => {
    const partite = gruppi.get(famiglia)
    const C = bilancio(partite.filter(g => g.avversario === 'C'))
    const H = bilancio(partite.filter(g => g.avversario === 'H'))
    assert(C.n === 8 && H.n === 8)
    return { famiglia, C, H }
  })
  const limiti = intervalli(perFamiglia)
  const confronti = {}
  for (const nome of avversari) {
    const lista = games.filter(g => g.avversario === nome)
    assert.equal(lista.length, 96)
    const ic = limiti[nome]
    confronti[nome] = { ...bilancio(lista), ic, pareggioPossibile: ic[0] <= 50 && ic[1] >= 50,
      bianco: bilancio(lista.filter(g => g.bianco === 'A')),
      nero: bilancio(lista.filter(g => g.nero === 'A')), uso: utilizzo(lista) }
  }
  const esempi = { vittoria: null, sconfitta: null, patta: null }
  const uso = utilizzo(games, esempi)
  const candidato = !anomalie && avversari.every(nome => confronti[nome].punti > 48)
  return { candidato, anomalie, ...confronti, perFamiglia, seme, repliche, ranghi, uso, esempi }
}
