// Senza avviare compilatore o motore. Le sostituzioni interessano solo
// copie temporanee dei file di ingresso, fuori dagli archivi.
import assert from 'node:assert/strict'
import { copyFileSync, linkSync, mkdtempSync, readFileSync, realpathSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { hash, root } from '../../build-tools/provenienza.mjs'
import { apri, congela } from '../manifesto.mjs'

const [input, stage, suiteId, oldInput, newInput = join(root, 'build/motore.exe')] = process.argv.slice(2)
assert(oldInput, 'Uso: node ricerca/banco/test/manifesto.mjs piano fase suite riferimento [nuovo]')
const tools = realpathSync(join(root, '.tools'))
const scratch = mkdtempSync(join(tools, 'prova manifesto '))
try {
  const dir = join(scratch, 'risultati')
  const planFile = join(scratch, 'piano.json')
  const sampleFile = join(scratch, 'campione.jsonl')
  const oldExe = join(scratch, 'riferimento.exe')
  const newExe = join(scratch, 'nuovo.exe')
  const other = join(scratch, 'copia.exe')
  const plan = JSON.parse(readFileSync(input))
  copyFileSync(resolve(dirname(input), plan.sample), sampleFile)
  writeFileSync(planFile, JSON.stringify({ ...plan, title: 'Prova con ": e \\', sample: basename(sampleFile) }))
  copyFileSync(oldInput, oldExe)
  copyFileSync(newInput, newExe)
  const options = { planFile, stage, suiteId, oldExe, newExe }
  const trial = values => congela(dir, { ...options, ...values })
  const savedPlan = readFileSync(planFile)
  const ambiguous = savedPlan.toString().replace('"catalogs":{', '"catalogs":{"o\\u006cd":"legacy",')
  assert.deepEqual(JSON.parse(ambiguous), JSON.parse(savedPlan))
  writeFileSync(planFile, ambiguous)
  assert.throws(() => trial(), /Chiavi duplicate/)
  const previous = JSON.parse(savedPlan)
  delete previous.catalogs
  for (const version of [1, 2]) {
    writeFileSync(planFile, JSON.stringify({ ...previous, version }))
    assert.throws(() => trial(), /serve un piano v3/)
  }
  writeFileSync(planFile, savedPlan)
  assert.throws(() => trial({ newExe: oldExe }), /Stesso percorso/)
  linkSync(oldExe, other)
  assert.throws(() => trial({ newExe: other }), /Stesso file/)
  unlinkSync(other)
  copyFileSync(oldExe, other)
  assert.throws(() => trial({ newExe: other }), /Stesso contenuto/)
  writeFileSync(other, 'binario estraneo')
  assert.throws(() => trial({ newExe: other }), /diverso dalla suite/)
  const run = trial()
  assert.deepEqual(apri(dir, true), run)
  assert.deepEqual(apri(dir), run)
  assert.throws(() => trial(), /già presente/)
  assert.equal(run.manifest.stage, stage)
  assert.equal(run.manifest.suite.id, suiteId)
  assert.equal(run.sample.length, plan.count)
  const file = join(dir, 'manifesto.json'), seal = join(dir, 'manifesto.sha256')
  assert.equal(hash(file), run.digest)
  assert(!readFileSync(file, 'utf8').includes(JSON.stringify(tools).slice(1, -1)))
  writeFileSync(sampleFile, 'dati estranei')
  assert.throws(() => apri(dir, true), /dati cambiati/)
  copyFileSync(resolve(dirname(input), plan.sample), sampleFile)
  writeFileSync(oldExe, 'vecchio sostituito')
  assert.throws(() => apri(dir, true), /Binari cambiati/)
  copyFileSync(oldInput, oldExe)
  writeFileSync(newExe, 'nuovo sostituito')
  assert.throws(() => apri(dir, true), /Binari cambiati/)
  for (const f of [oldExe, newExe, sampleFile, planFile]) unlinkSync(f)
  assert.deepEqual(apri(dir), run)
  writeFileSync(file, readFileSync(file).subarray(0, -1))
  assert.throws(() => apri(dir), /Hash del manifesto/)
  for (const alter of [
    m => { m.calendar.sha256 = 'errato' }, m => { m.suite.reportHash = 'errato' },
    m => { m.sample[0].fen = m.sample[1]?.fen ?? '8/8/8/8/4k3/8/8/K7 w - - 0 1' }, m => { m.plan.timeoutMs++ },
    m => { m.executables.new.sha256 = m.executables.old.sha256 }
  ]) {
    const copy = structuredClone(run.manifest)
    alter(copy)
    writeFileSync(file, JSON.stringify(copy))
    writeFileSync(seal, hash(file) + '  manifesto.json\n')
    assert.throws(() => apri(dir))
  }
  console.log('OK · binari distinti, provenienza, immutabilità, calendario, suite e riapertura senza eseguibili')
} finally {
  assert(dirname(realpathSync(scratch)) === tools && basename(scratch).startsWith('prova manifesto '))
  rmSync(scratch, { recursive: true, maxRetries: 3 })
}
