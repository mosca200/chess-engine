import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempDisposableSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { seleziona, decidi, confronti, riepilogo } from './esito.mjs'
import { programma, ordina } from './costo.mjs'

// Reti di prova con la sola intercetta. Due hanno la stessa funzione, ma
// pesi diversi, e una terza coincide anche nei byte con la prima.
function sintetiche(t) {
  const d = mkdtempDisposableSync(join(tmpdir(), 'auto05-esito-'))
  t.after(() => d.remove())
  const reti = {C:null}
  const dati = {D11:60, D12:60, D13:-10, D14:-65, D21:10, R11:40, R12:60}
  for (const [k,v] of Object.entries(dati)) {
    const b = Buffer.alloc(8 + 2 * (783*8 + 9))
    b.write('ANDNET01')
    b.writeInt16LE(v, b.length-2)
    if (k === 'D12') b.writeInt16LE(1,8)
    reti[k] = join(d.path, k+'.bin')
    writeFileSync(reti[k], b)
  }
  return reti
}

function campione(n, perFamiglia) {
  const partite = [], pool = []
  for (let id=1; id<=n; id++) {
    partite.push({id, famiglia:'f'+Math.floor((id-1)/perFamiglia), bianco:'C', nero:'C'})
    // La prima partita pesa come le altre anche con molti più turni.
    for (let i=0; i<(id === 1 ? 30 : 1); i++)
      pool.push({partita:id, fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        previsione:.5, seguito:id === 1 ? .5 : 1, esito:1})
  }
  return {partite, pool}
}

function sfide(coppie, n=10, radici=5) {
  const partite = []
  for (let i=0; i<n*radici; i++) for (const [a,b] of coppie) {
    for (const [bianco,nero] of [[a,b],[b,a]]) partite.push({
      bianco, nero, famiglia:'f'+i%n, apertura:i, fen:'fen'+i, mosse:[i], result:bianco === a ? '1-0' : '0-1'
    })
  }
  return partite
}

const proposte = ['D12','D14','D11','D13'].map(nome => ({nome}))
test('errori bilanciati per partita e famiglia, minimo del controllo e spareggio per nome', t => {
  const reti = sintetiche(t), s = campione(40,5), c = campione(12,3)
  for (const r of s.pool) r.seguito = r.esito = 0
  c.pool = c.pool.filter(r => r.partita !== 3)
  const x = seleziona('C', proposte, reti, s, c)
  assert.equal(x.scelta, 'D11')
  assert.deepEqual(x.riferimento.controllo.vuote, [3])
  assert.equal(x.riferimento.controllo.media, (.125 + .25*3)/4/2 + .25/2)
  assert.equal(x.prove[0].controllo.dopo, x.prove[2].controllo.dopo)
  assert(x.prove[2].studio.delta < 0 && x.prove[2].controllo.delta > 0)
  const giochi = sfide([['D11','C']],4,4)
  assert(decidi(x, giochi, ['C'], reti).accettata)
  c.pool = c.pool.filter(r => r.partita > 3)
  const incompleto = seleziona('C', proposte, reti, s, c)
  assert(!decidi(incompleto, giochi, ['C'], reti).accettata)
  giochi[0].result = '*'
  assert.throws(() => decidi(x, giochi, ['C'], reti))
})

test('filtri stretti su punti ed errore, esclusione dei pesi di un antenato', t => {
  const reti = sintetiche(t)
  const giochi = sfide([['D11','D21']],4,4)
  const controllo = {prima:.5, dopo:.5, misure:{escluse:[]}}
  const voto = linea => decidi({genitore:'D21', scelta:'D11', prove:[{nome:'D11', controllo}]},
    giochi, linea, reti)
  assert(!voto(['C','D21']).accettata)
  controllo.dopo = .49
  assert(voto(['C','D21']).accettata)
  assert(!voto(['C','R12','D21']).accettata)
  for (const g of giochi) g.result = '1/2-1/2'
  assert.equal(voto(['C','D21']).prossimo, 'D21')
  giochi[0].result = '1-0'
  assert.equal(voto(['C','D21']).prossimo, 'D11')
})

function risultato(piano, giochi, ns=110) {
  const fasi = Array.from({length:6}, () => [40,12,64]).flat()
  if (giochi.length) fasi.push(giochi.length)
  const sim = fasi.map(partite => ({partite, anomalie:0, massimoPartite:12, massimoRicerche:12, nsDodici:1}))
  const misure = Object.fromEntries(piano.nomi.map(k => [k,{ns:k==='C' ? 100 : ns}]))
  return riepilogo(piano, giochi, {misure}, sim)
}

test('nessuna finale fra identici, riuso nella stessa direzione e a colori logici invertiti', t => {
  const reti = sintetiche(t)
  const vuoto = confronti(['C'], ['C'], reti)
  assert.deepEqual(vuoto.coppie, [])
  assert.equal(risultato(vuoto, []).repliche, 0)
  const uno = confronti(['C','D11'], ['C'], reti)
  assert.deepEqual(uno.coppie, [['D11','C']])
  const x = risultato(uno, sfide(uno.coppie))
  assert(!x.candidato && x.prove['D-P'].fonte === 'D-C' && x.prove['D-R'].punti === 100)
  const inverso = confronti(['C'], ['C','R11'], reti)
  assert.deepEqual(inverso.coppie, [['C','R11']])
  const y = risultato(inverso, sfide(inverso.coppie))
  assert(y.prove['R-C'].invertita && y.prove['R-C'].punti === 0 && !y.autonomia)
  const uguali = confronti(['C','D11'], ['C','R12'], reti)
  assert.deepEqual(uguali.nomi, ['C','D11'])
  assert.deepEqual(uguali.coppie, [['D11','C']])
  assert(!risultato(uguali, sfide(uguali.coppie)).autonomia)
})

test('quattro confronti appaiati, intervalli comuni, soglie e indipendenza dei due criteri', t => {
  const piano = confronti(['C','D11','D21'], ['C','R11'], sintetiche(t))
  assert.equal(piano.coppie.length, 4)
  const giochi = sfide(piano.coppie)
  assert(risultato(piano, giochi).candidato)
  assert(!risultato(piano, giochi).autonomia)
  for (const g of giochi) if (g.famiglia === 'f0') g.result = '1/2-1/2'
  const x = risultato(piano, giochi, 111)
  assert(!x.candidato && x.autonomia)
  assert.equal(x.logiche, 1408)
  for (const r of Object.values(x.prove)) assert.deepEqual(r.ic, [85,100])
  for (const g of giochi) if ([g.bianco,g.nero].includes('D11')) g.result = '1/2-1/2'
  assert(!risultato(piano, giochi).candidato)
  giochi[1].fen = 'alterata'
  assert.throws(() => risultato(piano, giochi))
})

test('60 storie comuni a uno, due, tre o quattro modelli con posti e precedenze bilanciati', () => {
  const pool = Array.from({length:120},(_,i) => ({
    partita:1+i%40, ply:1+Math.floor(i/40), preferenze:Array(i === 0 ? 128 : 3)
  }))
  const storie = new Map(pool.map(r => [r.partita+'/'+r.ply, Array(r.ply - 1)]))
  const storieCosto = programma({pool, storie})
  assert(!storieCosto.some(x => x.id === '1/1'))
  assert.equal(new Set(storieCosto.map(x => x.id)).size,60)
  for (let n=1; n<=4; n++) {
    const nomi = ['C','D11','R11','D21'].slice(0,n)
    const a = ordina(storieCosto, nomi)
    for (const k of nomi) {
      for (let i=0; i<n; i++) assert.equal(a.filter(r => r.ordine[i] === k).length, 60/n)
      for (const j of nomi) if (j !== k)
        assert.equal(a.filter(r => r.ordine[r.ordine.indexOf(k)+1] === j).length, 60/n)
    }
  }
})
