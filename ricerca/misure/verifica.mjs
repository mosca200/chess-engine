import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { bootstrapSeed, hash, modes, root, sample, schedule, seed, warmup } from './piano.mjs'
import { comparator, parse } from './controlli.mjs'

const read = path => JSON.parse(readFileSync(path))
const lines = data => data.toString('utf8').trimEnd().split('\n').map(line => JSON.parse(line))
const key = fen => fen.split(' ').slice(0, 4).join(' ')

// Controllo sulle fonti e sul confronto indipendente degli insiemi di mosse
// della suite ordinaria. Il riesame non richiede build, chess.js o processi UCI.
function verifyCases(manifest) {
  const { cases, sources } = sample()
  assert.deepEqual(manifest.sources, sources)
  assert.deepEqual(manifest.excluded, { duplicate: [], terminal: [], uniqueMove: [] })
  assert.equal(new Set(cases.map(p => key(p.fen))).size, 320)
  assert.equal(manifest.cases.length, 320)
  const suite = join(root, 'runs', manifest.suite)
  const test = read(join(suite, 'verifica.json'))
  assert.ok(test.ok && test.tests.length === 5 && test.tests.every(t => t.code === 0))
  assert.equal(test.sha256['build/motore.exe'], manifest.binary)
  const moveFile = join(suite, 'generatore.jsonl')
  assert.equal(hash(moveFile), manifest.moveFileHash)
  const legal = new Map(lines(readFileSync(moveFile)).map(p => [p.fen, p.moves]))
  for (const [i, p] of cases.entries()) {
    const moves = legal.get(p.fen)
    assert.ok(moves?.length > 1 && moves.includes(p.reference), p.id)
    assert.deepEqual(manifest.cases[i], { ...p, legal: moves, terminal: false })
  }
  return legal
}

function verifyWarmup(saved, legal, manifest) {
  assert.deepEqual(manifest.warmup, warmup)
  assert.equal(saved.preparation.length, warmup.length * modes.length)
  assert.equal(saved.greeting.at(-1), 'uciok')
  const check = comparator()
  for (const [i, fen] of warmup.entries()) {
    assert.ok(!manifest.cases.some(p => key(p.fen) === key(fen)))
    for (const [j, mode] of modes.entries()) {
      const trial = saved.preparation[i * modes.length + j]
      assert.equal(trial.mode, mode)
      assert.equal(trial.budget, 'n4096')
      check(parse(trial, { id: 'warmup-' + i, fen, legal: legal.get(fen), terminal: false }))
    }
  }
}

export function verify(id) {
  assert.match(id ?? '', /^\d{8}T\d{9}Z-T02-01C$/, 'Usare l’identificativo della cartella T02-01C')
  const dir = join(root, 'runs', id)
  const manifest = read(join(dir, 'manifest.json'))
  const status = read(join(dir, 'raccolta.json'))
  assert.equal(manifest.id, id)
  assert.equal(manifest.seed, seed)
  assert.equal(manifest.bootstrapSeed, bootstrapSeed)
  assert.equal(manifest.resamples, 10000)
  assert.deepEqual(manifest.environment.options.SearchMode, modes)
  assert.deepEqual(manifest.budgets, { n1024: 1, n4096: 1, t50: 3, t200: 3 })
  assert.ok(status.ok && status.completed === 7680 && status.expected === status.completed,
    'Raccolta incompleta, controllare anomalie.json e raccolta.json')
  assert.deepEqual(read(join(dir, 'anomalie.json')), [])
  const legal = verifyCases(manifest)
  verifyWarmup(read(join(dir, 'riscaldamento.json')), legal, manifest)

  const raw = join(dir, 'misure.jsonl.gz')
  assert.equal(hash(raw), status.sha256)
  const trials = lines(gunzipSync(readFileSync(raw)))
  const plan = schedule(manifest.cases, manifest.seed)
  assert.equal(trials.length, status.completed)
  assert.equal(plan.length, manifest.expected)
  assert.equal(trials.length, plan.length)
  const positions = new Map(manifest.cases.map(p => [p.id, p]))
  const check = comparator()
  const rows = trials.map((t, i) => {
    const { id, budget, rep, mode, slot } = t
    assert.deepEqual({ id, budget, rep, mode, slot }, plan[i], 'Ordine inatteso alla riga ' + (i + 1))
    try {
      const row = parse(t, positions.get(id))
      check(row)
      return { ...row, line: i + 1 }
    } catch (error) {
      throw new Error('Riga ' + (i + 1) + ', FEN ' + positions.get(id).fen + '\n' + error.message, { cause: error })
    }
  })
  const coverage = verifyCoverage(manifest.cases, rows)
  return { dir, manifest, status, rows, coverage }
}

// Indipendente dalla funzione che ha generato il calendario. I confronti
// dei prefissi sono eseguiti da comparator, qui se ne misura la copertura.
export function verifyCoverage(cases, rows) {
  const index = new Map()
  for (const r of rows) {
    const k = [r.id, r.mode, r.budget].join('/')
    if (!index.has(k)) index.set(k, [])
    index.get(k).push(r)
  }
  let fixedPairs = 0, fixedCommonLevels = 0, noCommonLevel = 0, rotations = 0
  let commonThree = 0, commonRefs = 0, rootsWithoutTriple = 0
  for (const p of cases) {
    const maxima = {}
    for (const m of modes) {
      const find = budget => index.get([p.id, m, budget].join('/'))
      const a = find('n1024'), b = find('n4096')
      assert.equal(a.length, 1)
      assert.equal(b.length, 1)
      assert.ok(a[0].depth <= b[0].depth, 'Profondità decrescente a nodi fissi ' + p.id)
      fixedPairs++
      fixedCommonLevels += a[0].depth
      if (!a[0].depth) noCommonLevel++
      maxima[m] = b[0].depth
      for (const budget of ['t50', 't200']) {
        const group = find(budget)
        for (const field of ['rep', 'slot']) {
          assert.deepEqual(group.map(r => r[field]).sort(), [1, 2, 3], [p.id, m, budget, field].join(' '))
        }
        rotations++
        maxima[m] = Math.max(maxima[m], ...group.map(r => r.depth))
      }
    }
    const refs = Math.min(maxima.AlphaBeta, maxima.PVS)
    const all = Math.min(refs, maxima.Soglia)
    commonRefs += refs
    commonThree += all
    if (!all) rootsWithoutTriple++
  }
  return { rotations, fixedPairs, fixedCommonLevels, noCommonLevel, commonRefs, commonThree,
    rootsWithoutTriple, iterations: rows.reduce((n, r) => n + r.depth, 0) }
}
