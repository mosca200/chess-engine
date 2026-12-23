import assert from 'node:assert/strict'
import { oracle, relativeTime, verdict } from './analisi.mjs'
import { summarize } from '../ordine/statistiche.mjs'
import { protocol } from './protocollo.mjs'

const sample = [
  { id: 'B', visits: { Soglia: 10, SogliaConferma: 5, PVS: 4 }, ns: { Soglia: 6, SogliaConferma: 3 } },
  { id: 'A', visits: { Soglia: 20, SogliaConferma: 30, PVS: 19 }, ns: { Soglia: 20, SogliaConferma: 30 } }
]
const t = relativeTime(sample, 'SogliaConferma', 'Soglia')
assert.deepEqual(t, { left: 'SogliaConferma', right: 'Soglia', n: 2, leftNs: 33, rightNs: 26,
  percent: 700 / 26, ci95: [-50, 50] })
assert.deepEqual(relativeTime(sample.toReversed(), t.left, t.right), t)
assert.throws(() => relativeTime([], t.left, t.right))
const o = oracle(sample)
assert.deepEqual([o.best, o.gap, o.residual], [25, 7, 2])
assert.deepEqual([o.costs.Soglia.delta, o.costs.SogliaConferma.delta, o.costs.PVS.delta], [-5, -10, 2])

// Stessi ricampionamenti di T03-02 verificati su dati sintetici.
const cases = Array.from({ length: 19 }, (_, i) => ({ id: String(i), group: 'breve',
  ns: { Soglia: 10 + i, SogliaConferma: 8 + (i * 3) % 17, PVS: i + 1 } }))
const rows = cases.flatMap(p => protocol.modes.flatMap(mode => [1, 2, 3].map(rep => {
  const nodes = 3 + p.ns[mode]
  return { id: p.id, mode, rep, depth: 4, nodes, iterations: [1, 2, 3, nodes].map(nodes => ({ nodes })),
    timeMs: 1, wallMs: 1, qnodes: 0, evaluations: 0, hits: 0, decisions: 4, open: 0, questions: 0,
    interrupted: 0, probes: 0, researches: 0 }
})))
const ref = summarize(cases, rows, protocol.bootstrapSeed, 'SogliaConferma').data.primary
assert.deepEqual(relativeTime(cases, t.left, t.right).ci95, ref.ci95)
const tied = { ...t, leftNs: t.rightNs }
assert(verdict(true, true, [-1, -0.01], tied).proceed)
assert(!verdict(true, true, [-1, -0.01], t).proceed)
assert(!verdict(true, true, [-1, 0], tied).proceed)
assert(!verdict(false, true, [-1, -0.01], tied).proceed)
assert(!verdict(true, false, [-1, -0.01], tied).proceed)
assert.equal(verdict(true, true, [0, 0.01], t).visits, 'inconcludente')
assert.equal(verdict(true, true, [0.01, 1], t).visits, 'aggravio')
assert.equal(verdict(true, true, [-1, -0.01], tied).timeEvidence, 'inconcludente')
console.log('OK · intervallo per FEN, rapporto delle somme, limite della scelta binaria e decisione')
