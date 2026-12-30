import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { channel } from 'node:diagnostics_channel'
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { hrtime } from 'node:process'
import { gunzipSync, gzipSync } from 'node:zlib'
import { open } from '../banco/sessione.mjs'
import { referee } from '../banco/partite.mjs'
import { controllo, rigioca } from '../pilota/partite.mjs'
import { hash, invariato, json, leggi, ora, recupera, salva, sha } from '../pilota/archivio.mjs'
import { eseguibili, pesi } from '../sel/processi.mjs'
import { digest, distribuisci, faseDi, limiti, ripercorri, simultaneita, versioni } from './coda.mjs'

export { limiti }
const go = 'go nodes 262144'
const saluto = '4950583870197ebd0adf7abde4cbd8525904a7db05e05e5cfeefc81e00366e00'
const nome = fase => fase === 1 ? 'sviluppo' : 'finale'
const idFile = id => String(id).padStart(4, '0')
const partita = (dir, id) => join(dir, 'id', idFile(id) + '.json.gz')
const stato = dir => join(dir, 'stato.json.gz')
const diagnosi = dir => join(dir, 'diagnosi.gz')
const archivio = (dir, id) => join(dir, 'uci', idFile(id) + '.jsonl.gz')
const jsonl = arr => gzipSync(arr.map(r => JSON.stringify(r) + '\n').join(''))
const righe = path => gunzipSync(readFileSync(path)).toString().trimEnd().split('\n').map(s => JSON.parse(s))
const piano = r => ({ round: r.id, white: r.bianco, black: r.nero, opening: r.mosse,
  options: limiti.options, timeoutMs: limiti.timeoutMs, go })

function convalida(contesto, calendario, impronta) {
  const nomi = versioni(faseDi(calendario))
  assert.match(impronta, /^[a-f0-9]{64}$/)
  assert.equal(contesto.impronta, impronta)
  assert.equal(contesto.calendario, digest(calendario))
  assert.equal(contesto.saluto, saluto)
  assert.deepEqual(contesto.limiti, limiti)
  for (const map of [contesto.eseguibili, contesto.pesi]) {
    assert.deepEqual(Object.keys(map).sort(), nomi)
    for (const v of nomi) assert.match(map[v], /^[a-f0-9]{64}$/)
  }
  assert.equal(contesto.eseguibili.C, eseguibili.C)
  assert.equal(contesto.pesi.C, pesi)
  for (const v of nomi.slice(1)) assert.equal(contesto.eseguibili[v], contesto.eseguibili.G1)
}

function firma(calendario, impronta, modelli) {
  const info = { impronta, calendario: digest(calendario), eseguibili: {}, pesi: {}, limiti, saluto }
  for (const v of versioni(calendario[0].fase)) {
    const { exe, args } = modelli[v]
    assert(isAbsolute(exe) && isAbsolute(args[1]))
    assert.equal(args.length, v === 'C' ? 2 : 4)
    assert.equal(args[0], '--weights')
    assert.equal(hash(args[1]), pesi)
    if (v !== 'C') assert(args[2] === '--net' && isAbsolute(args[3]))
    info.eseguibili[v] = hash(exe)
    info.pesi[v] = hash(args.at(-1))
  }
  convalida(info, calendario, impronta)
  return info
}

// Lo stesso canale nativo di P03-01-SEL lega il PID all'esatto comando UCI.
// La verifica dei percorsi di tutti i figli viene fatta in blocco prima del via.
export async function apri({ exe, args }, timer) {
  const figli = [], sent = [], dc = channel('child_process')
  const osserva = e => figli.push(e.process)
  let attesa, invio
  dc.subscribe(osserva)
  try {
    attesa = open(exe, { args, timeoutMs: limiti.timeoutMs, onSend: s => {
      sent.push(s)
      if (s === go) invio = timer()
    } })
  } finally { dc.unsubscribe(osserva) }
  const uci = await attesa
  try {
    assert.equal(figli.length, 1)
    const child = figli[0]
    assert.equal(child.spawnfile, exe)
    assert.deepEqual(child.spawnargs, [exe, ...args])
    assert(Number.isSafeInteger(child.pid) && child.pid > 0)
    assert.deepEqual(sent.splice(0), ['uci', 'ucinewgame\nisready'])
    assert.equal(sha(uci.greeting.join('\n')), saluto)
    return { ...uci, sent, invio: () => invio, child }
  } catch (e) {
    await uci.close().catch(() => {})
    throw e
  }
}

export function identita(flussi) {
  const pid = flussi.flatMap(f => Object.values(f).map(m => m.child.pid))
  assert.equal(new Set(pid).size, pid.length)
  const comando = '$ErrorActionPreference="Stop";[Console]::OutputEncoding=[Text.Encoding]::UTF8;' +
    'Get-Process -Id ' + pid.join(',') +
    ' | ForEach-Object { [pscustomobject]@{pid=$_.Id;file=$_.Path;avvioUTC=$_.StartTime.ToUniversalTime().ToString("o")} }' +
    ' | ConvertTo-Json -Compress'
  const elenco = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', comando],
    { windowsHide: true, encoding: 'utf8', timeout: 30000 }))
  assert.equal(elenco.length, pid.length)
  return flussi.map(f => Object.fromEntries(Object.entries(f).map(([v, { child }]) => {
    const visto = elenco.find(x => x.pid === child.pid)
    assert(visto && child.exitCode === null)
    assert.equal(realpathSync.native(visto.file), realpathSync.native(child.spawnfile))
    return [v, { pid: visto.pid, avvioUTC: visto.avvioUTC }]
  })))
}

// Un salvataggio per ID contiene tutte le risposte UCI confermate, senza
// ricostruire decisioni richiamando i motori. Un go apre sempre una TT nuova.
export function ricostruisci(g, r, contesto) {
  for (const [k, v] of Object.entries(r)) assert.deepEqual(g[k], v)
  for (const k of ['impronta', 'eseguibili', 'pesi']) assert.deepEqual(g[k], contesto[k])
  assert.equal(g.go, go)
  assert.deepEqual(g.options, limiti.options)
  assert.equal(g.tempi.length, g.replies.length)
  const ref = referee(piano(r), limiti)
  assert.equal(ref.board.fen(), r.fen)
  for (const reply of g.replies) {
    const { lines, ns, move, ...request } = reply
    assert(!ref.end())
    assert.deepEqual(request, ref.request())
    controllo(reply)
    assert.equal(ref.apply({ lines, ns }), move)
  }
  assert(!ref.end(), 'Salvataggio terminale senza esito')
  return ref
}

export async function esegui(g, ref, motori, sessione, timer, persisti, fermo) {
  let richiesta
  try {
    await Promise.all([g.bianco, g.nero].map(async v => {
      const m = motori[v]
      await m.ready(limiti.options)
      assert.deepEqual(m.sent.splice(0), [[...limiti.options, 'isready'].join('\n')])
    }))
    g.inizio ??= ora()
    while (!fermo()) {
      const q = ref.request(), m = motori[q.engine]
      richiesta = q
      const raw = await m.search(q)
      const fine = timer()
      richiesta = { ...q, ...raw }
      assert.deepEqual(m.sent.splice(0), [q.position + '\nisready', go, 'isready'])
      const reply = richiesta
      controllo(reply)
      reply.move = ref.apply(raw)
      g.replies.push(reply)
      g.tempi.push([sessione, m.invio(), fine])
      const end = ref.end()
      if (end) {
        assert(end.result !== '*')
        Object.assign(g, end, { fine: ora(), final: ref.board.fen() })
      }
      persisti(g)
      if (end) return g
    }
    return null
  } catch (e) {
    e.partita = g
    e.richiesta = richiesta ?? ref.request()
    throw e
  }
}

export function recupero(dir, calendario, contesto) {
  const partite = new Map(), riprese = new Map()
  const file = stato(dir)
  const salvato = existsSync(file) ? recupera(file) : { contesto, eventi: [] }
  assert.deepEqual(salvato.contesto, contesto, 'Motori, pesi, piano o calendario diversi alla ripresa')
  for (const r of calendario) {
    const path = partita(dir, r.id)
    if (!existsSync(path)) continue
    const g = recupera(path)
    if (!g.result) riprese.set(g.id, ricostruisci(g, r, contesto))
    else rigioca(g, r, contesto, null, null, false)
    partite.set(r.id, g)
  }
  const x = ripercorri(calendario, salvato.eventi, partite)
  // Se il rename dell'ID terminale ha preceduto l'interruzione, manca solo
  // la transizione di coda. Non ripetere la partita o l'ultima mossa.
  for (const g of partite.values()) {
    if (g.result && !x.complete.has(g.id)) x.registra(g, true, true)
  }
  return { x, partite, riprese }
}

async function campagna({ dir, calendario, modelli, contesto, fermo, mostra }, { x, partite, riprese }) {
  const fase = calendario[0].fase, nomi = versioni(fase)
  const base = hrtime.bigint()
  const timer = () => Number(hrtime.bigint() - base)
  const salvaStato = () => {
    salva(stato(dir), { contesto, eventi: x.eventi })
    mostra({ fase: nome(fase), concluse: x.concluse(), totali: calendario.length, attive: x.attive.size })
  }
  const richieste = Array.from({ length: limiti.flussi }, () => nomi.map(v => apri(modelli[v], timer))).flat()
  const risultati = await Promise.allSettled(richieste)
  const aperti = risultati.filter(x => x.status === 'fulfilled').map(x => x.value)
  let errore
  try {
    for (const r of risultati) if (r.status === 'rejected') throw r.reason
    const flussi = Array.from({ length: limiti.flussi }, (_, i) =>
      Object.fromEntries(nomi.map((v, j) => [v, aperti[i * nomi.length + j]])))
    x.avvia(identita(flussi))
    salvaStato()
    await distribuisci(x, (i, id, stop) => {
      const r = calendario[id - calendario[0].id]
      const g = partite.get(id) ?? { ...r, flusso: i, impronta: contesto.impronta,
        eseguibili: contesto.eseguibili, pesi: contesto.pesi, go, options: limiti.options, replies: [], tempi: [] }
      assert.equal(g.flusso, i)
      assert(!g.result)
      const ref = riprese.get(id) ?? ricostruisci(g, r, contesto)
      return esegui(g, ref, flussi[i - 1], x.sessione(), timer, aggiornato => {
        salva(partita(dir, id), aggiornato)
        partite.set(id, aggiornato)
      }, stop)
    }, salvaStato, fermo)
  } catch (e) { errore = e } finally {
    const uscite = await Promise.allSettled(aperti.map(m => m.close()))
    for (const r of uscite) if (r.status === 'rejected') errore ??= r.reason
  }
  if (errore) throw errore
  assert.deepEqual(firma(calendario, contesto.impronta, modelli), contesto)
  if (x.concluse() < calendario.length) {
    x.pausa()
    salvaStato()
  }
}

export function verifica(dir, calendario, contesto, eventi, partite, offline) {
  const pg = [], dati = calendario.map(r => partite.get(r.id))
  const riepilogo = simultaneita(calendario, eventi, partite, contesto)
  // L'ordine dell'archivio è sempre quello del calendario. La cronologia
  // effettiva di consegna è nel registro separato, legato ai digest degli ID.
  for (let i = 0; i < calendario.length; i += 32) {
    const lotto = dati.slice(i, i + 32)
    invariato(archivio(dir, lotto[0].id), jsonl(lotto), offline)
    for (const [j, g] of lotto.entries())
      pg.push(rigioca(g, calendario[i + j], contesto, null, null))
  }
  assert.deepEqual(readdirSync(join(dir, 'uci')).filter(n => !n.endsWith('.tmp')).sort(),
    calendario.filter((_, i) => !(i % 32)).map(r => idFile(r.id) + '.jsonl.gz'))
  invariato(join(dir, 'eventi.jsonl.gz'), jsonl(eventi), offline)
  invariato(join(dir, 'partite.pgn.gz'), gzipSync(pg.join('\n\n') + '\n'), offline)
  invariato(join(dir, 'simultaneita.json'), json(riepilogo), offline)
  return dati
}

export function rileggi({ calendario, out, impronta }) {
  const dir = join(out, nome(faseDi(calendario)))
  const { contesto } = leggi(join(dir, 'simultaneita.json'))
  convalida(contesto, calendario, impronta)
  const eventi = righe(join(dir, 'eventi.jsonl.gz')), partite = new Map()
  for (let i = 0; i < calendario.length; i += 32) {
    const lotto = righe(archivio(dir, calendario[i].id))
    assert.equal(lotto.length, 32)
    for (const [j, g] of lotto.entries()) {
      assert.equal(g.id, calendario[i + j].id)
      partite.set(g.id, g)
    }
  }
  return verifica(dir, calendario, contesto, eventi, partite, true)
}

export async function gioca({ calendario, modelli, area, out, impronta, fermo = () => false, mostra = () => {} }) {
  const fase = nome(faseDi(calendario))
  const dir = join(area, fase), uscita = join(out, fase)
  const contesto = firma(calendario, impronta, modelli)
  mkdirSync(dir, { recursive: true })
  assert(!existsSync(diagnosi(dir)), 'Incidente tecnico da esaminare in ' + fase)
  if (existsSync(join(uscita, 'simultaneita.json'))) {
    assert.deepEqual(leggi(join(uscita, 'simultaneita.json')).contesto, contesto)
    return rileggi({ calendario, out, impronta })
  }
  try {
    assert(!existsSync(join(uscita, 'uci')) || existsSync(stato(dir)),
      'Archivio di fase parziale senza stato associato')
    const dati = recupero(dir, calendario, contesto)
    if (dati.x.concluse() !== calendario.length) {
      if (fermo()) return null
      await campagna({ dir, calendario, modelli, contesto, fermo, mostra }, dati)
      if (dati.x.concluse() < calendario.length) return null
    } else salva(stato(dir), { contesto, eventi: dati.x.eventi })
    return verifica(uscita, calendario, contesto, dati.x.eventi, dati.partite, false)
  } catch (e) {
    salva(diagnosi(dir), { utc: ora(), fase, stack: e.stack, partita: e.partita,
      richiesta: e.richiesta, scambio: e.exchange })
    throw e
  }
}
