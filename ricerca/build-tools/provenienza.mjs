// I nomi nel registro sono relativi a ricerca/. Le chiavi degli strumenti
// sono relative all'installazione locale, che può essere condivisa fra copie.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const buildFile = join(root, 'build/provenienza.json')
export const bin = 'llvm-mingw-20261215-ucrt-x86_64/bin/'
export const cmake = 'cmake-4.5.2-windows-x86_64/bin/cmake.exe'
export const tools = {
  compiler: bin + 'clang++.exe', linker: bin + 'ld.lld.exe', cmake, ninja: 'ninja.exe'
}
const toolFiles = [...Object.values(tools), ...[
  'clang-23.exe', 'libLLVM-23.dll', 'libclang-cpp.dll', 'libc++.dll', 'llvm-objdump.exe',
  'llvm-ar.exe', 'llvm-ranlib.exe', 'x86_64-w64-windows-gnu.cfg', 'mingw32-common.cfg'
].map(name => bin + name)]
const portable = path => relative(root, path).replaceAll('\\', '/')
export const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex')
export const hashes = (dir, files) => Object.fromEntries(files.sort().map(f => [f, hash(join(dir, f))]))

function list(directory) {
  return readdirSync(join(root, directory), { recursive: true, withFileTypes: true })
    .filter(f => {
      assert(!f.isSymbolicLink(), 'Collegamento non ammesso fra gli input ' + f.name)
      return f.isFile()
    })
    .map(f => portable(join(f.parentPath, f.name)))
}

export function inputs(toolRoot) {
  const sources = ['CMakeLists.txt', 'compila.ps1', 'toolchain.ps1', 'verifica.ps1',
    ...list('src'), ...list('tests'), ...list('build-tools')]
  return { inputs: hashes(root, sources), toolchain: hashes(toolRoot, toolFiles) }
}

export function moduleTests(sources) {
  return Object.keys(sources).filter(f => f.startsWith('tests/modules/') && f.endsWith('.cpp'))
    .map(f => 'modulo_' + basename(f, '.cpp'))
}

export function outputs(sources) {
  const programs = ['motore', 'regole', 'minimax', 'controllo', ...moduleTests(sources)]
  const artifacts = hashes(root, programs.map(name => 'build/' + name + '.exe'))
  for (const file of Object.keys(artifacts)) {
    const pe = readFileSync(join(root, file))
    const offset = pe.readUInt32LE(0x3c)
    assert.equal(pe.readUInt32LE(offset), 0x4550, 'Intestazione PE ' + file)
    assert.equal(pe.readUInt32LE(offset + 8), 0, 'Timestamp PE non riproducibile ' + file)
  }
  const generated = hashes(root, ['build/CMakeCache.txt', 'build/build.ninja',
    'build/CMakeFiles/rules.ninja', 'build/compile_commands.json'])
  return { artifacts, generated }
}

export function configuration(sources) {
  const cache = readFileSync(join(root, 'build/CMakeCache.txt'), 'utf8')
  assert.match(cache, /^CMAKE_BUILD_TYPE:STRING=Release\s*$/m)
  assert.match(cache, /^CMAKE_GENERATOR:INTERNAL=Ninja\s*$/m)
  const commands = JSON.parse(readFileSync(join(root, 'build/compile_commands.json')))
  const units = commands.map(c => portable(c.file)).sort()
  const expected = Object.keys(sources).filter(f => f.endsWith('.cpp')).sort()
  assert.deepEqual(units, expected, 'Unità di compilazione non corrispondenti agli input')
  for (const { command } of commands) assert.match(command, / -O3 -DNDEBUG -std=c\+\+20 /)
  return { generator: 'Ninja', buildType: 'Release', flags: '-O3 -DNDEBUG -std=c++20', units }
}

function same(saved, current, label) {
  const files = new Set([...Object.keys(saved), ...Object.keys(current)])
  for (const name of files) {
    if (saved[name] !== current[name]) throw new Error(label + ' cambiato o assente, ' + name)
  }
}

export function verifyBuild(toolRoot = join(root, '.tools')) {
  try {
    const record = JSON.parse(readFileSync(buildFile))
    assert.equal(record.schema, 1)
    assert.equal(record.sourceDateEpoch, 0)
    const snapshot = inputs(toolRoot)
    same(record.inputs, snapshot.inputs, 'Input')
    same(record.toolchain, snapshot.toolchain, 'Strumento')
    const products = outputs(snapshot.inputs)
    same(record.artifacts, products.artifacts, 'Binario')
    same(record.generated, products.generated, 'File di configurazione')
    assert.deepEqual(record.configuration, configuration(snapshot.inputs))
    return record
  } catch (error) {
    throw new Error('Build assente o obsoleta. Eseguire compila.ps1. ' + error.message, { cause: error })
  }
}
