import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { arch, cpus, platform, release } from 'node:os'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fonti } from './estrai.mjs'

const require = createRequire(new URL('../../laboratorio/tattica/package.json', import.meta.url))
const base = 'daa56a398f1b953a8542d4f58c1b0293f00f7864'
export const dir = 'ricerca/runs/IA-01/'
export const build = 'ricerca/build/ia01-'
export const sha = data => createHash('sha256').update(data).digest('hex')
const hash = name => sha(readFileSync(name))
export const json = x => JSON.stringify(x, null, 2) + '\n'
const git = (...args) => execFileSync('git', args, { windowsHide: true, encoding: 'utf8' }).trim()
const piano = dir + 'piano.json'

function codice() {
  const sorgenti = git('ls-files', 'ricerca/src', 'ricerca/banco/partite.mjs',
    'ricerca/banco/ripetizioni.mjs', 'ricerca/banco/risposta.mjs', 'ricerca/banco/json.mjs', 'ricerca/ia01',
    'ORCHESTRATORE.md', dir + 'PIANO.md', dir + 'ESTRATTORE.md', dir + 'GIUDICE.md',
    'laboratorio/tattica/package-lock.json').split('\n')
  assert(sorgenti.includes('ricerca/ia01/verifica.cpp') && sorgenti.includes(dir + 'PIANO.md'))
  return Object.fromEntries([...sorgenti.map(name => [name, hash(name)]),
    ['chess.js', hash(require.resolve('chess.js'))]])
}

function eseguibili() {
  return Object.fromEntries(['verifica', 'giudice'].map(name => [name, hash(build + name + '.exe')]))
}

function ambiente() {
  return { sistema: [platform(), release(), arch()], cpu: cpus()[0].model, logici: cpus().length,
    node: process.version, hashNode: hash(process.execPath), chess: require('chess.js/package.json').version,
    git: git('--version') }
}

export function congela(tools) {
  assert.equal(git('status', '--porcelain'), '')
  assert.equal(git('branch', '--show-current'), 'esperimenti/ia-01')
  assert.equal(git('rev-parse', 'HEAD^'), base)
  assert.equal(git('diff', '--name-only', '5fc9244b7bf9d40b176607ae7f0535885868d572', 'HEAD', '--', 'ricerca/src'), '')
  const clang = resolve(tools ?? 'ricerca/.tools', 'llvm-mingw-20261215-ucrt-x86_64/bin/clang++.exe')
  const versione = execFileSync(clang, ['--version'], { windowsHide: true, encoding: 'utf8' }).split(/\r?\n/)[0]
  const data = { mandato: base, codice: git('rev-parse', 'HEAD'), utc: new Date().toISOString(),
    ambiente: ambiente(), compilatore: { versione, sha256: hash(clang), SOURCE_DATE_EPOCH: 0 },
    gitS: '5fc9244b7bf9d40b176607ae7f0535885868d572',
    releaseS: 'b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e',
    eseguibili: eseguibili(), file: codice(), fonti: fonti() }
  writeFileSync(piano, json(data), { flag: 'wx' })
  console.log('Piano', hash(piano), data.codice)
}

export function controlla(offline = false) {
  const p = JSON.parse(readFileSync(piano, 'utf8'))
  assert.equal(p.mandato, base)
  assert.equal(git('rev-parse', p.codice + '^'), base)
  assert.deepEqual(p.file, codice())
  if (!offline) {
    assert.equal(git('rev-parse', 'HEAD^'), p.codice)
    assert.equal(git('diff', '--name-only', p.codice, 'HEAD'), piano)
    assert.equal(git('diff', 'HEAD', '--', piano), '')
    assert.deepEqual(p.eseguibili, eseguibili())
    assert.deepEqual(p.ambiente, ambiente())
  }
  assert.deepEqual(p.fonti, fonti())
  return hash(piano)
}