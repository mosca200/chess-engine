import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { hrtime } from 'node:process'
import { createInterface } from 'node:readline'

function duration(ms) {
  assert(Number.isSafeInteger(ms) && ms > 0 && ms <= 0x7fffffff, 'Timeout UCI non valido')
  return ms
}

function command(line) {
  assert(typeof line === 'string' && line.length && !/[\r\n]/.test(line), 'Una riga per comando UCI')
  return line
}

// Una sessione conserva un solo processo. Una ricerca comprende la barriera
// iniziale, il tratto misurato e una seconda barriera per le risposte tardive.
export async function open(exe, { timeoutMs = 10000, closeMs = 2000, args = [], onSend } = {}) {
  duration(timeoutMs)
  duration(closeMs)
  const child = spawn(exe, args, { windowsHide: true })
  const output = createInterface({ input: child.stdout, crlfDelay: Infinity })
  let pending, fault, closing, busy = false
  const exit = new Promise(resolve => child.once('close', (code, signal) => {
    if (!closing || pending) fail(new Error('Processo UCI terminato prematuramente ' + (signal ?? code)))
    resolve({ code, signal })
  }))

  function clear() {
    const active = pending
    pending = undefined
    clearTimeout(active.timer)
    clearTimeout(active.stopTimer)
    return active
  }

  function fail(error) {
    fault ??= error
    if (pending) {
      const active = clear()
      fault.exchange = { sent: active.sent, lines: active.lines }
      active.reject(fault)
    }
    // Dopo un errore il flusso potrebbe essere disallineato. Non riutilizzarlo.
    if (child.pid && child.exitCode === null && !child.killed) child.kill('SIGKILL')
  }

  child.on('error', fail)
  child.stdin.on('error', fail)
  output.on('error', fail)
  child.stderr.on('data', data => fail(new Error('stderr UCI ' + data)))
  output.on('line', line => {
    const end = hrtime.bigint()
    if (!pending) return fail(new Error('Risposta UCI fuori turno ' + line))
    const { lines, start, until, probe } = pending
    if (line === 'readyok' && probe) {
      if (probe.readyNs != null) return fail(new Error('readyok duplicato'))
      probe.readyNs = Number(end - start)
      return
    }
    lines.push(line)
    const last = line.startsWith('bestmove ') ? 'bestmove' : line
    if (last === until) {
      const active = clear()
      active.resolve({ lines, ns: Number(end - start), ...active.probe, ...active.stop })
    } else if (['uciok', 'readyok', 'bestmove'].includes(last)) {
      fail(new Error('Risposta UCI inattesa ' + line + ', attesa ' + until))
    }
  })

  function exchange(sent, until, { timeoutMs: limit = timeoutMs, stopAfterMs, readyDuring = false } = {}) {
    if (fault) throw fault
    assert(!pending && !closing, 'Sessione UCI occupata o chiusa')
    duration(limit)
    if (stopAfterMs != null) assert(duration(stopAfterMs) < limit)
    onSend?.(sent)
    const payload = sent + '\n'
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => fail(new Error('Timeout UCI ' + sent)), limit)
      const active = pending = { sent, until, resolve, reject, lines: [], timer }
      if (readyDuring) active.probe = { readyNs: null }
      if (stopAfterMs != null) {
        active.stop = { stopNs: null }
        active.stopTimer = setTimeout(() => {
          active.stop.stopNs = Number(hrtime.bigint() - active.start)
          child.stdin.write('stop\n')
        }, stopAfterMs)
      }
      // Fra questi due estremi si raccolgono solamente le righe UCI in memoria.
      active.start = hrtime.bigint()
      child.stdin.write(payload)
      if (readyDuring) child.stdin.write('isready\n')
    })
  }

  async function barrier(commands = []) {
    const { lines } = await exchange([...commands.map(command), 'isready'].join('\n'), 'readyok')
    assert.deepEqual(lines, ['readyok'])
    if (fault) throw fault
  }

  async function run(action) {
    assert(!busy, 'Operazioni UCI concorrenti')
    busy = true
    try {
      return await action()
    } finally {
      busy = false
    }
  }

  async function shutdown() {
    if (pending) fail(new Error('Sessione UCI chiusa con richiesta in corso'))
    if (!fault) child.stdin.end('quit\n')
    const timer = setTimeout(() => fail(new Error('Timeout UCI quit')), closeMs)
    try {
      const result = await exit
      if (fault) throw fault
      assert.deepEqual(result, { code: 0, signal: null })
    } finally {
      clearTimeout(timer)
      output.close()
    }
  }

  function close() {
    return closing ??= shutdown()
  }

  try {
    const { lines: greeting } = await exchange('uci', 'uciok')
    await barrier(['ucinewgame'])
    return {
      greeting,
      ready: commands => run(() => barrier(commands)),
      search: ({ position, go, options = [], ...timers }) => run(async () => {
        assert.match(command(go), /^go(?: |$)/)
        await barrier(position == null ? options : [...options, position])
        const answer = await exchange(go, 'bestmove', timers)
        await barrier()
        return answer
      }),
      close
    }
  } catch (error) {
    await close().catch(() => {})
    throw error
  }
}
