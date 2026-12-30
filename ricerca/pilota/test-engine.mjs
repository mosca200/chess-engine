// Da radice, con le due build Release. Solo FEN e ricerche isolate, nessuna partita.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { open } from '../banco/sessione.mjs'
import { hash } from '../build-tools/provenienza.mjs'

const [stable, candidate] = process.argv.slice(2)
assert(stable && candidate, 'Specificare gli eseguibili S e C')
const S = hash(stable), C = hash(candidate)
assert.equal(S, 'b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e')
assert.notEqual(S, C)
const base = [7, 4, 2, 14, -2, 4, 100]
const probe = [9, 6, 3, 5, -4, 8, 17]
const header = 'Andrea-P03-01-v1\n'
const serialize = weights => header + weights.join(' ') + '\n'
const dir = mkdtempSync(join(tmpdir(), 'p03-01-engine-'))
const path = join(dir, 'pesi di prova.txt')
const args = ['--weights', path]
const set = weights => writeFileSync(path, serialize(weights))

// Calcolo manuale del termine fisso e dei sette fattori. Le due strutture
// opposte con saldo ±10 distinguono il troncamento unico dal doppio al 17%.
const cases = [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', 0, 0, 0, 0, 0, 0, 0, 0],
  ['7k/8/8/3P3p/8/8/8/K7', 6, 1, 0, 0, 0, 0, 0, 10],
  ['k7/8/8/8/3p3P/8/8/7K', -6, -1, 0, 0, 0, 0, 0, -10],
  ['1n5k/8/1b6/8/8/2N1B3/8/K7', 0, 0, 6, 4, 0, 0, 0, 0],
  ['7k/1R6/3r4/8/8/8/1K6/8', 0, 0, 0, 0, 1, 0, 4, 0],
  ['6qk/8/8/8/3K4/8/8/1Q6', 0, 0, 0, 0, 0, 0, 12, 0], // esattamente 1.800
  ['6qk/8/8/8/3K4/1N6/8/1Q6', 320, 0, 6, 0, 0, 12, 0, 0]
].flatMap(([board, ...terms]) => ['w', 'b'].map(side => [board + ' ' + side + ' - - 0 1', ...terms]))

function run(options, input, status) {
  const result = spawnSync(candidate, options, { input, encoding: 'utf8', windowsHide: true, timeout: 15000 })
  if (result.error) throw result.error
  assert.equal(result.status, status, result.stderr)
  if (status) {
    assert.equal(result.stdout, '')
    assert.match(result.stderr, /^Errore /)
  } else assert.equal(result.stderr, '')
  return result.stdout
}

function features(weights, options) {
  const input = cases.map(([fen]) => fen + '\n').join('')
  const expected = cases.map(([, fixed, ...terms]) => {
    const score = terms.reduce((sum, term, i) =>
      sum + Math.trunc(term * weights[i] / (i === 6 ? 100 : 1)), fixed)
    return [score, fixed, ...terms].join(' ') + '\n'
  }).join('')
  assert.equal(run([...options, '--features'], input, 0).replaceAll('\r', ''), expected)
}

function negative() {
  const canonical = serialize(base)
  const invalid = ['', header, 'Andrea-P03-01-v2\n' + canonical.slice(header.length),
    canonical.slice(0, -1), canonical.replaceAll('\n', '\r\n'), canonical + '\n', canonical + '\0',
    canonical + canonical, serialize(base.slice(0, 6)), serialize([...base, 0]),
    ...['7.0', '07', '+7', '', ' 7', '99999999999999999999999999'].map(w => serialize([w, ...base.slice(1)]))]
  for (const [i, weight] of base.entries()) {
    for (const bad of [-Math.sign(weight), 2 * weight + Math.sign(weight)]) {
      const altered = base.slice()
      altered[i] = bad
      invalid.push(serialize(altered))
    }
  }
  run(args, 'uci\n', 2) // file assente
  run(['--weights'], 'uci\n', 2)
  run(['--features'], 'fen errata\n', 2)
  for (const text of invalid) {
    writeFileSync(path, text)
    run(args, 'uci\n', 2)
  }
  set(base)
  run([...args, ...args], 'uci\n', 2)
  return invalid.length + 4
}

const positions = ['position startpos',
  'position startpos moves g1f3 b8c6 d2d4 d7d5 c1f4 g8f6',
  'position fen 8/p4p2/1pp5/6Pp/1PP1KPkP/P7/8/8 b - - 2 43']

async function search(exe, argv, afterStart) {
  const session = await open(exe, { args: argv, timeoutMs: 30000 })
  try {
    afterStart?.()
    const result = [session.greeting]
    const options = ['setoption name SearchMode value PVS', 'setoption name TraceQuestions value false',
      'setoption name ReuseDefense value false', 'setoption name ProfileSearch value Off']
    for (const position of positions) {
      const { lines } = await session.search({ position, go: 'go nodes 262144', options })
      assert(lines.some(line => /^info string total nodes 262144 .* ttbytes 125829120 .* mode PVS /.test(line)))
      assert.match(lines.at(-1), /^bestmove [a-h][1-8][a-h][1-8][qrbn]?$/)
      result.push(lines.map(line => line.replace(/ (?:time|peakbytes) \d+/g, '')))
    }
    return result
  } finally {
    await session.close()
  }
}

try {
  const rejected = negative()
  features(base, [])
  const valid = [base, probe, base.map(() => 0), base.map(w => w * 2)]
  for (const weights of valid) {
    set(weights)
    features(weights, args)
  }
  const reference = await search(stable, [])
  assert.deepEqual(await search(candidate, []), reference)
  set(base)
  assert.deepEqual(await search(candidate, args), reference)
  set(probe)
  const modified = await search(candidate, args, () => set(base))
  const firstScores = result => result.slice(1).map(lines =>
    lines.find(line => line.startsWith('info depth 1 ')).match(/ score cp (-?\d+) /)[1])
  assert.notDeepEqual(firstScores(modified), firstScores(reference))
  set(probe)
  assert.deepEqual(await search(candidate, args), modified)
  console.log(JSON.stringify({ S, C, rejected, featureChecks: (valid.length + 1) * cases.length,
    positions: positions.length, nodes: 262144, parityDefault: true, parityBase: true,
    modifiedSearch: true, loadedOnce: true }))
} finally {
  try { unlinkSync(path) } catch (e) { if (e.code !== 'ENOENT') throw e }
  rmdirSync(dir)
}
