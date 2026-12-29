import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { cpus } from 'node:os'
import { createInterface } from 'node:readline'
import { setTimeout as pause } from 'node:timers/promises'
import { text, tools, plan, now } from './base.mjs'

const sums = () => cpus().reduce(([idle, sum], { times }) => [idle + times.idle,
  sum + Object.values(times).reduce((a, b) => a + b, 0)], [0, 0])

export function monitor() {
  const script = text(new URL('carico.ps1', import.meta.url))
  const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script],
    { cwd: tools, windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] })
  const stream = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
  let previous
  const samples = []
  async function sample() {
    child.stdin.write('sample\n')
    const { value, done } = await stream.next()
    assert(!done, 'Osservatore non disponibile')
    const { ours, other, unknown } = JSON.parse(value)
    const [idle, sum] = sums(), time = now(), ms = performance.now()
    const old = previous
    previous = { idle, sum, time, ms, cpu: new Map(other.map(([id, cpu]) => [id, cpu])) }
    if (!old) return
    const elapsed = ms - old.ms
    assert(elapsed > 0 && sum > old.sum)
    const total = 100 * (1 - (idle - old.idle) / (sum - old.sum))
    let max = 0, chess = 0, engines = 0, gui = 0
    for (const [id, seconds, kind] of other) {
      if (kind === 'engine') engines++
      if (kind === 'gui') gui++
      if (seconds == null || old.cpu.get(id) == null) continue
      const cores = (seconds - old.cpu.get(id)) * 1000 / elapsed
      max = Math.max(max, cores)
      if (kind !== 'other') chess = Math.max(chess, cores)
    }
    const limits = plan.monitor
    const flags = []
    if (total >= limits.aggregatePercent) flags.push('cpu')
    if (max >= limits.otherCore) flags.push('processo')
    if (engines || chess >= limits.chessCore) flags.push('scacchi')
    const rounded = x => +x.toFixed(4)
    const row = { from: old.time, to: time, total: rounded(total), max: rounded(max), chess: rounded(chess),
      engines, gui, unknown, ours: ours.sort((a, b) => a.pid - b.pid), flags }
    samples.push(row)
    return row
  }

  async function ready() {
    await sample()
    for (let i = 0; i < 2; i++) {
      await pause(plan.monitor.intervalMs)
      const row = await sample()
      console.log('Carico prima della serie', row)
      assert(row.total < 25 && !row.flags.length && !row.ours.length, 'Carico da verificare prima di giocare')
    }
  }
  return { ready, sample, samples, close: () => child.stdin.end() }
}

if (import.meta.main) {
  const observer = monitor()
  try { await observer.ready() } finally { observer.close() }
}
