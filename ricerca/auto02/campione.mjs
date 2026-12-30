import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Chess } from '../qualita/base.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { permuta, sha, run } from '../auto01/comune.mjs'

// Il calendario e i dodici lotti 1..480 sono gli unici input S/S.
export function sviluppo(fermo) {
  const sums = readFileSync(join(run, 'SHA256SUMS'))
  assert.equal(sha(sums),'626185cfa5699e14b9f9bc0d1976c9cbda871a45e0351e99cc595c7d6f9239b1')
  const firme = new Map(sums.toString().trimEnd().split('\n').map(l=>l.split('  ').reverse()))
  function file(name) {
    const b = readFileSync(join(run,name))
    assert.equal(sha(b),firme.get(name))
    return b
  }
  const calendario = JSON.parse(file('calendario.json')).slice(0,480), games = []
  let turni = 0
  for (let i=1;i<=480;i+=40) {
    if (fermo()) return null
    const raw = gunzipSync(file('uci/'+String(i).padStart(4,'0')+'.jsonl.gz')).toString()
    for (const line of raw.trimEnd().split('\n')) {
      const g = JSON.parse(line), c = calendario[games.length]
      assert.deepEqual([g.id,g.fase,g.bianco,g.nero,g.mosse,g.fen],[games.length+1,1,'S','S',c.mosse,c.fen])
      const mosse = [...g.mosse]
      for (const q of g.replies) {
        assert.equal(q.ply,mosse.length+1)
        mosse.push(q.move)
        turni++
      }
      games.push({id:g.id,famiglia:c.famiglia,libro:g.mosse.length,mosse,final:g.final})
    }
  }
  assert.equal(turni,55160)
  assert.equal(games.length,480)
  return games
}

export function campiona(games, finale, escluse, fermo) {
  const famiglie = [...new Set(games.map(g=>g.famiglia))].sort()
  if (!finale) assert.equal(famiglie.length,10)
  const validazione = finale ? [] : permuta(famiglie,12000).slice(0,2)
  const max = finale ? 10 : 8, viste = new Set(escluse), storiche = new Set()
  const righe = []
  for (const [i,g] of games.entries()) {
    if (fermo()) return null
    assert.equal(g.id,i+1)
    const b = new Chess(), scelte = []
    for (const [j,m] of g.mosse.entries()) {
      if (j >= g.libro) {
        const fen = b.fen(), orbita = keys(fen).orbit
        scelte.push({j,fen,orbita})
        storiche.add(orbita)
      }
      assert.equal(b.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]}).lan,m)
    }
    if (g.final) assert.equal(b.fen(),g.final)
    let n=0
    for (const {j,fen,orbita} of permuta(scelte,(finale ? 22000 : 12001)+g.id)) {
      if (viste.has(orbita)) continue
      viste.add(orbita)
      righe.push({id:righe.length+1, partita:g.id, ply:j+1, famiglia:g.famiglia,
        validazione:validazione.includes(g.famiglia), fen, orbita, storia:g.mosse.slice(0,j)})
      if (++n===max) break
    }
  }
  return {famiglie,validazione,righe,storiche}
}
