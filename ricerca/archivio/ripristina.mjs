// Ricostruzione fuori da build, con i file di d5894d7 e la toolchain locale.
// Con --prova non conserva l'eseguibile. Non avvia mai il motore.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { extract, reference, temporary, tools, tree } from './origine.mjs'

const suite = 'ricerca/runs/20261223T233528650Z-T03-04/verifica.json'
const stamp = 1798068923 // TimeDateStamp PE del motore originale, 2026-12-23T23:35:23Z.
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const [option, ...extra] = process.argv.slice(2)
assert((!option || option === '--prova') && !extra.length, 'Usare node ricerca/archivio/ripristina.mjs [--prova]')
assert(process.platform === 'win32' && process.arch === 'x64', 'Serve la toolchain Windows x64')

await temporary(async temp => {
  const sources = tree(['ricerca/CMakeLists.txt', 'ricerca/src', 'ricerca/tests'])
  extract(temp, [...sources, ...tree([suite])])
  const report = JSON.parse(readFileSync(join(temp, suite)))
  for (const { path } of sources)
    assert.equal(digest(readFileSync(join(temp, path))), report.sha256[path.slice('ricerca/'.length)], path)

  const llvm = join(tools, 'llvm-mingw-20261215-ucrt-x86_64/bin')
  const cmake = join(tools, 'cmake-4.5.2-windows-x86_64/bin/cmake.exe')
  const ninja = join(tools, 'ninja.exe')
  const clang = join(llvm, 'clang++.exe')
  const env = { ...process.env, PATH: [llvm, tools, process.env.PATH].join(delimiter), SOURCE_DATE_EPOCH: String(stamp) }
  const run = (exe, args) => execFileSync(exe, args, { cwd: temp, env, windowsHide: true, encoding: 'utf8' })
  for (const [exe, version] of [[clang, '23.1.8'], [join(llvm, 'ld.lld.exe'), '23.1.8'], [cmake, '4.5.2'], [ninja, '1.13.2']]) {
    const line = run(exe, ['--version']).split(/\r?\n/)[0]
    assert(line.split(' ').includes(version), line)
    console.log(line)
  }
  run(cmake, ['-S', 'ricerca', '-B', 'build', '-G', 'Ninja', '-DCMAKE_BUILD_TYPE=Release',
    '-DCMAKE_CXX_COMPILER=' + clang, '-DCMAKE_MAKE_PROGRAM=' + ninja])
  run(cmake, ['--build', 'build', '--parallel', '1', '--target', 'motore'])
  const cache = readFileSync(join(temp, 'build/CMakeCache.txt'), 'utf8')
  assert.match(cache, /^CMAKE_CXX_FLAGS_RELEASE:STRING=-O3 -DNDEBUG\s*$/m)
  const expected = report.sha256['build/motore.exe']
  const binary = readFileSync(join(temp, 'build/motore.exe'))
  console.log('Git', reference, '·', sources.length, 'sorgenti verificati · C++20 Release -O3 -DNDEBUG')
  console.log('SHA-256 compilazione', digest(binary))
  console.log('SHA-256 suite storica', expected)
  assert.equal(digest(binary), expected, 'Compilazione diversa dalla suite pubblicata, ripristino annullato')
  if (!option) {
    const dir = join(tools, 'ripristino', reference.slice(0, 7))
    mkdirSync(dir, { recursive: true })
    const target = join(dir, 'motore.exe')
    if (!existsSync(target)) writeFileSync(target, binary, { flag: 'wx' })
    assert(lstatSync(target).isFile() && readFileSync(target).equals(binary), 'File preesistente diverso in ' + target)
    console.log('Riferimento verificato', target)
  }
})
