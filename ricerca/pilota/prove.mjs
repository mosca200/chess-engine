import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { leggi, root, run } from './archivio.mjs'
import { BASE, weightText } from './training.mjs'

const log = []
function prova(nome, programma, args = []) {
  const x = spawnSync(programma, args, { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 8 * 2 ** 20 })
  if (x.error) throw x.error
  if (x.status !== 0) console.error(x.stdout, x.stderr)
  assert.equal(x.status, 0)
  assert.equal(x.stderr, '')
  const testo = x.stdout.trim().replaceAll('\r', '')
  log.push(nome, nome === 'build/minimax.exe' ? testo.split('\n').at(-1) : testo)
  console.log(nome, 'OK')
}
for (const path of Object.keys(leggi(join(run, 'build-C.json')).artifacts)) {
  if (path !== 'build/motore.exe') prova(path, join(root, path))
}
const node = (nome, args) => prova(nome, process.execPath, args)
node('Pesi, punteggi, separazione e riproducibilità', ['pilota/test-training.mjs', 'build/motore.exe'])
node('Calendario', ['pilota/aperture.mjs', 'verifica'])
node('Casi controllati', ['--test', '--test-reporter=spec', 'pilota/pilota.test.mjs', 'pilota/aperture.test.mjs', 'pilota/sfida.test.mjs'])
assert(!/Users[\\/]|[A-Z]:[\\/]/i.test(log.join('\n')))
writeFileSync(join(run, 'prove.log'), log.join('\n') + '\n')
writeFileSync(join(run, 'S.pesi'), weightText(BASE))
