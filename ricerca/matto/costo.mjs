import assert from 'node:assert/strict'
import { calendar as previous, plan, sample } from '../passati/base.mjs'
import { cost, summarize, withinBudget } from '../passati/diagnosi.mjs'
import { solutions } from '../qualita/campione.mjs'

export { sample }
const budgets = ['go nodes 65536', 'go movetime 50']

// Stesso campione con impronta controllata da passati/base, stesso flusso
// Mulberry32 e stesso ordine appaiato. Non si esegue il terzo blocco a 200 ms.
export function calendar() {
  assert.deepEqual(plan.blocks.slice(0, 2), budgets)
  assert.deepEqual(plan.roles, ['riferimento', 'candidato'])
  assert.equal(plan.seeds.cost, 52601)
  const rows = previous().filter(k => budgets.includes(k.go))
  assert.equal(rows.length, 3200)
  return rows
}

function blockStats(pairs, go) {
  const block = pairs.filter(p => p.go === go)
  assert.equal(block.length, 800)
  const byId = Object.groupBy(block, p => p.id)
  for (const { id } of sample) {
    const pair = byId[id]
    assert.deepEqual(pair.map(p => p.rep), [1, 2])
    assert.notEqual(pair[0].riferimento.slot, pair[1].riferimento.slot)
  }

  const total = summarize(block)
  const lost = [], gained = []
  for (const { id, rep, solution, riferimento, candidato } of block) {
    if (!solution) continue
    const r = riferimento.bestmove, c = candidato.bestmove
    if (r === c || (r !== solution && c !== solution)) continue
    const list = r === solution ? lost : gained
    list.push({ id, rep, solution, riferimento: r, candidato: c })
  }
  assert.equal(total.tactics, 400)
  assert.equal(total.riferimento.agreements, total.both + lost.length)
  assert.equal(total.candidato.agreements, total.both + gained.length)
  const twice = rows => Object.entries(Object.groupBy(rows, r => r.id))
    .filter(([, group]) => group.length === 2).map(([id]) => id)
  return { go, ...total, rounds: [1, 2].map(n => summarize(block.filter(p => p.rep === n))),
    ordinary: summarize(block.filter(p => p.group === 'ordinaria')),
    tactical: summarize(block.filter(p => p.group === 'tattica')),
    lost, gained, lossesBoth: twice(lost), gainsBoth: twice(gained) }
}

// Unicamente dopo il controllo UCI delle risposte. Le soluzioni non entrano
// nel calendario, nelle richieste o nelle scelte dei motori.
export async function diagnostic(rows) {
  const expected = calendar()
  assert.equal(rows.length, expected.length)
  for (const [i, row] of rows.entries()) {
    const { bestmove, depth, nodes, ns, reserve, overrun, ...key } = row
    assert.deepEqual(key, expected[i])
    assert(Number.isSafeInteger(ns) && ns > 0)
    assert.equal(reserve, depth === 0)
    assert.equal(overrun, key.go === budgets[1] && ns > 50000000)
    if (key.go === budgets[0]) assert.equal(nodes, 65536)
  }
  const answers = await solutions(sample)
  assert.equal(answers.size, 200)
  const groups = new Map(sample.map(p => [p.id, p.group]))
  const pairs = []
  for (let i = 0; i < rows.length; i += 2) {
    const a = rows[i], b = rows[i + 1]
    const solution = answers.get(a.id) ?? null, group = groups.get(a.id)
    assert.equal(Boolean(solution), group === 'tattica')
    pairs.push({ id: a.id, go: a.go, rep: a.rep, group, solution, [a.role]: a, [b.role]: b })
  }
  const blocks = budgets.map(go => blockStats(pairs, go))
  const { riferimento: ref, candidato: cand } = blocks[0]
  const stats = { cost: cost(ref.ns, cand.ns), within: withinBudget(ref.ns, cand.ns), blocks }
  const keys = ['id', 'go', 'rep', 'slot', 'role', 'bestmove', 'depth', 'nodes', 'ns', 'reserve', 'overrun']
  const csv = [keys.join(','), ...rows.map(r => keys.map(k => r[k]).join(','))].join('\n') + '\n'
  return { stats, csv }
}

const fmt = (n, digits = 3) => n.toFixed(digits).replace('.', ',')
const line = data => '| ' + data.join(' | ') + ' |'

export function diagnosticText(stats) {
  const [fixed, timed] = stats.blocks
  const lines = ['# Costo e scelte di sviluppo', '',
    'Le 400 posizioni di P02-02 ricorrono due volte per budget con ordine invertito. R indica il riferimento, C il candidato. Il costo sulle somme esterne da go a bestmove a 65.536 nodi è **' +
      fmt(stats.cost, 4) + '%**. Il limite inclusivo del 10% è ' + (stats.within ? 'rispettato.' : 'superato.'), '',
    '| Giro a nodi fissi | Coppie | R (ns) | C (ns) | Costo % |', '|---|---:|---:|---:|---:|']
  for (const [i, b] of [...fixed.rounds, fixed].entries()) {
    const r = b.riferimento.ns, c = b.candidato.ns
    lines.push(line([i < 2 ? i + 1 : 'Totale', b.n, r, c, fmt(cost(r, c), 4)]))
  }
  lines.push('', 'La profondità è l’ultima completata, zero per la mossa di riserva. Tutte le osservazioni restano nei denominatori. Uno sforamento indica più di 50.000.000 ns esterni nel blocco a tempo.', '',
    '| Budget | Binario | Ricerche | Nodi totali | Tempo medio ms | Max ms | Profondità media | Sforamenti | Riserve |',
    '|---|---|---:|---:|---:|---:|---:|---:|---:|')
  for (const b of [fixed, timed, timed.tactical]) for (const role of plan.roles) {
    const m = b[role]
    lines.push(line([b.go ?? '50 ms, solo tattiche', role, b.n, m.nodes, fmt(m.meanMs), fmt(m.maxMs), fmt(m.depth),
      b === fixed ? '—' : m.overruns, m.reserves]))
  }
  lines.push('', '## Prima risposta Lichess a 50 ms', '',
    'Ogni giro comprende 200 tattiche. Una perdita indica accordo del solo riferimento, un recupero accordo del solo candidato. Le altre 200 posizioni per giro contribuiscono alle misure di costo e profondità. Il campione è di sviluppo.', '',
    '| Giro | Tattiche | Accordi R | Accordi C | Entrambi | Perse | Recuperate |',
    '|---|---:|---:|---:|---:|---:|---:|')
  for (const [i, b] of [...timed.rounds, timed].entries()) {
    const r = b.riferimento.agreements, c = b.candidato.agreements
    lines.push(line([i < 2 ? i + 1 : 'Totale', b.tactics, r, c, b.both, r - b.both, c - b.both]))
  }
  lines.push('', '| Stesso esito in entrambi i giri | Tattiche su 200 |', '|---|---:|',
    line(['Perse', timed.lossesBoth.length]), line(['Recuperate', timed.gainsBoth.length]))
  if (timed.lost.length || timed.gained.length) {
    lines.push('', '| ID | Giro | Esito | Lichess | R | C |', '|---|---:|---|---|---|---|')
    for (const [name, list] of [['Persa', timed.lost], ['Recuperata', timed.gained]])
      for (const r of list) lines.push(line([r.id, r.rep, name, r.solution, r.riferimento, r.candidato]))
  }
  return lines.join('\n') + '\n'
}
