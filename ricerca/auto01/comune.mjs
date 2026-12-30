import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { open } from '../banco/sessione.mjs'
import { gameFromStart, settings, legalAnswer, position } from '../banco/partite.mjs'
import { root, run, sha, hash, json, leggi, invariato, atomico, ora } from '../pilota/archivio.mjs'
import { features, score } from '../pilota/training.mjs'

export { root, run, sha, hash, json, leggi, invariato, atomico, ora, gameFromStart }
export const out = join(root, 'runs/AUTO-01')
export const area = resolve(process.env.ANDREA_AUTO_HOME ?? join(tmpdir(), 'Andrea-AUTO-01-v1'), 'sessione')
export const python = resolve(area, '../cuda/Scripts/python.exe')
export const peso = join(run, 'C.pesi')
export const campione = join(root, 'runs/P03-01-SEL/campione.json')
export const opzioni = [...settings('PVS'), 'setoption name ProfileSearch value Off']
export const go = 262144
export const pesiC = [5, 3, 3, 17, -2, 4, 200]
export const C = fen => score(features(fen), pesiC)
export const p = cp => 1 / (1 + Math.exp(-cp / 180))
export const bytes = x => gzipSync(JSON.stringify(x))
export const dati = f => JSON.parse(gunzipSync(readFileSync(f)))
export const rete = name => join(out, name, 'rete.bin')
export function modello(name) {
  const exe = join(root, name === 'C' ? 'build/C.exe' : 'build/motore.exe')
  const args = ['--weights', peso]
  if (!['C', 'spento'].includes(name)) args.push('--net', rete(name))
  return { exe, args }
}
export function batch(m, fens) {
  const results = execFileSync(m.exe, [...m.args, '--features'], {
    input: fens.join('\n') + '\n', encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 ** 2
  }).trim().split(/\r?\n/).map(x => Number(x.split(' ')[0]))
  assert.equal(results.length, fens.length)
  return results
}
export function rng(seed) {
  let x = seed >>> 0
  return n => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return Math.floor((x >>> 0) * n / 4294967296)
  }
}
export function permuta(lista, seed) {
  const a = [...lista], next = rng(seed)
  for (let i = a.length - 1; i > 0; i--) {
    const j = next(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function apri(nome) {
  const m = modello(nome)
  return open(m.exe, { args: m.args, timeoutMs: 120000 })
}
export async function cerca(sessione, storia, nodes) {
  await sessione.ready(opzioni)
  const q = { position: position(storia), go: 'go nodes ' + nodes, timeoutMs: 120000 }
  return { ...q, ...await sessione.search(q) }
}
export function controlla(r, game, nodes) {
  assert.equal(r.go, 'go nodes ' + nodes)
  assert.equal(r.position, position(game.moves))
  assert.equal(r.timeoutMs, 120000)
  assert(!game.end())
  const c = legalAnswer(game.board, r, 'PVS', game.history)
  assert(c.nodes === nodes || (c.nodes > 0 && c.nodes < nodes && c.decisions === 128))
  assert(c.levels.length > 0 && c.levels.every(l => l.lower === l.upper))
  return c
}

// Lettura intera dal file esportato, indipendente dalla rete CUDA e da quella C++.
export function predittore(buffer) {
  assert.equal(buffer.subarray(0, 8).toString(), 'ANDNET01')
  assert.equal(buffer.length, 8 + 2 * (783 * 8 + 9))
  const w = i => buffer.readInt16LE(8 + 2 * i)
  const k = 783 * 8
  return fen => {
    const [board, turno, diritti, ep] = fen.split(' ')
    const indici = [782, turno === 'w' ? 768 : 769]
    for (const [r, linea] of board.split('/').entries()) {
      let x = 0
      for (const a of linea) {
        if (/\d/.test(a)) x += Number(a)
        else indici.push(64 * 'PNBRQKpnbrqk'.indexOf(a) + 8 * (7 - r) + x++)
      }
      assert.equal(x, 8)
    }
    if (diritti !== '-') for (const a of diritti) indici.push(770 + 'KQkq'.indexOf(a))
    if (ep !== '-') indici.push(774 + 'abcdefgh'.indexOf(ep[0]))
    let somma = w(k + 8) * 1024
    for (let j = 0; j < 8; j++) {
      let u = 0
      for (const i of indici) u += w(i * 8 + j)
      somma += w(k + j) * Math.max(0, Math.min(1024, u))
    }
    return Math.sign(somma) * Math.min(96, Math.floor((Math.abs(somma) + 512) / 1024))
  }
}

export function controlloPersonale() {
  const cmd = "Get-Process -Name 'cutechess*','andrea*','motore','fastchess*','stockfish*' " +
    "-ErrorAction SilentlyContinue | Select-Object -ExpandProperty ProcessName; exit 0"
  const nomi = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd],
    { windowsHide: true, encoding: 'utf8' }).trim()
  if (nomi) throw Error('Processo di gioco presente. Sessione preservata in attesa di ripresa.')
}

export function conserva(nome, x, offline = false) {
  const path = join(out, nome)
  invariato(path, nome.endsWith('.gz') ? bytes(x) : json(x), offline)
}
export function aggiorna(nome, x) {
  atomico(join(area, nome), json({ utc: ora(), ...x }))
}
export const stop = () => existsSync(join(area, 'ARRESTA'))