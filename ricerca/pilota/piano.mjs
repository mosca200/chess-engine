import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync, statfsSync } from 'node:fs'
import { cpus, totalmem, release, freemem } from 'node:os'
import { join } from 'node:path'
import { root, run, area, json, leggi, hash, ora, sha } from './archivio.mjs'
import { limiti } from './partite.mjs'
import { BASE, weightText } from './training.mjs'

const file = join(run, 'piano.json')
const mandato = '8f9ffc4656f35a6d5c407089ca6cca68fcf8ab1a'
const stabile = 'b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e'
export const exe = { S: join(root, 'build/stabile.exe'), C: join(root, 'build/motore.exe') }
const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true, encoding: 'utf8' }).trim()
const pilota = 'runs/P03-01/'
const ambiente = () => ({ node: process.version, os: process.platform, arch: process.arch,
  versione: release(), cpu: cpus()[0].model.trim(), logici: cpus().length, ram: totalmem(),
  chess: leggi(join(root, '../laboratorio/tattica/node_modules/chess.js/package.json')).version })
export const libero = () => {
  const stat = statfsSync(area)
  return stat.bavail * stat.bsize
}

function impronte() {
  const file = ['../ORCHESTRATORE.md', '../laboratorio/tattica/package-lock.json',
    '../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js',
    ...['pilota', 'banco', 'conferma', 'qualita', 'selezione', 'replica', 'build-tools'].flatMap(dir =>
      readdirSync(join(root, dir)).filter(n => n.endsWith('.mjs')).map(n => dir + '/' + n)),
    ...Object.keys(leggi(join(run, 'build-C.json')).inputs),
    ...['a', 'b', 'c', 'd', 'e'].map(x => 'runs/P04-02/fonte/' + x + '.tsv'),
    ...['build-S.json', 'build-C.json', 'S.pesi', 'calendario.json', 'riserve.json',
      'PIANO.md', 'APPRENDIMENTO.md', 'APERTURE.md', 'test-engine.log', 'prove.log'].map(n => pilota + n)]
  return Object.fromEntries([...new Set(file)].sort().map(f => [f, f === '../ORCHESTRATORE.md'
    ? sha(readFileSync(join(root, f), 'utf8').replaceAll('\r\n', '\n')) : hash(join(root, f))]))
}

export function verificaPiano(offline = false) {
  const p = leggi(file)
  assert.equal(p.mandato, mandato)
  assert.equal(p.exe.S, stabile)
  assert.deepEqual(p.limiti, limiti)
  assert.equal(p.go, 'go nodes 262144')
  assert.deepEqual(impronte(), p.sha256, 'File cambiati dopo la preregistrazione')
  assert.equal(readFileSync(join(run, 'S.pesi'), 'utf8'), weightText(BASE))
  if (!offline) {
    for (const v of ['S', 'C']) assert.equal(hash(exe[v]), p.exe[v])
    assert.deepEqual(ambiente(), p.ambiente)
    assert.equal(git('status', '--porcelain', '--untracked-files=all', '--', '..', ':(top,exclude)ricerca/runs'), '')
    assert.equal(git('rev-parse', 'HEAD^'), p.codice)
    assert.equal(git('rev-parse', 'HEAD:ricerca/' + pilota + 'piano.json'), git('hash-object', file))
    assert(libero() >= 2 ** 30 && freemem() >= 3 * 2 ** 30, 'Spazio o memoria insufficiente per avviare i flussi')
  }
  return { p, impronta: hash(file) }
}

export const commitPiano = () => git('rev-parse', 'HEAD')

if (import.meta.main) {
  assert.equal(git('rev-parse', 'HEAD^'), mandato)
  assert.equal(git('branch', '--show-current'), 'esperimenti/p03-01')
  assert.equal(git('diff', '--name-only', mandato, '--', '../ORCHESTRATORE.md'), '')
  const versions = {}
  for (const v of ['S', 'C']) {
    const build = leggi(join(run, 'build-' + v + '.json'))
    assert.equal(build.configuration.buildType, 'Release')
    versions[v] = hash(exe[v])
    assert.equal(versions[v], build.artifacts['build/motore.exe'])
    if (v === 'C') for (const [name, h] of Object.entries(build.inputs)) assert.equal(hash(join(root, name)), h)
  }
  assert.equal(versions.S, stabile)
  const piano = { mandato, codice: commitPiano(), data: ora(), ambiente: ambiente(), exe: versions, limiti,
    go: 'go nodes 262144', aperture: 53100, bootstrap: 53101, generazioni: 1, pesi: BASE,
    calendario: [480, 120, 400], sha256: impronte() }
  writeFileSync(file, json(piano), { flag: 'wx', flush: true })
  console.log(hash(file))
}
