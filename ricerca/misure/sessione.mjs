import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { hrtime } from 'node:process'
import { command } from './piano.mjs'

// Una richiesta alla volta. Il timer esterno comprende le due pipe UCI.
// Nessun parsing dei punteggi, compressione o scrittura su disco fino a bestmove.
export function session(exe) {
  const engine = spawn(exe, [], { windowsHide: true })
  const output = createInterface({ input: engine.stdout })
  let pending, fault, last
  const exit = new Promise(resolve => engine.once('close', (code, signal) => {
    if (pending) fail(new Error('Motore terminato durante ' + pending.text))
    resolve({ code, signal })
  }))
  function fail(error) {
    fault ??= error
    if (pending) {
      clearTimeout(pending.timer)
      pending.reject(fault)
      pending = null
    }
  }
  engine.on('error', fail)
  engine.stdin.on('error', fail)
  engine.stderr.on('data', data => fail(new Error('stderr: ' + data)))
  output.on('line', line => {
    const end = hrtime.bigint()
    if (!pending) return fail(new Error('Risposta fuori turno ' + line))
    const { lines, until, resolve, timer, start } = pending
    lines.push(line)
    if (line === until || (until === 'bestmove' && line.startsWith('bestmove '))) {
      clearTimeout(timer)
      pending = null
      resolve({ lines, wallMs: Number(end - start) / 1e6 })
    }
  })
  function exchange(text, until) {
    if (fault) throw fault
    assert.ok(!pending)
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => fail(new Error('Timeout ' + text)), 10000)
      pending = last = { text, until, lines: [], resolve, reject, timer }
      const payload = text + '\n'
      pending.start = hrtime.bigint()
      engine.stdin.write(payload)
    })
  }
  async function ready(commands) {
    const { lines } = await exchange([...commands, 'isready'].join('\n'), 'readyok')
    assert.deepEqual(lines, ['readyok'])
  }
  return {
    async init({ u3 = false, confirmation = false, trace = false, defense = false } = {}) {
      const { lines } = await exchange('uci', 'uciok')
      assert.ok(lines.includes('option name SearchMode type combo default AlphaBeta var AlphaBeta var PVS var Soglia' +
        (u3 ? ' var SogliaU3' : '') + (confirmation ? ' var SogliaConferma' : '')))
      if (u3) assert.ok(lines.includes('option name TraceQuestions type check default false'))
      if (defense) assert.ok(lines.includes('option name ReuseDefense type check default false'))
      await ready(['ucinewgame', ...(trace ? ['setoption name TraceQuestions value true'] : [])])
      return lines
    },
    async search(fen, trial) {
      const options = ['setoption name SearchMode value ' + trial.mode]
      if (trial.reuse !== undefined) {
        assert.equal(typeof trial.reuse, 'boolean')
        options.push('setoption name ReuseDefense value ' + trial.reuse)
      }
      await ready([...options, 'position fen ' + fen])
      const go = trial.budget === 'd4' ? 'go depth 4' : command(trial.budget)
      Object.assign(trial, await exchange(go, 'bestmove'))
      await ready([]) // Intercetta anche risposte duplicate o tardive.
    },
    async quit() {
      engine.stdin.end('quit\n')
      assert.deepEqual(await exit, { code: 0, signal: null })
      if (fault) throw fault
    },
    abort() {
      engine.kill()
      if (last) return { text: last.text, lines: last.lines }
    }
  }
}
