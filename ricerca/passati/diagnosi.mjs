import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { dir as previous } from '../qualita/base.mjs'
import { solutions } from '../qualita/campione.mjs'
import { plan, sample } from './base.mjs'
import { measure } from './misure.mjs'

const count = (rows, f) => rows.filter(f).length
const sum = (rows, f) => rows.reduce((s, row) => s + f(row), 0)

// Il CSV è quello sigillato nel piano, senza campi quotati. Solo gli errori
// comuni della misura primaria determinano la lista diagnostica.
function historical() {
  const csv = readFileSync(join(previous, 'coppie.csv'), 'utf8')
  assert(!csv.includes('"'))
  const [keys, ...data] = csv.trimEnd().split('\n').map(line => line.split(','))
  const list = new Map()
  for (const fields of data) {
    assert.equal(fields.length, keys.length)
    const p = Object.fromEntries(keys.map((k, i) => [k, fields[i]]))
    if (p.budget !== 't50' || !['cp', 'matto'].includes(p.common)) continue
    assert.equal(p.PVS_bestmove, p.SogliaConferma_bestmove)
    const entry = { shared: p.PVS_bestmove, judge: p.ref }
    if (list.has(p.id)) assert.deepEqual(entry, list.get(p.id))
    list.set(p.id, entry)
  }
  assert.equal(list.size, 11)
  return list
}

export function cost(referenceNs, candidateNs) {
  assert(Number.isSafeInteger(referenceNs) && referenceNs > 0)
  assert(Number.isSafeInteger(candidateNs) && candidateNs > 0)
  return 100 * (candidateNs / referenceNs - 1)
}

export function withinBudget(referenceNs, candidateNs) {
  return 10n * BigInt(candidateNs) <= 11n * BigInt(referenceNs)
}

export function summarize(pairs) {
  assert(pairs.length > 0)
  const tactics = pairs.filter(p => p.solution)
  const agrees = (p, role) => p[role].bestmove === p.solution
  const summary = { n: pairs.length, changed: count(pairs, p => p.riferimento.bestmove !== p.candidato.bestmove),
    changedRoots: new Set(pairs.filter(p => p.riferimento.bestmove !== p.candidato.bestmove).map(p => p.id)).size,
    tactics: tactics.length, both: count(tactics, p => plan.roles.every(role => agrees(p, role))) }
  for (const role of plan.roles) {
    const data = pairs.map(p => p[role])
    const nodes = data.map(m => m.nodes), times = data.map(m => m.ns).sort((a, b) => a - b)
    const ns = sum(data, m => m.ns)
    summary[role] = { ns, nodes: sum(data, m => m.nodes), minNodes: Math.min(...nodes), maxNodes: Math.max(...nodes),
      depth: sum(data, m => m.depth) / data.length, reserves: count(data, m => m.reserve),
      overruns: count(data, m => m.overrun), maxMs: times.at(-1) / 1e6,
      meanMs: ns / data.length / 1e6, agreements: count(tactics, p => agrees(p, role)) }
  }
  return summary
}

export async function diagnostic() {
  const rows = await measure()
  const answers = await solutions(sample), old = historical()
  const roots = new Map(sample.map(p => [p.id, p]))
  const pairs = []
  for (let i = 0; i < rows.length; i += 2) {
    const a = rows[i], b = rows[i + 1]
    assert(a.id === b.id && a.rep === b.rep && a.go === b.go && a.role !== b.role && a.slot === 1 && b.slot === 2)
    const solution = answers.get(a.id) ?? null
    const { group } = roots.get(a.id)
    assert.equal(Boolean(solution), group === 'tattica')
    pairs.push({ id: a.id, group, solution, go: a.go, rep: a.rep, [a.role]: a, [b.role]: b })
  }
  const blocks = plan.blocks.map(go => {
    const block = pairs.filter(p => p.go === go)
    assert.equal(block.length, 800)
    const byId = Object.groupBy(block, p => p.id)
    for (const { id } of sample) {
      const both = byId[id]
      assert.deepEqual(both.map(p => p.rep), [1, 2])
      assert.notEqual(both[0].riferimento.slot, both[1].riferimento.slot)
    }
    const detail = [...old].map(([id, before]) => ({
      id, ...before, solution: answers.get(id) ?? null,
      choices: byId[id].map(p => plan.roles.map(role => p[role].bestmove))
    }))
    return { go, ...summarize(block), rounds: [1, 2].map(n => summarize(block.filter(p => p.rep === n))),
      ordinary: summarize(block.filter(p => p.group === 'ordinaria')),
      tactical: summarize(block.filter(p => p.group === 'tattica')), detail }
  })
  const { riferimento: ref, candidato: cand } = blocks[0]
  const keys = Object.keys(rows[0])
  const csv = [keys.join(','), ...rows.map(r => keys.map(k => r[k]).join(','))].join('\n') + '\n'
  return { stats: { cost: cost(ref.ns, cand.ns), within: withinBudget(ref.ns, cand.ns), blocks }, csv }
}

const fmt = n => n.toFixed(3).replace('.', ',')
const line = data => '| ' + data.join(' | ') + ' |'
export function diagnosticText(stats) {
  const lines = ['# Confronto diagnostico PVS', '',
    'Le 400 radici di P02-02 ricorrono due volte per budget con ordine invertito. Il costo è calcolato sul totale esterno dei due giri a visite fisse. Risultato **' + fmt(stats.cost) + '%**.', '',
    '| Budget | Binario | N | Nodi totali | Min | Max | Tempo totale (ms) | Media (ms) | Max (ms) | Profondità media | Oltre | Riserve |',
    '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
  for (const b of stats.blocks) for (const role of plan.roles) {
    const m = b[role]
    lines.push(line([b.go, role, b.n, m.nodes, m.minNodes, m.maxNodes, fmt(m.ns / 1e6), fmt(m.meanMs),
      fmt(m.maxMs), fmt(m.depth), m.overruns, m.reserves]))
  }
  lines.push('', 'Oltre conta le durate da go a bestmove superiori al movetime. La profondità è l’ultima completa, zero in caso di riserva. Tutte le ricerche misurate restano nei denominatori.', '',
    '| Giro a nodi fissi | Coppie | Riferimento (ns) | Candidato (ns) | Costo % |', '|---|---:|---:|---:|---:|')
  for (const [i, b] of [...stats.blocks[0].rounds, stats.blocks[0]].entries()) {
    const r = b.riferimento.ns, c = b.candidato.ns
    lines.push(line([i < 2 ? i + 1 : 'Totale', b.n, r, c, fmt(cost(r, c))]))
  }
  lines.push('', '## Mosse effettive e accordo con la prima risposta Lichess', '',
    '| Budget | Cambi su 800 | Radici con cambi su 400 | Mediogiochi su 400 | Tattiche su 400 | Accordi R su 400 | Accordi C su 400 | Entrambi | Solo R | Solo C |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
  for (const b of stats.blocks) {
    const r = b.riferimento.agreements, c = b.candidato.agreements
    lines.push(line([b.go, b.changed, b.changedRoots, b.ordinary.changed, b.tactical.changed,
      r, c, b.both, r - b.both, c - b.both]))
  }
  lines.push('', '## Undici radici con errori comuni a 50 ms in P02-02', '',
    'R indica il riferimento, C il candidato. Ogni cella mostra le mosse R / C nel primo e nel secondo giro, separati da una virgola. Identiche repliche sono indicate con ×2. Il giudice storico e la prima risposta tattica sono riportati solo per confronto.', '',
    '| ID | Comune storica | Giudice storico | Lichess | 65.536 nodi | 50 ms | 200 ms |',
    '|---|---|---|---|---|---|---|')
  for (const [i, p] of stats.blocks[0].detail.entries()) {
    const choices = stats.blocks.map(b => {
      assert.equal(b.detail[i].id, p.id)
      const [a, z] = b.detail[i].choices.map(pair => pair.join(' / '))
      return a === z ? a + ' ×2' : a + ', ' + z
    })
    lines.push(line([p.id, p.shared, p.judge, p.solution ?? '—', ...choices]))
  }
  return lines.join('\n') + '\n'
}
