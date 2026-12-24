import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { bin, buildFile, configuration, inputs, outputs, root, tools } from './provenienza.mjs'

const toolRoot = resolve(process.argv[2] ?? join(root, '.tools'))
const build = join(root, 'build')
const tool = file => join(toolRoot, file)
// Il timestamp PE del linker non deve dipendere dall'ora della compilazione.
const sourceDateEpoch = 0
const env = { ...process.env, SOURCE_DATE_EPOCH: String(sourceDateEpoch), PATH: [tool(bin), toolRoot, process.env.PATH].join(';') }

function execute(program, args, capture = false) {
  const result = spawnSync(tool(program), args, {
    cwd: root, env, windowsHide: true, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit'
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(program + ' terminato con errore ' + (result.stderr ?? result.status))
  return result.stdout
}

const start = new Date().toISOString()
const before = inputs(toolRoot)
const versions = {}
for (const [label, file] of Object.entries(tools)) {
  const version = execute(file, ['--version'], true)
  versions[label] = version.split(/\r?\n/)[0]
  if (label === 'compiler') {
    assert.match(version, /^Target: x86_64-w64-windows-gnu\s*$/m)
    versions.target = 'x86_64-w64-windows-gnu'
  }
  console.log(versions[label])
}

// Anche quando si ripristinano i timestamp, nessun oggetto preesistente
// può ricevere la provenienza delle sorgenti attuali.
execute(tools.cmake, ['--fresh', '-S', root, '-B', build, '-G', 'Ninja',
  '-DCMAKE_BUILD_TYPE=Release', '-DCMAKE_EXPORT_COMPILE_COMMANDS=ON',
  '-DCMAKE_CXX_FLAGS:STRING=', '-DCMAKE_CXX_FLAGS_RELEASE:STRING=-O3 -DNDEBUG',
  '-DCMAKE_CXX_COMPILER=' + tool(tools.compiler), '-DCMAKE_MAKE_PROGRAM=' + tool(tools.ninja)])
execute(tools.cmake, ['--build', build, '--clean-first', '--parallel', '1'])

const image = execute(bin + 'llvm-objdump.exe', ['-p', join(build, 'motore.exe')], true)
assert.match(image, /file format coff-x86-64/)
const dll = [...image.matchAll(/DLL Name:\s*(\S+)/g)].map(m => m[1])
assert(dll.length > 0)
const record = {
  schema: 1, start, sourceDateEpoch, node: process.version, versions, ...before,
  configuration: configuration(before.inputs), ...outputs(before.inputs), dll
}
assert.deepEqual(inputs(toolRoot), before, 'Input modificati durante la compilazione')
record.end = new Date().toISOString()
writeFileSync(buildFile, JSON.stringify(record, null, 2) + '\n')
console.log('Dipendenze motore.exe', ...dll)
console.log('SHA-256 motore.exe', record.artifacts['build/motore.exe'])
console.log('Registro', buildFile)
