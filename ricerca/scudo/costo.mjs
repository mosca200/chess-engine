import assert from 'node:assert/strict'
import { json } from '../qualita/base.mjs'
import { solutions } from '../qualita/campione.mjs'
import { cost, summarize, withinBudget } from '../passati/diagnosi.mjs'
import { path, plan, read, sample, save, text } from './base.mjs'
import { measure } from './misure.mjs'

function summarizeChanges(rows) {
  const stats = summarize(rows)
  const details = rows.filter(p => p.solution &&
    ((p.riferimento.bestmove === p.solution) !== (p.candidato.bestmove === p.solution)))
    .map(p => ({ id: p.id, rep: p.rep, solution: p.solution, riferimento: p.riferimento.bestmove,
      candidato: p.candidato.bestmove, change: p.candidato.bestmove === p.solution ? 'recuperata' : 'persa' }))
  const lost = details.filter(p => p.change === 'persa').length
  const gained = details.length - lost
  assert.equal(stats.riferimento.agreements, stats.both + lost)
  assert.equal(stats.candidato.agreements, stats.both + gained)
  return { ...stats, lost, gained, details }
}

export async function diagnostic() {
  const rows = await measure()
  const answers = await solutions(sample)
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
    return { go, ...summarizeChanges(block), rounds: [1, 2].map(n => summarizeChanges(block.filter(p => p.rep === n))) }
  })
  const { riferimento: ref, candidato: cand } = blocks[0]
  const keys = Object.keys(rows[0])
  const csv = [keys.join(','), ...rows.map(r => keys.map(k => r[k]).join(','))].join('\n') + '\n'
  return { stats: { cost: cost(ref.ns, cand.ns), within: withinBudget(ref.ns, cand.ns), blocks }, csv }
}

const fmt = n => n.toFixed(3).replace('.', ',')
const line = data => '| ' + data.join(' | ') + ' |'
function report(stats) {
  const lines = ['# Confronto appaiato', '',
    'Le 400 posizioni ricorrono due volte a ordine invertito. Il costo si calcola sui totali esterni dei due giri a nodi fissi. ' +
    'La soglia del 10% si applica ai nanosecondi interi. Costo **' + stats.cost.toFixed(5).replace('.', ',') + '%**.', '',
    '| Budget | Giro | Motore | N | Nodi | Totale ns | Media ms | Max ms | Prof. | Riserve | Oltre limite | Accordi tattici |',
    '|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
  for (const b of stats.blocks) for (const [i, s] of [b, ...b.rounds].entries()) for (const role of plan.roles) {
    const x = s[role]
    lines.push(line([b.go, i || 'totale', role, s.n, x.nodes, x.ns, fmt(x.meanMs), fmt(x.maxMs),
      fmt(x.depth), x.reserves, x.overruns, x.agreements + '/' + s.tactics]))
  }
  lines.push('', 'I tempi vanno da go a bestmove. Si conta come sforamento ogni tempo esterno oltre 50 ms nel blocco a tempo. ' +
    'La profondità è la media dei livelli completati. La riserva è una risposta senza iterazione completata su posizione non terminale.',
    '', '## Confronti tattici', '', 'Accordo con la prima risposta del problema, a parità di radice e giro. ' +
    'Una scelta diversa può essere valida. Nessun giudice esterno.', '')
  for (const b of stats.blocks) {
    lines.push('### ' + b.go, '', b.changed + ' scelte diverse su ' + b.n + ' confronti, in ' + b.changedRoots +
      ' radici. Soluzioni perse ' + b.lost + ', recuperate ' + b.gained + '.', '',
      '| Radice | Giro | Soluzione | Stabile | Scudo | Esito |', '|---|---|---|---|---|---|')
    for (const d of b.details) lines.push(line(Object.values(d)))
    lines.push('')
  }
  return lines.join('\n')
}

export async function verifyCost(write = false) {
  const { stats, csv } = await diagnostic()
  const files = { 'costo.md': report(stats), 'costo.json': json(stats), 'ricerche.csv': csv }
  for (const [name, data] of Object.entries(files)) {
    if (write) save(name, data)
    assert.equal(text(path(name)), data, name)
  }
  const log = read('misure.json')
  console.log('Misure', log.head, log.count, log.start, log.end, 'costo %', stats.cost, 'entro soglia', stats.within)
  for (const b of stats.blocks) console.log(b.go, b.riferimento, b.candidato, 'perse', b.lost, 'recuperate', b.gained)
  return stats
}

if (import.meta.main) {
  const mode = process.argv[2]
  assert(process.argv.length === 3 && ['salva', 'verifica'].includes(mode))
  await verifyCost(mode === 'salva')
}
