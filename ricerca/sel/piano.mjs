import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { cpus, release, totalmem } from 'node:os'
import { join } from 'node:path'
import { hash, sha, json, leggi, root, ora, run as pilota } from '../pilota/archivio.mjs'
import { limiti } from '../pilota/partite.mjs'
import { run, eseguibili, pesi, verificaFile } from './processi.mjs'

const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true, encoding: 'utf8' }).trim()
const mandato = '2be2e19c640bdd3703d3e2646426f7797a98ade2'
const incorporato = '591137377cafbe327f837578e6be278737a27a27'
const commit = { S: '5fc9244b7bf9d40b176607ae7f0535885868d572', C: 'e22deec7f97f349a35d3035d3a855d3a6123278e' }
const configurazione = { mandato, incorporato, commit, eseguibili, pesi, limiti,
  go: 'go nodes 262144', sogliaCosto: 0.1, seme: 53102, limiteCoppie: 320,
  modello: 'P04-02 pentanomiale logistico', ipotesi: [0, 30], rischi: [0.05, 0.05], soglia: Math.log(19) }
const percorso = join(run, 'piano.json')

function ambiente() {
  const processori = cpus()
  return { node: process.version, os: process.platform, arch: process.arch, versione: release(),
    cpu: processori[0].model.trim(), logici: processori.length, ram: totalmem(),
    chess: leggi(join(root, '../laboratorio/tattica/node_modules/chess.js/package.json')).version }
}

function firma() {
  const nomi = ['../ORCHESTRATORE.md', '../laboratorio/tattica/package-lock.json',
    '../laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js', 'runs/P03-01/SHA256SUMS',
    'runs/P03-01/C.pesi', 'runs/P03-01/campione-1.json.gz',
    ...['sel', 'banco', 'pilota', 'replica', 'selezione', 'conferma', 'qualita', 'build-tools']
      .flatMap(d => readdirSync(join(root, d)).filter(f => f.endsWith('.mjs')).map(f => d + '/' + f)),
    ...['a', 'b', 'c', 'd', 'e'].map(x => 'runs/P04-02/fonte/' + x + '.tsv'),
    ...['APERTURE.md', 'COSTO.md', 'PIANO.md', 'comandi.md', 'build-S.json', 'build-C.json', 'prove.log',
      'campione.json', 'calendario.json', 'scarti.json.gz', 'separazione.json'].map(f => 'runs/P03-01-SEL/' + f)]
  return Object.fromEntries(nomi.sort().map(f => [f, f === '../ORCHESTRATORE.md'
    ? sha(readFileSync(join(root, f), 'utf8').replaceAll('\r\n', '\n')) : hash(join(root, f))]))
}

function build() {
  for (const v of ['S', 'C']) {
    const nome = 'build-' + v + '.json'
    const nuova = leggi(join(run, nome)), precedente = leggi(join(pilota, nome))
    for (const k of ['inputs', 'toolchain', 'configuration', 'versions'])
      assert.deepEqual(nuova[k], precedente[k], 'Build diversa dal pilota ' + v + ' ' + k)
    assert.equal(nuova.configuration.buildType, 'Release')
    assert.equal(nuova.artifacts['build/motore.exe'], eseguibili[v])
    if (v === 'C') for (const [file, digest] of Object.entries(nuova.inputs))
      assert.equal(hash(join(root, file)), digest, file)
  }
}

export function verificaPiano(offline) {
  const p = leggi(percorso)
  assert.deepEqual(p.configurazione, configurazione)
  assert.deepEqual(firma(), p.sha256)
  build()
  verificaFile(offline)
  if (!offline) {
    assert.deepEqual(ambiente(), p.ambiente)
    assert.equal(git('rev-parse', 'HEAD^'), p.codice)
    assert.equal(git('rev-parse', 'HEAD:ricerca/runs/P03-01-SEL/piano.json'), git('hash-object', percorso))
    assert.equal(git('status', '--porcelain', '--untracked-files=all', '--', '..', ':(top,exclude)ricerca/runs/P03-01-SEL'), '')
  }
  return { impronta: hash(percorso), eseguibili, pesi }
}

export const revisione = () => git('rev-parse', 'HEAD')
if (import.meta.main) {
  verificaFile()
  build()
  assert.equal(git('branch', '--show-current'), 'esperimenti/p03-01-sel')
  assert.equal(git('rev-parse', 'HEAD^^1'), mandato)
  assert.equal(git('rev-parse', 'HEAD^^2'), incorporato)
  assert.equal(git('diff', '--name-only', incorporato, '--', '.', ':(exclude)sel', ':(exclude)runs/P03-01-SEL'), '')
  assert.equal(git('diff', '--name-only', mandato, '--', '../ORCHESTRATORE.md'), '')
  assert.equal(git('status', '--porcelain'), '')
  const piano = { configurazione, codice: revisione(), congelato: ora(), ambiente: ambiente(), sha256: firma() }
  writeFileSync(percorso, json(piano), { flag: 'wx', flush: true })
  console.log(hash(percorso))
}
