// I falsi positivi e negativi della provenienza si provano in una copia
// separata, senza sovrascrivere né la build di lavoro né le sue raccolte.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
  realpathSync, rmSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { hash, root } from './provenienza.mjs'

const tools = realpathSync(join(root, '.tools'))
const scratch = mkdtempSync(join(tools, 'prova build '))
const copy = join(scratch, 'ricerca')
const marker = 'src/annidato/altro/valore.cpp'
const target = 'tests/modules/annidato/prova_build.cpp'
const binary = 'build/motore.exe'

function makeCopy() {
  for (const name of ['src', 'tests', 'build-tools', 'CMakeLists.txt', 'compila.ps1',
    'toolchain.ps1', 'verifica.ps1', '../laboratorio/tattica/package-lock.json',
    '../laboratorio/tattica/node_modules/chess.js/package.json',
    '../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js',
    ...['breve', 'lunga'].map(g => '../laboratorio/risultati/sfida-' + g + '-4096.jsonl.gz')]) {
    const dest = join(copy, name)
    mkdirSync(dirname(dest), { recursive: true })
    cpSync(join(root, name), dest, { recursive: true })
  }
  for (const name of [marker, target]) mkdirSync(dirname(join(copy, name)), { recursive: true })
  writeFileSync(join(copy, marker), 'int buildMarker() { return 713; }\n', { flag: 'wx' })
  writeFileSync(join(copy, target),
    '#include <cstdio>\nint buildMarker();\nint main() { std::printf("%d\\n", buildMarker()); }\n', { flag: 'wx' })
}

function script(name, id) {
  const result = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass',
    '-File', join(copy, name + '.ps1'), '-Strumenti', tools, ...(id ? ['-Id', id] : [])],
  { cwd: copy, windowsHide: true, encoding: 'utf8', timeout: 240000 })
  if (result.error) throw result.error
  return { code: result.status, log: result.stdout + result.stderr }
}
function success(name, id) {
  const { code, log } = script(name, id)
  assert.equal(code, 0, log)
}

function reject(file, content) {
  const path = join(copy, file)
  const saved = existsSync(path) ? { data: readFileSync(path), time: statSync(path).mtime } : null
  writeFileSync(path, content)
  if (saved) utimesSync(path, saved.time, saved.time)
  const { code, log } = script('verifica', 'invalida')
  assert.notEqual(code, 0, log)
  assert(log.includes('Build assente o obsoleta') && log.includes(file), log)
  assert(!existsSync(join(copy, 'runs/invalida')))
  console.log('Rifiuto prima dei test', file, saved ? '(data ripristinata)' : '(aggiunto)')
  if (saved) writeFileSync(path, saved.data)
  else unlinkSync(path)
}

try {
  makeCopy()
  success('compila')
  success('verifica', 'valida')
  const receipt = join(copy, 'runs/valida')
  const result = JSON.parse(readFileSync(join(receipt, 'verifica.json')))
  assert(result.ok && result.tests.length >= 6)
  assert.equal(result.buildHash, hash(join(receipt, 'build.json')))
  for (const file of [marker, target, binary]) assert.equal(result.sha256[file], hash(join(copy, file)))
  assert.equal(readFileSync(join(receipt, 'modulo_prova_build.log'), 'utf8').trim(), '713')
  console.log('Copia con spazi, sorgente e test annidati compilati ed eseguiti. Gruppi', result.tests.length)
  reject('src/annidato/altro/aggiunto.hpp', '#pragma once\n')
  reject(target, '// prova alterata\n')
  reject('build/CMakeCache.txt', 'CMAKE_BUILD_TYPE:STRING=Debug\n')
  reject(binary, readFileSync(join(copy, 'build/regole.exe')))
  const replacement = 'int buildMarker() { return 714; }\n'
  reject(marker, replacement)
  const originalTime = statSync(join(copy, 'build/modulo_prova_build.exe')).mtimeMs
  writeFileSync(join(copy, marker), replacement)
  const old = new Date(originalTime - 300000)
  utimesSync(join(copy, marker), old, old)
  success('compila')
  const result2 = spawnSync(join(copy, 'build/modulo_prova_build.exe'), [], { encoding: 'utf8', windowsHide: true })
  assert.equal(result2.status, 0, result2.stderr)
  assert.equal(result2.stdout.trim(), '714')
  console.log('Ricompilazione da input retrodatato verificata, risultato da 713 a 714')
} finally {
  assert(dirname(realpathSync(scratch)) === tools && basename(scratch).startsWith('prova build '))
  rmSync(scratch, { recursive: true })
}
