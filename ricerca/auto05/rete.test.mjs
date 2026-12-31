import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { gameFromStart, hash } from '../auto01/comune.mjs'
import { addestra } from './rete.mjs'

const python = process.env.ANDREA_AUTO05_PROVA_CUDA
const esempi = [
  [], ['e2e4'], ['e2e4','a7a5','e4e5','d7d5'], ['d2d4','d7d5'],
  ['g1f3','g8f6','f3g1','f6g8'], ['c2c4','e7e5'], ['b2b3','d7d5','c1b2']
].map((storia, i) => ({ fen: gameFromStart(storia).board.fen(),
  obiettivo: .35 + i/18, peso: [1, .2, .5, 0, .8, 1, .4][i] }))

test('Rifiuta input fuori dominio prima della misura', async () => {
  const cfg = { seme: 14001, genitore: null, fermo: () => true, out: '' }
  for (const x of [{ peso: -1 }, { peso: NaN }, { obiettivo: Infinity },
    { obiettivo: 1.01 }, { obiettivo: -.02 }]) {
    const righe = [esempi[0], { ...esempi[1], ...x }]
    await assert.rejects(addestra({ ...cfg, esempi: righe }), assert.AssertionError)
  }
  await assert.rejects(addestra({ ...cfg, esempi: [] }), assert.AssertionError)
  await assert.rejects(addestra({ ...cfg, esempi: [esempi[3]] }), assert.AssertionError)
  assert.equal(await addestra({ ...cfg, esempi }), null)
})

test('CUDA, sospensione, ripresa esatta, genitore quantizzato e parità C++',
  { skip: !python }, async () => {
    const dir = mkdtempSync(join(tmpdir(), 'auto05-rete-'))
    const opzioni = nome => ({ out: join(dir, nome, 'out'), area: join(dir, nome, 'area'),
      genitore: null, seme: 14001, esempi, python, fermo: () => false })
    try {
      const cfg = opzioni('pausa')
      let n = 0
      assert.equal(await addestra({ ...cfg, fermo: () => ++n > 1 }), null)
      assert(existsSync(join(cfg.area, 'passo.pt')))
      assert(!existsSync(join(cfg.out, 'training.json')))
      await assert.rejects(addestra({ ...cfg, seme: 14002 }), assert.AssertionError)
      const g = await addestra(cfg)
      const continuo = await addestra(opzioni('continuo'))
      assert.deepEqual(g.aggiornamenti, continuo.aggiornamenti)
      assert.equal(g.sha256, continuo.sha256)
      assert.equal(g.parita.n, esempi.length)
      assert(g.parita.cambi > 0)
      const genitore = join(cfg.out, 'rete.bin')
      const cfg2 = { ...opzioni('seconda'), genitore, seme: 14002,
        esempi: esempi.map(r => ({ ...r, obiettivo: 1-r.obiettivo })) }
      const g2 = await addestra(cfg2)
      assert.equal(hash(genitore), g.sha256)
      assert.equal(g2.partenza, g.sha256)
      assert(g2.parita.rispettoGenitore > 0)
      const offline = { ...cfg2, area: undefined, python: undefined, offline: true }
      assert.deepEqual(await addestra(offline), g2)
      await assert.rejects(addestra({ ...offline, esempi }), assert.AssertionError)
    } finally {
      assert.equal(dirname(resolve(dir)), resolve(tmpdir()))
      assert.match(basename(dir), /^auto05-rete-[A-Za-z0-9]{6}$/)
      rmSync(dir, { recursive: true, force: true })
    }
  })
