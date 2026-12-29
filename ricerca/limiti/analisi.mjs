import assert from 'node:assert/strict'
import { balance } from '../qualita/analisi.mjs'
import { child, plan as prior, rootState } from '../qualita/base.mjs'
import { solutions } from '../qualita/campione.mjs'
import { advantage, evaluate } from '../qualita/giudizio.mjs'

const size = 400
const causes = { probe: 'Sola prova stretta', full: 'Figlio completo' }
const reasons = {
  riserva: 'Nessuna scelta completa',
  'livello-completo': 'Ultimo livello completo',
  'senza-U-A': 'Limite superiore di A mancante',
  'senza-L-rivale': 'Limite inferiore di una rivale mancante',
  'nessuna-superiorita': 'Nessuna superiorità stretta',
  cambio: 'Cambio'
}

// Il chiamante ha già controllato la parità e le prove locali. Il giudice
// riparte dal figlio, perciò evaluate aggiunge alla sua profondità la mossa
// forzata e confronta il totale con d+1, non con d.
export function compare({ a, b, depth, next }, children, claim) {
  if (a === b) {
    assert(!children || children.size === 0)
    return { duel: { status: 'uguali', depth: null, values: [] }, sign: 0, cp: null }
  }
  assert(depth >= 1 && next === depth + 1)
  assert.equal(children.size, 2)
  const duel = evaluate([a, b], children, depth + 1, claim)
  if (duel.status === 'incerto') return { duel, sign: 0, cp: null }
  const sign = advantage(...duel.values)
  const cp = duel.values.every(Number.isInteger) ? duel.values[1] - duel.values[0] : null
  return { duel, sign, cp }
}

function counts(rows) {
  const x = rows.length ? balance(rows) : { n: 0, same: 0, certain: 0, estimated: 0, favorable: 0,
    unfavorable: 0, neutral: 0, uncertain: 0, net: 0, delta: null, worst: null, best: null }
  return { ...x, changed: x.n - x.same, worstNet: x.net - x.uncertain }
}

export function verdict({ n, net, worstNet }) {
  assert.equal(n, size)
  const promising = 100 * net >= n && worstNet > 0
  return { promising, verdict: promising ? 'promettente per ulteriori verifiche' : 'non promettente' }
}

function agreements(rows) {
  const tactical = rows.filter(p => p.solution)
  const correctA = p => p.a === p.solution, correctB = p => p.b === p.solution
  const n = tactical.length
  assert.equal(n, 200)
  const a = tactical.filter(correctA).length, b = tactical.filter(correctB).length
  const both = tactical.filter(p => correctA(p) && correctB(p)).length
  return { n, a, b, both, neither: n - a - b + both, lost: a - both, gained: b - both }
}

export async function analyze(rows, children, sample) {
  assert.equal(prior.analysis.difference, 50)
  assert.equal(rows.length, size)
  assert.equal(sample.length, size)
  const answers = await solutions(sample)
  assert.equal(answers.size, 200)
  const remaining = new Map(rows.map(row => [row.id, row]))
  assert.equal(remaining.size, size, 'ID ripetuto')
  const results = sample.map(p => {
    const { id, group } = p, row = remaining.get(id)
    assert(remaining.delete(id), 'ID mancante ' + id)
    const { a, b, next, reason, cause, proof } = row
    const state = rootState(p)
    assert(state.legal.includes(a) && state.legal.includes(b))
    const solution = answers.get(id) ?? null
    if (group === 'tattica') assert(state.legal.includes(solution))
    else assert(group === 'ordinaria' && solution === null)
    const forced = children.get(id)
    assert(Object.hasOwn(reasons, reason))
    assert.equal(reason === 'cambio', a !== b)
    if (a !== b) {
      assert(Object.hasOwn(causes, cause))
      assert.equal(proof.depth, next)
      assert.equal(proof.a.move, a)
      assert.equal(proof.b.move, b)
      assert(proof.b.lower > proof.a.upper)
      for (const move of [a, b]) {
        const c = child(state, move), result = forced?.get(move)
        assert(result, 'Figlio assente ' + id + ' ' + move)
        assert.equal(result.terminal, c.terminal)
        assert.equal(result.claim, c.claim)
      }
    } else assert.equal(cause, null)
    return { ...row, group, solution, ...compare(row, forced, state.claim) }
  })
  const total = counts(results)
  assert.equal(children.size, total.changed)
  const split = (field, keys) => Object.fromEntries(keys.map(k => [k, counts(results.filter(r => r[field] === k))]))
  const groups = split('group', ['ordinaria', 'tattica'])
  assert.equal(groups.ordinaria.n, 200)
  const stops = Object.fromEntries(Object.keys(reasons).map(k => [k, results.filter(r => r.reason === k).length]))
  return { ...total, ...verdict(total), groups, causes: split('cause', Object.keys(causes)),
    reasons: stops, tactical: agreements(results), rows: results }
}

const decimal = x => String(x).replace('.', ',')
const signed = x => x > 0 ? '+' + decimal(x) : decimal(x)
const show = x => x ?? '—'
const outcome = p => p.sign > 0 ? 'favorevole' : p.sign < 0 ? 'sfavorevole' :
  p.duel.status === 'incerto' ? 'incerto' : p.duel.status === 'uguali' ? 'invariata' : 'neutro'
const line = data => '| ' + data.join(' | ') + ' |'

export function tables(r) {
  const lines = ['# Giudizio sulle scelte a 65.536 nodi', '',
    'Su ' + r.n + ' posizioni cambiano ' + r.changed + ' scelte. Saldo ' + signed(r.net) +
    ', pari a **' + signed(r.delta) + ' per 100**. Assegnando ogni incerto al caso peggiore si ottengono ' +
    signed(r.worstNet) + ' scelte nette (' + signed(r.worst) + ' per 100). Segnale **' + r.verdict + '**.', '',
    'Con correttezza e parità confermate, la soglia è almeno una scelta netta per 100 e saldo peggiore ' +
    'strettamente positivo. È una valutazione di sviluppo sulle mosse, senza conclusioni sulla forza in partita.', '',
    '| Gruppo | N | Uguali | Cambi | Favorevoli | Sfavorevoli | Neutri | Incerti | Saldo | Peggiore |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
  for (const [label, x] of [['Totale', r], ['Ordinarie', r.groups.ordinaria], ['Tattiche', r.groups.tattica],
    [causes.probe, r.causes.probe], [causes.full, r.causes.full]])
    lines.push(line([label, x.n, x.same, x.changed, x.favorable, x.unfavorable, x.neutral, x.uncertain, x.net, x.worstNet]))
  const t = r.tactical
  lines.push('', 'Le ultime due righe ripartiscono solo i cambi. A è la mossa pubblicata, B quella scelta ' +
    'con i limiti. Concordanze con la prima risposta tattica su ' + t.n + ' problemi, A ' + t.a +
    ', B ' + t.b + ', comuni ' + t.both + ', perse ' + t.lost + ', recuperate ' + t.gained + '.',
    '', '## Stato al termine della ricerca', '', '| Stato | Posizioni |', '|---|---:|')
  for (const [key, count] of Object.entries(r.reasons)) lines.push(line([reasons[key], count]))
  const changes = r.rows.filter(p => p.a !== p.b)
  lines.push('', '## Confronti AlphaBeta', '',
    'La prova locale su d+1 confronta due mosse e non certifica la migliore in assoluto. ' +
    'Per il giudizio si riparte dalla storia dopo ciascuna mossa, con 1.048.576 nodi per figlio. ' +
    'Valori dalla radice alla profondità comune D, mossa forzata inclusa. Per le stime occorre D > d+1. ' +
    'Terminali e reclami seguono P02-02. M+ e M− indicano matto dato o subito. Matti dello stesso segno ' +
    'sono equivalenti. Tra valori in centipedoni occorrono almeno 50 cp di scarto assoluto. ' +
    'Le stime insufficienti restano visibili e non contribuiscono al saldo.', '',
    'Confronti certi ' + r.certain + ', stime ammesse ' + r.estimated + ', incerti ' + r.uncertain + '.')
  if (changes.length) {
    for (const [name, sign] of [['Guadagni', 1], ['Danni', -1]]) {
      const cases = changes.filter(p => p.sign === sign)
      const mates = cases.filter(p => p.cp === null).map(p => p.id)
      const cp = cases.filter(p => p.cp !== null).sort((a, b) => sign * (b.cp - a.cp)).slice(0, 5)
      lines.push('', '**' + name + '** con cambio di esito di matto, ' + (mates.join(', ') || 'nessuno') +
        '. Scarti maggiori in cp, ' + (cp.map(p => p.id + ' (' + signed(p.cp) + ')').join(', ') || 'nessuno') + '.')
    }
    lines.push('', '| ID | Gruppo | d | A | U(A) | B | L(B) | Prova di B | D | Valore A | Valore B | Esito |',
      '|---|---|---:|---|---:|---|---:|---|---:|---:|---:|---|')
    for (const p of changes) lines.push(line([p.id, p.group, p.depth, p.a, p.proof.a.upper, p.b, p.proof.b.lower,
      causes[p.cause], show(p.duel.depth), ...p.duel.values.map(show), outcome(p)]))
  }
  const data = [['id','gruppo','d','livello','A','B','motivo','causa','U_A','L_B','soluzione','giudizio','D',
    'valore_A','valore_B','scarto_cp','segno']]
  for (const p of r.rows) data.push([p.id, p.group, p.depth, p.next, p.a, p.b, p.reason, p.cause,
    p.proof?.a?.upper, p.proof?.b?.lower, p.solution, p.duel.status, p.duel.depth, p.duel.values[0],
    p.duel.values[1], p.cp, p.sign])
  const csv = data.map(fields => fields.join(',') + '\n').join('')
  return { markdown: lines.join('\n') + '\n', csv }
}
