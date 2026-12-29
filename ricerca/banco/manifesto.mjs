// I percorsi pubblicati partono dalla radice Git. La lettura fuori linea
// ricostruisce il calendario dai dati congelati e controlla la suite scelta.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { cpus, release, totalmem } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { buildFile, hash, hashes, moduleTests, root, verifyBuild } from '../build-tools/provenienza.mjs'
import { calendar, loadPlan, readDocument, validatePlan } from './piano.mjs'

const repo = resolve(root, '..')
const runs = join(root, 'runs')
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const digestOf = obj => createHash('sha256').update(JSON.stringify(obj)).digest('hex')
const portable = path => path.replaceAll('\\', '/')

function local(file) {
  const name = relative(repo, file)
  assert(name && !isAbsolute(name), 'Percorso non relativo al repository')
  return portable(name)
}

function revision() {
  const git = (...args) => execFileSync('git', ['--no-optional-locks', '--no-replace-objects',
    '-c', 'safe.directory=' + portable(repo), ...args],
  { cwd: repo, windowsHide: true, encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } })
  const commit = git('rev-parse', 'HEAD').trim()
  const status = git('status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all',
    '--', '.', ':(exclude)ricerca/runs')
  const changes = status.split('\0').filter(Boolean).map(line => ({ status: line.slice(0, 2), file: line.slice(3) }))
  return { commit, changes }
}

function environment() {
  return { node: process.version, os: process.platform, version: release(), arch: process.arch,
    cpu: cpus()[0].model.trim(), logical: cpus().length, ram: totalmem() }
}

function sources(planFile, sampleFile) {
  const scripts = readdirSync(import.meta.dirname, { recursive: true })
    .map(portable).filter(f => f.endsWith('.mjs') && !f.startsWith('test/'))
  const files = [planFile, sampleFile, ...scripts.map(f => 'ricerca/banco/' + f),
    'laboratorio/tattica/package-lock.json', 'laboratorio/tattica/node_modules/chess.js/package.json',
    'laboratorio/tattica/node_modules/chess.js/dist/cjs/chess.js']
  return hashes(repo, files)
}

function suite(id, plan, newHash, live) {
  assert.match(id, /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/)
  const dir = join(runs, id)
  const report = read(join(dir, 'verifica.json'))
  const build = read(join(dir, 'build.json'))
  const buildHash = hash(join(dir, 'build.json'))
  assert(report.id === id && report.ok && report.threadsRicerca === plan.threads)
  assert.equal(report.measurements.ttBytes, plan.ttBytes)
  assert.equal(report.buildHash, buildHash)
  assert.equal(build.schema, 1)
  assert.equal(build.configuration.buildType, 'Release')
  assert.deepEqual(report.tests.map(t => t.name),
    ['regole', 'generatore', 'minimax', 'controllo', 'protocollo', ...moduleTests(build.inputs)])
  assert(report.tests.every(t => !t.signal && t.code === 0))
  assert.equal(build.artifacts['build/motore.exe'], newHash, 'Binario diverso dalla suite')
  for (const [file, digest] of Object.entries({ ...build.inputs, ...build.artifacts }))
    assert.equal(report.sha256[file], digest, file)
  if (live) {
    assert.deepEqual(verifyBuild(), build, 'Build diversa dalla suite')
    assert.equal(hash(buildFile), buildHash)
    for (const file of Object.keys(report.sha256).filter(f => f.startsWith('../laboratorio/tattica/')))
      assert.equal(hash(join(root, file)), report.sha256[file], file)
  }
  return { id, buildHash, reportHash: hash(join(dir, 'verifica.json')) }
}

function binaries(oldExe, newExe) {
  const a = statSync(oldExe, { bigint: true }), b = statSync(newExe, { bigint: true })
  assert(a.isFile() && b.isFile())
  assert.notEqual(realpathSync(oldExe), realpathSync(newExe), 'Stesso percorso dei due binari')
  assert(a.dev !== b.dev || a.ino !== b.ino, 'Stesso file dei due binari')
  const binary = file => ({ path: local(file), sha256: hash(file) })
  const old = binary(oldExe), current = binary(newExe)
  assert.notEqual(old.sha256, current.sha256, 'Stesso contenuto dei due binari')
  return { old, new: current }
}

function calendarInfo(plan, sample, schedule) {
  return { sha256: digestOf(schedule), programHash: digestOf({ plan, sample, variants: schedule }),
    counts: Object.fromEntries(Object.entries(schedule).map(([k, v]) => [k, v.length])) }
}

function commands(id, planFile, stage, suiteId, executables) {
  const command = (...args) => ['node', 'ricerca/banco/prova.mjs', ...args]
    .map(s => /^[\w./-]+$/.test(s) ? s : "'" + s.replaceAll("'", "''") + "'").join(' ')
  return {
    congela: command('congela', id, planFile, stage, suiteId, executables.old.path, executables.new.path),
    esegui: command('esegui', id), rapporto: command('rapporto', id), verifica: command('verifica', id)
  }
}

export function congela(dir, { planFile, stage, suiteId, oldExe, newExe = join(root, 'build/motore.exe') }) {
  assert([dir, planFile, oldExe, newExe].every(isAbsolute))
  assert(!existsSync(dir), 'Cartella di prova già presente')
  const executables = binaries(oldExe, newExe)
  const { plan, sample } = loadPlan(planFile, executables)
  assert.equal(plan.version, 3, 'Per nuove acquisizioni serve un piano v3 con i cataloghi UCI')
  if (plan.reference?.sha256) assert.equal(executables.old.sha256, plan.reference.sha256, 'Riferimento inatteso')
  assert(Object.hasOwn(plan.phases, stage) && plan.phases[stage].length, 'Fase sconosciuta')
  const schedule = calendar(plan, sample, plan.phases[stage])
  const id = portable(relative(runs, dir))
  const files = { plan: local(planFile), sample: local(resolve(dirname(planFile), plan.sample)) }
  const manifest = {
    version: 1, id, stage, git: revision(), environment: environment(),
    executables, suite: suite(suiteId, plan, executables.new.sha256, true),
    files: { ...files, sha256: sources(files.plan, files.sample) },
    plan, sample, calendar: calendarInfo(plan, sample, schedule),
    commands: commands(id, files.plan, stage, suiteId, executables), frozen: new Date().toISOString()
  }
  mkdirSync(dirname(dir), { recursive: true })
  mkdirSync(dir)
  const file = join(dir, 'manifesto.json')
  writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' })
  writeFileSync(join(dir, 'manifesto.sha256'), hash(file) + '  manifesto.json\n', { flag: 'wx' })
  return apri(dir, true)
}

export function apri(dir, live = false) {
  const file = join(dir, 'manifesto.json')
  const digest = hash(file)
  assert.equal(readFileSync(join(dir, 'manifesto.sha256'), 'utf8'), digest + '  manifesto.json\n',
    'Hash del manifesto errato')
  const manifest = readDocument(file)
  assert.equal(manifest.version, 1)
  const { plan, sample, stage, files, executables: saved } = manifest
  assert.match(manifest.git.commit, /^[a-f0-9]{40,64}$/)
  assert(Object.hasOwn(plan.phases, stage) && plan.phases[stage].length)
  if (live) assert.equal(plan.version, 3, 'Per nuove acquisizioni serve un piano v3 con i cataloghi UCI')
  validatePlan(plan, sample, saved)
  const schedule = calendar(plan, sample, plan.phases[stage])
  assert.deepEqual(calendarInfo(plan, sample, schedule), manifest.calendar, 'Calendario non conforme')
  for (const f of [files.plan, files.sample, saved.old.path, saved.new.path]) assert(!isAbsolute(f))
  const executables = { old: resolve(repo, saved.old.path), new: resolve(repo, saved.new.path) }
  assert.notEqual(saved.old.sha256, saved.new.sha256)
  assert.notEqual(executables.old, executables.new)
  if (plan.reference?.sha256) assert.equal(saved.old.sha256, plan.reference.sha256)
  assert.deepEqual(suite(manifest.suite.id, plan, saved.new.sha256, live), manifest.suite,
    'Rapporti della suite non conformi')
  assert.deepEqual(commands(manifest.id, files.plan, stage, manifest.suite.id, saved), manifest.commands)
  if (live) {
    assert.deepEqual(binaries(executables.old, executables.new), saved, 'Binari cambiati')
    assert.deepEqual(environment(), manifest.environment, 'Ambiente cambiato')
    assert.deepEqual(sources(files.plan, files.sample), files.sha256, 'Strumenti o dati cambiati')
    assert.deepEqual(loadPlan(resolve(repo, files.plan)), { plan, sample }, 'Piano o campione cambiato')
  }
  return { manifest, digest, plan, sample, schedule, executables }
}
