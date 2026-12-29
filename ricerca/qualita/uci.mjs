import assert from 'node:assert/strict'
import { closeSync, existsSync, openSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { open } from '../banco/sessione.mjs'
import { parse, isTrace, isProfile } from '../banco/risposta.mjs'
import { checkGreeting } from '../banco/cataloghi.mjs'
import { positionKey } from '../banco/ripetizioni.mjs'
import { hash } from '../build-tools/provenienza.mjs'
import { Chess, digests, environment, file, now, plan, read, records, revision, save } from './base.mjs'

const options = mode => [...plan.settings, 'setoption name SearchMode value ' + mode]
const rawName = phase => phase + '.jsonl.gz'
const logName = phase => phase + '.json'

function claimLine(state, move) {
  if (state.claim) return ['info string draw claim available now']
  // Una nuova occorrenza richiede due visite precedenti. Evita lavoro nel caso comune.
  if (+state.fen.split(' ')[4] < 99 && ![...state.history.values()].some(n => n >= 2)) return []
  const board = new Chess(state.fen)
  board.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] })
  if ((state.history.get(positionKey(board.fen())) ?? 0) >= 2 || +board.fen().split(' ')[4] >= 100)
    return ['info string draw claim available with ' + move]
  return []
}

export function validate(state, mode, go, raw) {
  const { lines, ns } = raw
  const p = parse(raw, mode)
  assert.equal(p.ttbytes, plan.ttBytes)
  assert(!lines.some(s => isTrace(s) || isProfile(s)))
  for (const { move } of [p, ...p.levels])
    assert(state.legal.length ? state.legal.includes(move) : move === '0000', 'Mossa illegale ' + move)
  const [, kind, value] = go.split(' ')
  if (state.terminal) {
    assert.deepEqual(lines.slice(0, -2), ['info string terminal ' + state.terminal])
    assert.equal(p.nodes, 1)
    for (const k of ['qnodes', 'tthits', 'probes', 'researches', 'evaluations', 'decisions',
      'open', 'questions', 'interrupted']) assert.equal(p[k], 0)
  } else {
    assert(!lines.some(l => l.startsWith('info string terminal ') || l.startsWith('info string limite di sicurezza')))
    assert.deepEqual(lines.filter(l => l.startsWith('info string draw claim ')), claimLine(state, p.move))
    if (kind === 'nodes') {
      assert(p.nodes > 0 && p.nodes <= +value)
      assert(p.nodes === +value || p.decisions === 128, 'Visite incomplete')
    }
    const intervals = lines.filter(l => l.startsWith('info string interval '))
    assert.equal(intervals.length, mode === 'SogliaConferma' ? p.decisions : 0)
    if (mode !== 'SogliaConferma') assert.equal(p.open, 0)
    const interruptions = lines.filter(l => l.startsWith('info string pvs interrupted '))
    assert(interruptions.length <= 1 && (!interruptions.length || mode !== 'AlphaBeta'))
  }
  const summary = { bestmove: p.move, depth: p.decisions, nodes: p.nodes, ns,
    reserve: !state.terminal && !p.decisions, overrun: kind === 'movetime' && ns > +value * 1e6 }
  return { ...summary, levels: p.levels, terminal: state.terminal, claim: state.claim, summary }
}

// Lo stesso percorso controlla le richieste dal vivo e in rilettura. Ogni
// riga gzip è un membro autonomo, quindi un errore salva il prefisso completo.
export async function session(phase, exe, action) {
  const raw = rawName(phase), log = logName(phase)
  const live = Boolean(exe)
  let engine, fd, pending, metadata, rows, cursor = 0
  if (live) {
    assert.equal(hash(exe), plan.sha256)
    assert.equal(process.version, plan.node)
    assert(!existsSync(file(log)) && !existsSync(file('errore.json')))
    metadata = { phase, start: now(), commit: revision(), environment: environment(), engine: hash(exe) }
    fd = openSync(file(raw), 'wx')
  } else {
    metadata = read(log)
    assert.equal(metadata.phase, phase)
    assert.equal(metadata.engine, plan.sha256)
    assert.deepEqual(metadata.hashes, digests([raw]))
    rows = records(file(raw))
    assert.equal(rows.length, metadata.count)
  }

  async function search(key, state, mode, go) {
    const req = { options: options(mode), position: state.position, go }
    pending = { index: cursor + 1, key, req }
    if (!live) {
      assert.deepEqual(rows[cursor]?.key, key)
      assert.deepEqual(rows[cursor].req, req)
    }
    const result = live ? await engine.search(req) : rows[cursor].raw
    pending.raw = result
    const checked = validate(state, mode, go, result)
    const saved = { key, req, raw: result, summary: checked.summary }
    if (live) writeFileSync(fd, gzipSync(JSON.stringify(saved) + '\n'))
    else assert.deepEqual(rows[cursor], saved)
    cursor++
    pending = undefined
    return checked
  }

  try {
    if (live) {
      engine = await open(exe, { timeoutMs: plan.timeoutMs })
      metadata.greeting = engine.greeting
    }
    checkGreeting('profile', { new: metadata.greeting }, { new: 'modern' })
    const output = await action(search)
    if (live) {
      await engine.close()
      assert.equal(hash(exe), plan.sha256)
      assert.equal(revision(), metadata.commit)
      save(log, { ...metadata, end: now(), count: cursor, hashes: digests([raw]) })
    } else assert.equal(cursor, rows.length, 'Righe estranee')
    return output
  } catch (error) {
    if (live) {
      save('errore.json', { ...metadata, end: now(), completed: cursor, pending,
        message: error.message, exchange: error.exchange })
      await engine?.close().catch(() => {})
    }
    throw error
  } finally {
    if (live) closeSync(fd)
  }
}
