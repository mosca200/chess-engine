import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { hrtime } from 'node:process'
import { open } from '../banco/sessione.mjs'
import { salva, recupera } from '../pilota/archivio.mjs'
import { ricostruisci } from '../auto01/scelte.mjs'
import { controlla, cerca, hash, ora, go, permuta } from '../auto01/comune.mjs'
import { id } from '../auto04/diagnosi.mjs'

// Prima di conoscere i discendenti, fissa le stesse storie per tutti.
// I turni che potrebbero aver già toccato il limite di livelli sono esclusi.
export function programma({pool, storie}) {
  const possibili = pool.filter(r => r.preferenze.length < 128)
  const partite = permuta([...Map.groupBy(possibili, r => r.partita).values()], 15071)
  const turni = []
  for (let j=0; turni.length<60; j++) {
    assert(j < 32)
    for (const g of partite) if (g[j] && turni.length < 60) turni.push(g[j])
  }
  assert.equal(new Set(turni.map(id)).size, 60)
  return turni.map(r => {
    const storia = storie.get(id(r))
    assert.equal(storia.length, r.ply - 1)
    return {id:id(r), fen:r.fen, storia}
  })
}

// Tutti i modelli occupano ogni posto e seguono ogni altro modello lo
// stesso numero di volte. Per tre versioni servono anche le sequenze inverse.
export function ordina(calendario, nomi) {
  const n = nomi.length
  assert(n >= 1 && n <= 4 && nomi[0] === 'C' && new Set(nomi).size === n)
  assert.equal(calendario.length, 60)
  const base = n === 4 ? [0,1,3,2] : nomi.map((_, i) => i)
  return calendario.map((r,i) => {
    const ordine = base.map(j => nomi[(i+j)%n])
    if (n === 3 && i%6 >= 3) ordine.reverse()
    return {...r, ordine}
  })
}

function controlli(dati, lista, riscalda, completo) {
  const nomi = riscalda.map(r => r.tipo)
  let n = 0
  const misure = Object.fromEntries(nomi.map(k => [k, {ns:0, nodi:0, turni:0}]))
  for (const s of dati.sessioni) {
    let fine = 0
    for (const [i,t] of s.turni.entries()) {
      const r = i < nomi.length ? riscalda[i] : lista[n++]
      assert.deepEqual([t.id,t.tipo], [r.id,r.tipo])
      assert(t.da >= fine && t.raw.ns > 0 && t.a - t.da >= t.raw.ns)
      fine = t.a
      const ref = ricostruisci(r.storia)
      const x = controlla(t.raw, ref, go)
      if (!r.id) continue
      assert.equal(ref.board.fen(), r.fen)
      assert.equal(x.nodes, go)
      const m = misure[r.tipo]
      m.turni++
      m.nodi += x.nodes
      m.ns += t.raw.ns
      r.traccia = JSON.stringify(x.levels.map(l => [l.move, l.lower, l.nodes]))
    }
  }
  if (completo) {
    assert.equal(n, lista.length)
    const base = new Map(lista.filter(r => r.tipo === 'C').map(r => [r.id, r.traccia]))
    assert.equal(base.size, 60)
    for (const k of nomi) {
      const m = misure[k]
      assert.equal(m.turni, 60)
      m.rapporto = m.ns / misure.C.ns
      m.differenti = lista.filter(r => r.tipo === k && r.traccia !== base.get(r.id)).length
      if (k !== 'C') assert(m.differenti > 0, 'Tracce indistinguibili da C')
    }
  }
  return {n, sessioni:dati.sessioni.length, misure}
}

export async function misura({out, offline, fermo, progresso, impronta}, calendario, modelli, nomi) {
  const path = join(out, 'costo.gz')
  const firme = Object.fromEntries(nomi.map(k => [k, hash(modelli[k].args.at(-1))]))
  assert.equal(new Set(Object.values(firme)).size, nomi.length)
  const lista = ordina(calendario, nomi).flatMap(({ordine, ...r}) => ordine.map(tipo => ({...r, tipo})))
  const riscalda = nomi.map(tipo => ({id:null, tipo, storia:[]}))
  const dati = offline || existsSync(path) ? recupera(path) : {impronta, firme, sessioni:[]}
  assert.deepEqual([dati.impronta, dati.firme], [impronta, firme])
  if (offline) return controlli(dati, lista, riscalda, true)
  const {n} = controlli(dati, lista, riscalda, false)
  if (n === lista.length) return controlli(dati, lista, riscalda, true)
  const uci = {}, sessione = {utc:ora(), turni:[]}
  dati.sessioni.push(sessione)
  try {
    for (const tipo of nomi) {
      const {exe, args} = modelli[tipo]
      uci[tipo] = await open(exe, {args, timeoutMs:120000})
    }
    const base = hrtime.bigint(), t = () => Number(hrtime.bigint() - base)
    let cnt = n
    for (const {id, tipo, storia} of [...riscalda, ...lista.slice(n)]) {
      if (fermo()) return
      const da = t(), raw = await cerca(uci[tipo], storia, go)
      sessione.turni.push({id, tipo, raw, da, a:t()})
      salva(path, dati)
      if (id && ++cnt%10 === 0) progresso({fase:'costo', concluse:cnt, totali:lista.length})
    }
    return controlli(recupera(path), lista, riscalda, true)
  } finally { await Promise.all(Object.values(uci).map(x => x.close())) }
}
