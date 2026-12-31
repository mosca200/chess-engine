import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { rigioca } from '../pilota/partite.mjs'
import { parse } from '../banco/risposta.mjs'
import { run, out, area, root, python, sha, hash, leggi, dati, conserva, invariato,
  C, batch, modello, rete, p, predittore, gameFromStart, controlloPersonale } from './comune.mjs'

const storico = nome => join(run, nome)
const indice = () => {
  const sums = storico('SHA256SUMS')
  assert.equal(hash(sums), '626185cfa5699e14b9f9bc0d1976c9cbda871a45e0351e99cc595c7d6f9239b1')
  return readFileSync(sums, 'utf8').trim().split('\n').map(l => l.split('  '))
}
function file(nome, righe) {
  const bytes = readFileSync(storico(nome))
  assert.deepEqual(righe.filter(x => x[1] === nome), [[sha(bytes), nome]])
  return bytes
}

// Segno sempre orientato al Bianco per il training. Per il punteggio
// di matto la scala interna PVS del banco porta la probabilità a 0 o 1.
export function storicoS(offline = false) {
  const dest = join(out, 'ordinari.json.gz')
  const sigillo = join(out,'ordinari.sha256')
  if (!offline && existsSync(sigillo)) {
    assert.equal(hash(dest),readFileSync(sigillo,'utf8').trim())
    return dati(dest)
  }
  const sums = indice()
  const calendario = JSON.parse(file('calendario.json', sums)).slice(0, 480)
  const contesto = {
    impronta: hash(storico('piano.json')), pesi: hash(storico('S.pesi')),
    eseguibili: { S: 'b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e' }
  }
  assert.equal(contesto.impronta, 'c02f1ce2b328ae3c92d1b326f25c5029024d05d380bf32d4ffa02dac81d676a7')
  const rows = []
  let id = 0
  for (let first = 1; first <= 441; first += 40) {
    const nome = 'uci/' + String(first).padStart(4, '0') + '.jsonl.gz'
    const games = gunzipSync(file(nome, sums)).toString().trimEnd().split('\n')
    assert.equal(games.length, 40)
    for (const raw of games) {
      const g = JSON.parse(raw)
      assert(g.id === ++id && g.fase === 1 && g.bianco === 'S' && g.nero === 'S')
      rigioca(g, calendario[id-1], contesto, null, null, false)
      const ref = gameFromStart(g.mosse)
      const esito = { '1-0': 1, '1/2-1/2': .5, '0-1': 0 }[g.result]
      for (const q of g.replies) {
        const fen = ref.board.fen(), ply = ref.moves.length + 1
        const { levels } = parse(q, 'PVS')
        assert(levels.length && levels.every(l => l.lower === l.upper))
        const pv = levels.at(-1), stima = pv.lower * (ref.board.turn() === 'w' ? 1 : -1)
        const target = .80 * p(stima) + .20 * esito
        rows.push({ id, ply, fen, C: C(fen), depth: pv.depth, stima, esito, target })
        ref.play(q.move)
      }
    }
    if ((first - 1) % 120 === 0) console.log('Storico S/S', id, rows.length)
  }
  assert(id === 480 && rows.length === 55160)
  if (!offline) assert.deepEqual(batch(modello('C'), rows.map(r => r.fen)), rows.map(r => r.C))
  conserva('ordinari.json.gz', rows, offline)
  invariato(sigillo, hash(dest) + '\n', offline)
  return rows
}

export function addestra(nome, ordinari, figli = [], offline = false) {
  const path = join(out, nome), tmp = join(area, 'export-' + nome)
  const completo = existsSync(join(path, 'parita.json'))
  if (!offline && !completo) {
    controlloPersonale()
    const log = execFileSync(python, ['-I', join(root, 'auto01/rete.py'), nome, area, out],
      { encoding: 'utf8', windowsHide: true })
    console.log('GPU', log.trim())
    for (const f of ['rete.bin', 'training.json'])
      invariato(join(path, f), readFileSync(join(tmp, f)))
  }
  const registro = leggi(join(path, 'training.json'))
  assert.equal(registro.nome, nome)
  assert.deepEqual(registro.ambiente, leggi(join(out, 'gpu.json')).ambiente)
  assert.equal(registro.sha256, hash(rete(nome)))
  assert.equal(registro.ordinari, sha(JSON.stringify(ordinari)))
  assert.equal(registro.aggiornamenti.at(-1).sha, registro.sha256)
  assert(registro.ns > 0 && registro.picco > 0 && registro.partenza !== registro.sha256)
  const primo = nome === 'G1'
  assert.equal(registro.seed, primo ? 11011 : 11012)
  assert.equal(registro.passi, primo ? 2400 : 400)
  assert.equal(registro.aggiornamenti.at(-1).passo, registro.passi)
  assert.equal(registro.nuovi, primo ? null : sha(JSON.stringify(figli)))
  if (!primo) assert.equal(registro.partenza, hash(rete('G1')))
  const all = [...ordinari, ...figli], data = Buffer.alloc(2 * all.length)
  const predici = predittore(readFileSync(rete(nome)))
  const cpp = offline || completo ? null : batch(modello(nome), all.map(r => r.fen))
  let cambi = 0, massimo = 0
  for (const [i, r] of all.entries()) {
    const d = predici(r.fen)
    data.writeInt16LE(d, i*2)
    if (cpp) assert.equal(cpp[i], r.C + d, 'Parità C++ ' + nome + ' ' + i)
    if (d) cambi++
    massimo = Math.max(massimo, Math.abs(d))
  }
  assert(cambi)
  assert.deepEqual(registro.parita, { n: all.length, sha256: sha(data), tolleranzaCp: 0 })
  if (cpp) assert(data.equals(readFileSync(join(tmp, 'correzioni.i16'))))
  conserva(nome + '/parita.json', { ...registro.parita, cambi, massimo, erroreMassimoCp: 0 }, offline)
  return registro
}