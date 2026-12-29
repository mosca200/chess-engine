import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

// Una riga per posizione. I blocchi limitano la memoria delle osservazioni
// transitorie (due generazioni e tutte le coppie make/undo).
export function* readCases(program, tests) {
  for (let i = 0; i < tests.length; i += 64) {
    const group = tests.slice(i, i + 64)
    const input = group.map(t => t.fen + '\t' + t.prefix + '\n').join('')
    const child = spawnSync(program, ['--sequenza'], {
      input, windowsHide: true, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 30000
    })
    if (child.error) throw child.error
    const lines = child.stdout.trimEnd().split('\n')
    assert.equal(child.status, 0, child.stderr || 'Adattatore interrotto da ' + group[0].id)
    assert.equal(lines.length, group.length, 'Risposte mancanti da ' + group[0].id)
    for (const [j, line] of lines.entries()) yield { test: group[j], actual: JSON.parse(line) }
  }
}
