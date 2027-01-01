import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { channel } from 'node:diagnostics_channel'
import { readFileSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { open } from '../banco/sessione.mjs'
import { hash, root, run as pilota, sha } from '../pilota/archivio.mjs'
import { limiti } from '../pilota/partite.mjs'

export const run = join(root, 'runs/P03-01-SEL')
export const area = join(tmpdir(), 'Andrea-P03-01-SEL-v1')
export const eseguibili = Object.freeze({
  S: 'b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e',
  C: 'd5d4ed8a905aa7880971511073658fb32201de6c7ddd5c0abc24a4b6c861231e'
})
export const pesi = '7d588cea368c925e809f662477608fb7e14b47f6b29cb202f02c06f2e6959a3e'
const filePesi = join(pilota, 'C.pesi')
const binario = v => join(root, 'build', v + '.exe')
const attesi = v => v === 'S' ? [] : ['--weights', filePesi]

export function verificaFile(offline = false) {
  assert.equal(hash(filePesi), pesi)
  assert.equal(readFileSync(filePesi, 'utf8'), 'Andrea-P03-01-v1\n5 3 3 17 -2 4 200\n')
  if (!offline) for (const v of ['S', 'C']) assert.equal(hash(binario(v)), eseguibili[v])
}

export function validaIdentita(x, versione) {
  assert(['S', 'C'].includes(versione))
  assert.equal(x.versione, versione)
  assert(Number.isSafeInteger(x.pid) && x.pid > 0)
  assert(Number.isFinite(Date.parse(x.avvioUTC)))
  assert.equal(x.file, versione + '.exe')
  assert.equal(x.sha256, eseguibili[versione])
  assert.deepEqual(x.argomenti, versione === 'S' ? [] : ['--weights', 'ricerca/runs/P03-01/C.pesi'])
  assert.equal(x.pesi, versione === 'S' ? null : pesi)
  assert.equal(x.uci, 'Ricerca 0.1')
  assert.equal(x.saluto, '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00')
  assert.equal(x.percorsoVerificato, true)
}

// Il canale nativo espone lo stesso ChildProcess aperto da banco/sessione.
// La sottoscrizione dura solo fino allo spawn sincrono, anche aprendo più
// sessioni in parallelo. Il controllo Windows riguarda solo quel PID vivo.
export async function apri(versione) {
  assert(['S', 'C'].includes(versione))
  verificaFile()
  const exe = binario(versione), args = attesi(versione), sent = []
  const dc = channel('child_process'), figli = []
  const osserva = evento => figli.push(evento.process)
  let attesa
  dc.subscribe(osserva)
  try {
    attesa = open(exe, { args, timeoutMs: limiti.timeoutMs, onSend: s => sent.push(s) })
  } finally { dc.unsubscribe(osserva) }
  const uci = await attesa
  try {
    assert.equal(figli.length, 1)
    const child = figli[0]
    assert.equal(child.spawnfile, exe)
    assert.deepEqual(child.spawnargs, [exe, ...attesi(versione)])
    assert(Number.isSafeInteger(child.pid) && child.pid > 0)
    const comando = '$ErrorActionPreference="Stop";[Console]::OutputEncoding=[Text.Encoding]::UTF8;' +
      '$p=Get-Process -Id ' + child.pid +
      ';[pscustomobject]@{pid=$p.Id;file=$p.Path;utc=$p.StartTime.ToUniversalTime().ToString("o")} | ConvertTo-Json -Compress'
    const vivo = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', comando],
      { windowsHide: true, encoding: 'utf8', timeout: 15000 }))
    assert.equal(vivo.pid, child.pid)
    assert.equal(realpathSync.native(vivo.file), realpathSync.native(exe))
    assert.equal(child.exitCode, null)
    assert.deepEqual(sent.splice(0), ['uci', 'ucinewgame\nisready'])
    assert.equal(uci.greeting[0], 'id name Ricerca 0.1')
    assert.equal(uci.greeting.at(-1), 'uciok')
    verificaFile()
    const identita = { versione, pid: child.pid, avvioUTC: vivo.utc, file: versione + '.exe',
      sha256: hash(vivo.file), argomenti: args.length ? [args[0], 'ricerca/runs/P03-01/C.pesi'] : [],
      pesi: args.length ? hash(args[1]) : null, uci: uci.greeting[0].slice(8),
      saluto: sha(uci.greeting.join('\n')), percorsoVerificato: true }
    validaIdentita(identita, versione)
    return { ...uci, sent, identita }
  } catch (e) {
    await uci.close().catch(() => {})
    throw e
  }
}
