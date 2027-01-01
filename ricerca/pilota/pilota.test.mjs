import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gameFromStart, position } from '../banco/partite.mjs'
import { blocca, fileID, indice, leggiID, mancanti, recupera, salva } from './archivio.mjs'
import { ripristina } from './avvia.mjs'
import { controllo, distribuisci, limiti, rigioca } from './partite.mjs'
import { concorrenza, creaMisure } from './misure.mjs'

const impronta = 'prova'
const dir = () => mkdtempSync(join(tmpdir(), 'prova-andrea-'))
test('esclusione del doppio avvio e rilascio del blocco', async () => {
  const d = dir(), release = await blocca(d)
  try { await assert.rejects(blocca(d), /occupata/) } finally { await release() }
  await (await blocca(d))()
  rmdirSync(d)
})

test('interruzione dopo il rename, coda incompleta, integrità e limite vincolante', () => {
  const d = dir(), stato = join(d, 'stato.gz')
  const s = ripristina(null, impronta, new Map(), 'git')
  s.attivi = { 1: 1, 2: 2 }
  s.segmenti.push({ inizio: { totale: 18 }, ultimo: { totale: 25 } })
  salva(stato, s)
  const p = fileID(d, 1, 1)
  const g = { id: 1, flusso: 1, impronta, go: 'go nodes 262144' }
  salva(p, g)
  writeFileSync(p + '.tmp', 'interrotto')
  const idx = indice(d, impronta)
  assert.deepEqual(leggiID(idx.get(1)), g)
  const r = ripristina(recupera(stato), impronta, idx, 'git')
  assert.equal(r.interruzioni.length, 1)
  assert.deepEqual(r.attivi, {})
  assert.equal(r.segmenti[0].fine.totale, 25)
  assert.deepEqual(mancanti([{ id: 1 }, { id: 2 }, { id: 3 }], idx), [{ id: 2 }, { id: 3 }])
  assert.throws(() => ripristina(recupera(stato), impronta, idx, 'altro'))
  assert.throws(() => indice(d, 'altra'))
  salva(p, { ...g, go: 'go nodes 65536' })
  assert.throws(() => indice(d, impronta))
  assert.throws(() => leggiID(idx.get(1)))
  writeFileSync(p, 'dati parziali')
  assert.throws(() => indice(d, impronta))
  for (const f of [p, stato]) unlinkSync(f)
  rmdirSync(join(d, 'flusso-1'))
  rmdirSync(d)
})

test('coda dinamica, fase drenata, nessuna barriera di gruppo', async () => {
  const prenotati = [], liberi = []
  const attesa = distribuisci(Array.from({ length: 10 }, (_, i) => i + 1), Array(8).fill(null), (id, i) => {
    prenotati.push([id, i])
    return new Promise(ok => liberi.push(ok))
  }, () => false)
  assert.equal(prenotati.length, 8)
  liberi[6]()
  await Promise.resolve()
  liberi[8]()
  await Promise.resolve()
  assert.deepEqual(prenotati.slice(8), [[9, 7], [10, 7]])
  for (const ok of liberi) ok()
  await attesa
  const fake = Array.from({ length: 8 }, (_, j) => ({ flusso: j + 1, id: j + 1,
    inizio: new Date(j).toISOString(), fine: new Date(20 + j).toISOString() }))
  assert.equal(concorrenza(fake).durataMs[8], 13)
  assert.throws(() => concorrenza(fake.slice(1)))
})

test('traccia sintetica, profondità zero, matto, storia e PGN', () => {
  const mosse = ['f2f3', 'e7e5', 'g2g4']
  const r = { id: 1, fase: 1, mosse, bianco: 'S', nero: 'S', fen: gameFromStart(mosse).board.fen() }
  const go = 'go nodes 262144'
  const q = { engine: 'S', ply: 4, go, position: position(mosse), timeoutMs: limiti.timeoutMs, ns: 10, move: 'd8h4',
    lines: ['info string total nodes 262144 qnodes 0 time 1 tthits 0 ttbytes 125829120 peakbytes 1 mode PVS probes 0 researches 0 evaluations 1 decisions 0 open 0 questions 0 interrupted 0', 'bestmove d8h4'] }
  const ctx = { impronta, eseguibili: { S: 'prova' }, pesi: 'pesi' }
  const g = { ...r, ...ctx, inizio: '1', fine: '2', options: limiti.options, go, replies: [q],
    result: '0-1', reason: 'matto', final: gameFromStart([...mosse, q.move]).board.fen() }
  const m = creaMisure()
  assert.match(rigioca(g, r, ctx, new Set(), m.aggiungi), /Qh4# 0-1/)
  assert.equal(m.riepilogo().versioni['1-S'].senzaLivello, 1)
  for (const go of ['go depth 8', 'go nodes 262144 depth 8', 'go movetime 100']) assert.throws(() => controllo({ ...q, go }))
  assert.throws(() => rigioca({ ...g, replies: [{ ...q, position: 'position startpos' }] }, r, ctx))
  assert.throws(() => rigioca({ ...g, result: '1-0' }, r, ctx))
  assert.throws(() => rigioca({ ...g, replies: [{ ...q, lines: ['info string limite di sicurezza raggiunto', ...q.lines] }] }, r, ctx))
})
